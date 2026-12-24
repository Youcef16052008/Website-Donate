/**
 * Regenerates the editorial mission covers that had no unique photo of their
 * own (blood-drive, school-painting, park-cleanup, tree-planting-misserghin).
 *
 * They are text-free vector illustrations on the club palette (Obsidian
 * #090F1E / #111A2E, Crimson #C8102E, Emerald #00873E) with no Red Crescent
 * emblem, so nothing imitates an official medical symbol. 1600x1067 (3:2),
 * same framing as the photographic covers.
 *
 * Run: node scripts/generate-covers.mjs
 */
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const WIDTH = 1600;
const HEIGHT = 1067;
const OUT = "public/images/missions";

const OBSIDIAN = "#090F1E";
const OBSIDIAN_LIGHT = "#111A2E";
const CRIMSON = "#C8102E";
const CRIMSON_DARK = "#A50D26";
const EMERALD = "#00873E";
const EMERALD_DARK = "#006B31";

/** Shared framing: dark canvas, grain-free subtle grid, soft vignette. */
function frame(body, glow) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${OBSIDIAN}"/>
      <stop offset="1" stop-color="${OBSIDIAN_LIGHT}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      ${glow}
    </radialGradient>
    <pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse">
      <path d="M64 0H0V64" fill="none" stroke="#ffffff" stroke-opacity="0.045" stroke-width="1"/>
    </pattern>
    <radialGradient id="vignette" cx="50%" cy="46%" r="72%">
      <stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.45"/>
    </radialGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  ${body.glowRects ?? ""}
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#grid)"/>
  <ellipse cx="800" cy="520" rx="760" ry="600" fill="url(#glow)"/>
  ${body.art}
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#vignette)"/>
</svg>`;
}

const covers = {
  /* ---------------------------------------------------------------- Blood drive */
  "blood-drive": frame({
    glow: `<stop offset="0" stop-color="${CRIMSON}" stop-opacity="0.34"/><stop offset="1" stop-color="${CRIMSON}" stop-opacity="0"/>`,
    art: `
      <g fill="none" stroke="#ffffff" stroke-opacity="0.10" stroke-width="2">
        <circle cx="800" cy="560" r="250"/>
        <circle cx="800" cy="560" r="360"/>
        <circle cx="800" cy="560" r="470" stroke-opacity="0.06"/>
      </g>
      <defs>
        <linearGradient id="drop" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stop-color="#EE1B3D"/>
          <stop offset="1" stop-color="${CRIMSON_DARK}"/>
        </linearGradient>
        <linearGradient id="dropSm" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stop-color="#F43F5E"/>
          <stop offset="1" stop-color="${CRIMSON}"/>
        </linearGradient>
      </defs>
      <ellipse cx="800" cy="905" rx="230" ry="30" fill="#000000" opacity="0.35"/>
      <path d="M800 255 C800 255 1005 500 1005 635 A205 205 0 1 1 595 635 C595 500 800 255 800 255 Z" fill="url(#drop)"/>
      <path d="M716 530 C736 448 780 384 800 336" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="20" stroke-linecap="round"/>
      <ellipse cx="856" cy="512" rx="44" ry="70" fill="#ffffff" opacity="0.10" transform="rotate(-24 856 512)"/>
      <path d="M385 372 C385 372 470 474 470 530 A85 85 0 1 1 300 530 C300 474 385 372 385 372 Z" fill="url(#dropSm)" opacity="0.85"/>
      <path d="M1215 420 C1215 420 1300 522 1300 578 A85 85 0 1 1 1130 578 C1130 522 1215 420 1215 420 Z" fill="url(#dropSm)" opacity="0.7"/>
      <g fill="#ffffff" opacity="0.16">
        <circle cx="330" cy="760" r="9"/><circle cx="1245" cy="700" r="7"/><circle cx="1370" cy="330" r="6"/>
        <circle cx="250" cy="250" r="5"/><circle cx="1420" cy="840" r="5"/>
      </g>
    `,
  }),

  /* ------------------------------------------------------------ School painting */
  "school-painting": frame({
    glow: `<stop offset="0" stop-color="${EMERALD}" stop-opacity="0.32"/><stop offset="1" stop-color="${EMERALD}" stop-opacity="0"/>`,
    art: `
      <defs>
        <linearGradient id="paintE" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="${EMERALD}"/><stop offset="1" stop-color="#19B065"/>
        </linearGradient>
        <linearGradient id="paintR" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="${CRIMSON}"/><stop offset="1" stop-color="#E5304D"/>
        </linearGradient>
        <linearGradient id="roller" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#F8FAFC"/><stop offset="1" stop-color="#CBD5E1"/>
        </linearGradient>
      </defs>
      <g opacity="0.9">
        <path d="M150 690 C420 610 620 760 900 660 C1120 580 1320 640 1470 592 L1470 700 C1300 742 1110 700 900 772 C610 868 420 720 150 800 Z" fill="url(#paintE)" opacity="0.92"/>
        <path d="M150 520 C380 460 560 570 820 490 C1060 416 1260 470 1470 420 L1470 470 C1250 520 1050 470 820 542 C560 622 380 512 150 572 Z" fill="url(#paintR)" opacity="0.9"/>
      </g>
      <g>
        <rect x="760" y="190" width="470" height="118" rx="59" fill="url(#roller)"/>
        <rect x="760" y="190" width="470" height="118" rx="59" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="4"/>
        <rect x="800" y="208" width="110" height="82" rx="30" fill="url(#paintE)" opacity="0.9"/>
        <rect x="1090" y="208" width="100" height="82" rx="30" fill="url(#paintR)" opacity="0.9"/>
        <rect x="972" y="308" width="46" height="250" rx="20" fill="#E2E8F0"/>
        <rect x="910" y="548" width="170" height="64" rx="30" fill="#F8FAFC"/>
        <circle cx="995" cy="580" r="16" fill="${OBSIDIAN}" opacity="0.35"/>
      </g>
      <g fill="#ffffff" opacity="0.14">
        <circle cx="330" cy="270" r="10"/><circle cx="430" cy="350" r="6"/><circle cx="1290" cy="730" r="9"/>
        <circle cx="245" cy="420" r="5"/><circle cx="1400" cy="250" r="6"/>
      </g>
    `,
  }),

  /* --------------------------------------------------------------- Park clean-up */
  "park-cleanup": frame({
    glow: `<stop offset="0" stop-color="${EMERALD}" stop-opacity="0.30"/><stop offset="1" stop-color="${EMERALD}" stop-opacity="0"/>`,
    art: `
      <defs>
        <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0C3B2A"/><stop offset="1" stop-color="#06231A"/>
        </linearGradient>
        <linearGradient id="leafA" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stop-color="#19B065"/><stop offset="1" stop-color="${EMERALD_DARK}"/>
        </linearGradient>
        <linearGradient id="leafB" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stop-color="#22C55E"/><stop offset="1" stop-color="${EMERALD}"/>
        </linearGradient>
      </defs>
      <path d="M0 720 C260 640 470 690 760 660 C1080 626 1300 690 1600 620 L1600 1067 L0 1067 Z" fill="url(#hill)"/>
      <g>
        <rect x="365" y="560" width="38" height="190" rx="14" fill="#0A2C20"/>
        <circle cx="384" cy="470" r="118" fill="url(#leafA)"/>
        <circle cx="318" cy="540" r="74" fill="url(#leafB)" opacity="0.92"/>
        <circle cx="452" cy="528" r="64" fill="${EMERALD}" opacity="0.85"/>
      </g>
      <g>
        <rect x="1100" y="590" width="34" height="170" rx="12" fill="#0A2C20"/>
        <circle cx="1117" cy="520" r="96" fill="url(#leafB)"/>
        <circle cx="1050" cy="578" r="58" fill="${EMERALD_DARK}" opacity="0.95"/>
      </g>
      <g>
        <rect x="610" y="640" width="24" height="120" rx="10" fill="#0A2C20"/>
        <circle cx="622" cy="600" r="78" fill="url(#leafA)" opacity="0.9"/>
      </g>
      <g>
        <rect x="640" y="770" width="330" height="26" rx="10" fill="#E2E8F0"/>
        <rect x="676" y="796" width="20" height="62" rx="8" fill="#94A3B8"/>
        <rect x="914" y="796" width="20" height="62" rx="8" fill="#94A3B8"/>
        <rect x="760" y="660" width="20" height="114" rx="8" fill="#CBD5E1" opacity="0.9"/>
        <rect x="830" y="660" width="20" height="114" rx="8" fill="#CBD5E1" opacity="0.9"/>
        <rect x="752" y="680" width="106" height="18" rx="9" fill="#E2E8F0"/>
        <rect x="752" y="712" width="106" height="18" rx="9" fill="#E2E8F0"/>
      </g>
      <g fill="#19B065" opacity="0.55">
        <ellipse cx="520" cy="900" rx="26" ry="12" transform="rotate(-28 520 900)"/>
        <ellipse cx="1060" cy="920" rx="22" ry="10" transform="rotate(32 1060 920)"/>
        <ellipse cx="1330" cy="880" rx="20" ry="9" transform="rotate(-18 1330 880)"/>
      </g>
      <g fill="#ffffff" opacity="0.14">
        <circle cx="210" cy="300" r="8"/><circle cx="1420" cy="340" r="7"/><circle cx="1250" cy="220" r="5"/>
      </g>
    `,
  }),

  /* --------------------------------------------------------------- Elderly visit */
  "elderly-visit": frame({
    glow: `<stop offset="0" stop-color="${EMERALD}" stop-opacity="0.26"/><stop offset="1" stop-color="${EMERALD}" stop-opacity="0"/>`,
    art: `
      <defs>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0C162B"/><stop offset="1" stop-color="#070C18"/>
        </linearGradient>
        <linearGradient id="chair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#26364F"/><stop offset="1" stop-color="#141F34"/>
        </linearGradient>
        <linearGradient id="seat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#31456A"/><stop offset="1" stop-color="#1B2942"/>
        </linearGradient>
        <radialGradient id="lampGlow" cx="50%" cy="38%" r="60%">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="0.5" stop-color="#A7F3D0" stop-opacity="0.2"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect y="760" width="1600" height="307" fill="url(#floor)"/>
      <rect y="756" width="1600" height="6" fill="#1E293B"/>
      <g opacity="0.85">
        <rect x="1120" y="250" width="10" height="520" rx="5" fill="#334155"/>
        <ellipse cx="1125" cy="770" rx="86" ry="18" fill="#0F172A"/>
        <path d="M1010 250 L1240 250 L1196 120 L1054 120 Z" fill="#F8FAFC"/>
        <path d="M1010 250 L1240 250 L1232 274 L1018 274 Z" fill="#CBD5E1"/>
        <circle cx="1125" cy="300" r="230" fill="url(#lampGlow)"/>
      </g>
      <g>
        <rect x="392" y="300" width="520" height="440" rx="120" fill="url(#chair)"/>
        <rect x="446" y="360" width="412" height="300" rx="86" fill="#1B2942"/>
        <path d="M492 640 C540 580 720 580 770 640 L770 690 C720 640 540 640 492 690 Z" fill="${CRIMSON}" opacity="0.9"/>
        <rect x="352" y="600" width="600" height="150" rx="58" fill="url(#seat)"/>
        <rect x="360" y="520" width="92" height="230" rx="44" fill="url(#chair)"/>
        <rect x="852" y="520" width="92" height="230" rx="44" fill="url(#chair)"/>
        <rect x="430" y="746" width="34" height="70" rx="12" fill="#0B1424"/>
        <rect x="840" y="746" width="34" height="70" rx="12" fill="#0B1424"/>
        <rect x="520" y="748" width="24" height="54" rx="10" fill="#0B1424" opacity="0.7"/>
      </g>
      <g>
        <rect x="1005" y="704" width="360" height="26" rx="12" fill="#334155"/>
        <rect x="1032" y="730" width="20" height="92" rx="9" fill="#1E293B"/>
        <rect x="1318" y="730" width="20" height="92" rx="9" fill="#1E293B"/>
        <g>
          <rect x="1074" y="650" width="84" height="54" rx="18" fill="#F8FAFC"/>
          <path d="M1158 664 C1192 664 1192 708 1158 708" fill="none" stroke="#F8FAFC" stroke-width="11" stroke-linecap="round"/>
          <ellipse cx="1116" cy="650" rx="42" ry="9" fill="#CBD5E1"/>
        </g>
        <g>
          <rect x="1222" y="650" width="84" height="54" rx="18" fill="#E2E8F0"/>
          <path d="M1306 664 C1340 664 1340 708 1306 708" fill="none" stroke="#E2E8F0" stroke-width="11" stroke-linecap="round"/>
          <ellipse cx="1264" cy="650" rx="42" ry="9" fill="#94A3B8"/>
        </g>
        <g fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-width="7" stroke-linecap="round">
          <path d="M1100 626 C1084 600 1118 588 1102 562"/>
          <path d="M1132 626 C1116 600 1150 588 1134 562"/>
          <path d="M1250 626 C1234 600 1268 588 1252 562"/>
        </g>
      </g>
      <g>
        <rect x="196" y="690" width="150" height="130" rx="30" fill="#1E293B"/>
        <rect x="210" y="660" width="122" height="42" rx="18" fill="#334155"/>
        <rect x="236" y="720" width="18" height="78" rx="8" fill="#1E293B"/>
        <circle cx="258" cy="640" r="14" fill="#1E293B"/>
        <circle cx="242" cy="606" r="12" fill="#1E293B"/>
        <circle cx="274" cy="606" r="12" fill="#1E293B"/>
        <circle cx="205" cy="616" r="11" fill="#1E293B"/>
        <circle cx="302" cy="612" r="11" fill="#1E293B"/>
        <ellipse cx="216" cy="590" rx="34" ry="22" fill="${EMERALD}" transform="rotate(-32 216 590)"/>
        <ellipse cx="292" cy="576" rx="34" ry="22" fill="${EMERALD_DARK}" transform="rotate(30 292 576)"/>
        <ellipse cx="254" cy="566" rx="30" ry="22" fill="#19B065"/>
      </g>
      <g>
        <rect x="660" y="250" width="210" height="150" rx="18" fill="#0F172A" stroke="#334155" stroke-width="10"/>
        <path d="M716 356 L742 322 L766 350 L790 310 L824 356 Z" fill="#334155"/>
        <circle cx="800" cy="296" r="14" fill="#475569"/>
        <path d="M765 214 C765 196 790 196 790 214 M790 214 C790 196 815 196 815 214 C815 232 790 242 790 242 C790 242 765 232 765 214 Z" fill="none" stroke="${CRIMSON}" stroke-width="8" stroke-linejoin="round"/>
      </g>
    `,
  }),

  /* ------------------------------------------------- Tree planting (Misserghin) */
  "tree-planting-misserghin": frame({
    glow: `<stop offset="0" stop-color="#22C55E" stop-opacity="0.26"/><stop offset="1" stop-color="${EMERALD}" stop-opacity="0"/>`,
    art: `
      <defs>
        <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${OBSIDIAN}"/><stop offset="0.55" stop-color="#0B3A2B"/><stop offset="1" stop-color="#0E4A2F"/>
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="0.45" stop-color="#A7F3D0" stop-opacity="0.35"/><stop offset="1" stop-color="${EMERALD}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#0E5B38"/><stop offset="1" stop-color="#073322"/>
        </linearGradient>
        <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1E293B"/><stop offset="1" stop-color="#0F172A"/>
        </linearGradient>
      </defs>
      <path d="M0 540 C300 470 520 520 800 500 C1100 478 1330 540 1600 480 L1600 1067 L0 1067 Z" fill="url(#dawn)"/>
      <circle cx="1180" cy="470" r="230" fill="url(#halo)"/>
      <circle cx="1180" cy="470" r="68" fill="#F8FAFC" opacity="0.94"/>
      <path d="M0 690 C280 620 520 680 820 646 C1120 612 1360 676 1600 630 L1600 1067 L0 1067 Z" fill="url(#ground)"/>
      <path d="M760 1067 C800 900 880 780 980 700 C1040 656 1110 640 1180 636 C1100 690 1030 760 992 850 C960 930 940 1000 930 1067 Z" fill="url(#road)" opacity="0.9"/>
      <path d="M800 1067 C840 900 906 790 1000 716 C1050 676 1100 660 1150 650" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="10" stroke-dasharray="44 40" stroke-linecap="round"/>
      <g>
        <rect x="390" y="600" width="18" height="96" rx="8" fill="#052416"/>
        <path d="M399 604 C310 596 286 512 330 466 C360 436 402 470 399 524 Z" fill="${EMERALD}"/>
        <path d="M402 604 C492 596 516 512 472 466 C442 436 400 470 403 524 Z" fill="#19B065"/>
        <path d="M400 604 C370 520 372 452 400 404 C428 452 430 520 400 604 Z" fill="#22C55E"/>
      </g>
      <g>
        <rect x="612" y="628" width="16" height="84" rx="8" fill="#052416"/>
        <path d="M620 630 C548 624 528 556 562 520 C586 496 620 524 619 566 Z" fill="${EMERALD}"/>
        <path d="M622 630 C694 624 714 556 680 520 C656 496 622 524 621 566 Z" fill="${EMERALD_DARK}"/>
        <path d="M621 630 C598 566 600 512 621 474 C642 512 644 566 621 630 Z" fill="#19B065"/>
      </g>
      <g>
        <rect x="196" y="650" width="16" height="82" rx="8" fill="#052416"/>
        <path d="M204 652 C142 648 124 586 156 554 C178 532 206 556 204 594 Z" fill="${EMERALD_DARK}"/>
        <path d="M206 652 C268 648 286 586 254 554 C232 532 204 556 206 594 Z" fill="${EMERALD}"/>
        <path d="M205 652 C186 596 188 548 205 512 C222 548 224 596 205 652 Z" fill="#22C55E"/>
      </g>
      <g fill="#ffffff" opacity="0.16">
        <circle cx="250" cy="250" r="7"/><circle cx="640" cy="300" r="5"/><circle cx="1420" cy="250" r="8"/>
      </g>
    `,
  }),
};

mkdirSync(OUT, { recursive: true });
for (const [name, svg] of Object.entries(covers)) {
  const file = `${OUT}/${name}.jpg`;
  await sharp(Buffer.from(svg)).jpeg({ quality: 86, mozjpeg: true }).toFile(file);
  console.log("wrote " + file);
}
