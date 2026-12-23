import { renderCertificate } from "@/lib/certificate-pdf";
import { normalizeCertificateCode } from "@/lib/options";
import { getCertificateByCode } from "@/lib/queries/public";
import { withinLimit } from "@/lib/rate-limit";
import { baseUrl, clientIp } from "@/lib/request";

export async function GET(_request: Request, { params }: RouteContext<"/verify/[code]/pdf">) {
  const code = normalizeCertificateCode((await params).code);
  if (!code) return new Response("Not found", { status: 404 });
  if (!(await withinLimit(`pdf:${await clientIp()}`, 30, 60))) {
    return new Response("Too many requests", { status: 429 });
  }

  const certificate = await getCertificateByCode(code);
  if (!certificate) return new Response("Not found", { status: 404 });

  const pdf = await renderCertificate(certificate, `${await baseUrl()}/verify/${code}`);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${code}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
