import "server-only";
import path from "node:path";
import bidiFactory from "bidi-js";
import PDFDocument from "pdfkit";
import { formatDateOnly } from "./dates";
import { formatNumber, plural } from "./i18n";
import { khatimPath } from "./khatim";
import { qrPath } from "./qr";
import type { PublicCertificate } from "./queries/public";

const INK = "#0f172a";
const SOFT = "#475569";
const LINE = "#cbd5e1";
const GREEN = "#00873e";

/** A4 landscape, in points. */
const WIDTH = 841.89;
const HEIGHT = 595.28;
const BAND = 196;

const asset = (file: string) => path.join(process.cwd(), "src/assets/pdf", file);
const FONTS = { medium: "Cairo-Medium.ttf", bold: "Cairo-Bold.ttf", extra: "Cairo-ExtraBold.ttf" } as const;

type Doc = InstanceType<typeof PDFDocument>;
type TextStyle = {
  font: keyof typeof FONTS;
  size: number;
  /** Long names and titles shrink down to this size to stay on one line. */
  minSize?: number;
  color?: string;
  maxWidth?: number;
  align?: "center" | "left" | "right";
};

const bidi = bidiFactory();

/**
 * Splits a line into pieces in the order they appear from left to right.
 * The PDF library shapes Arabic letters but doesn't reorder mixed text, so
 * without this "24 ساعة" would print as "42 ساعة".
 */
function visualRuns(text: string): string[] {
  const { levels } = bidi.getEmbeddingLevels(text, "auto");
  const runs: { text: string; level: number }[] = [];
  let index = 0;
  for (const character of text) {
    const level = levels[index];
    const last = runs.at(-1);
    // Brackets face the other way inside right-to-left text.
    const shown = level % 2 ? (bidi.getMirroredCharacter(character) ?? character) : character;
    if (last?.level === level) last.text += shown;
    else runs.push({ text: shown, level });
    index += character.length;
  }

  for (let level = Math.max(...runs.map((run) => run.level)); level > 0; level--) {
    for (let start = 0; start < runs.length; start++) {
      if (runs[start].level < level) continue;
      let end = start;
      while (end + 1 < runs.length && runs[end + 1].level >= level) end++;
      runs.splice(start, end - start + 1, ...runs.slice(start, end + 1).reverse());
      start = end;
    }
  }
  return runs.map((run) => run.text);
}

/** Asking for a feature makes the library shape each run whole instead of word by word. */
const shaping = { lineBreak: false, features: ["rtla" as const] };

function drawText(doc: Doc, text: string, x: number, baseline: number, style: TextStyle) {
  const { font, size, minSize = size, color = INK, maxWidth = Infinity, align = "center" } = style;
  const runs = visualRuns(text);
  doc.font(asset(FONTS[font])).fillColor(color);

  let fontSize = size;
  let widths: number[];
  for (;;) {
    doc.fontSize(fontSize);
    widths = runs.map((run) => doc.widthOfString(run, shaping));
    const total = widths.reduce((sum, width) => sum + width, 0);
    if (total <= maxWidth || fontSize <= minSize) break;
    fontSize = Math.max(minSize, fontSize - 1);
  }

  const total = widths.reduce((sum, width) => sum + width, 0);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  runs.forEach((run, i) => {
    doc.text(run, cursor, baseline, { ...shaping, baseline: "alphabetic" });
    cursor += widths[i];
  });
}

const arabicHours = (n: number) =>
  plural("ar", n, { one: "ساعة واحدة", two: "ساعتين", few: "# ساعات", other: "# ساعة" });

const contributed = { male: "قدّم", female: "قدّمت", unknown: "قدّم(ت)" };

export async function renderCertificate(certificate: PublicCertificate, verifyUrl: string): Promise<Buffer> {
  const doc = new PDFDocument({
    size: [WIDTH, HEIGHT],
    margin: 0,
    font: asset(FONTS.medium),
    info: {
      Title: `${certificate.code}: ${certificate.name}`,
      Author: "A.J.A.S El-Khawarizmi",
      Subject: certificate.title,
    },
  });
  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  drawBand(doc, certificate.code, verifyUrl);

  const center = (WIDTH - BAND) / 2;
  const maxWidth = WIDTH - BAND - 96;

  drawText(doc, "جمعية الخوارزمي A.J.A.S El-Khawarizmi", center, 74, { font: "bold", size: 16, maxWidth });
  drawText(doc, "نادي التطوع، المواطنة والمجتمع المدني", center, 95, {
    font: "medium",
    size: 11.5,
    color: SOFT,
    maxWidth,
  });

  drawText(doc, "شهادة تطوّع", center, 182, { font: "extra", size: 48 });
  drawText(doc, "Certificate of volunteering", center, 208, { font: "medium", size: 14, color: SOFT });

  drawText(doc, "تشهد الجمعية بأنّ", center, 262, { font: "medium", size: 14, color: SOFT });
  drawText(doc, certificate.name, center, 310, { font: "extra", size: 36, minSize: 18, maxWidth });
  doc
    .moveTo(center - 150, 334)
    .lineTo(center + 150, 334)
    .lineWidth(1.5)
    .stroke(GREEN);

  const hours = certificate.hours;
  drawText(doc, `${contributed[certificate.gender ?? "unknown"]} ${arabicHours(hours)} من العمل التطوعي`, center, 370, {
    font: "bold",
    size: 17,
    maxWidth,
  });
  drawText(doc, certificate.title, center, 398, { font: "bold", size: 17, minSize: 10, maxWidth });
  drawText(
    doc,
    `contributed ${formatNumber(hours, "en")} ${hours === 1 ? "hour" : "hours"} of volunteer work`,
    center,
    424,
    { font: "medium", size: 12, color: SOFT, maxWidth },
  );

  const footer = HEIGHT - 72;
  drawText(doc, formatDateOnly(certificate.issuedAt, "ar"), 60, footer - 14, { font: "bold", size: 13, align: "left" });
  drawText(doc, `تاريخ الإصدار  Issued on`, 60, footer + 6, {
    font: "medium",
    size: 10,
    color: SOFT,
    align: "left",
  });

  const signature = WIDTH - BAND - 60;
  doc
    .moveTo(signature - 170, footer - 12)
    .lineTo(signature, footer - 12)
    .lineWidth(0.75)
    .stroke(LINE);
  drawText(doc, "رئيس النادي  Club president", signature, footer + 6, {
    font: "medium",
    size: 10,
    color: SOFT,
    align: "right",
  });

  doc.end();
  return finished;
}

/** The patterned strip on the right: logo above, proof of authenticity below. */
function drawBand(doc: Doc, code: string, verifyUrl: string) {
  const left = WIDTH - BAND;
  const middle = left + BAND / 2;

  doc.save();
  doc.rect(left, 0, BAND, HEIGHT).clip();
  doc.rect(left, 0, BAND, HEIGHT).fill("#f8fafc");
  const tile = BAND / 4;
  const star = khatimPath(tile);
  for (let y = 0; y < HEIGHT; y += tile) {
    for (let x = left; x < WIDTH; x += tile) {
      doc.save().translate(x, y).path(star).lineWidth(0.7).stroke("#d3dde8").restore();
    }
  }
  doc.restore();
  doc.rect(left, 0, 3, HEIGHT).fill(GREEN);

  const logo = 118;
  doc.image(path.join(process.cwd(), "public/brand/logo.png"), middle - logo / 2, 48, { width: logo });

  const panel = { width: 148, height: 196, top: HEIGHT - 244 };
  doc
    .roundedRect(middle - panel.width / 2, panel.top, panel.width, panel.height, 10)
    .lineWidth(0.75)
    .fillAndStroke("#ffffff", LINE);

  const qr = qrPath(verifyUrl);
  const qrSize = 116;
  doc
    .save()
    .translate(middle - qrSize / 2, panel.top + 16)
    .scale(qrSize / qr.size)
    .path(qr.path)
    .fill(INK)
    .restore();

  drawText(doc, code, middle, panel.top + 154, { font: "bold", size: 10.5, maxWidth: panel.width - 12 });
  drawText(doc, "امسح الرمز للتحقق", middle, panel.top + 170, { font: "medium", size: 9, color: SOFT });
  drawText(doc, "Scan to verify", middle, panel.top + 183, { font: "medium", size: 8, color: SOFT });

  doc.link(middle - panel.width / 2, panel.top, panel.width, panel.height, verifyUrl);
}
