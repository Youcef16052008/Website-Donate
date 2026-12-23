import "@fontsource-variable/cairo";
import "@fontsource-variable/plus-jakarta-sans";

/**
 * Fonts come from npm (@fontsource-variable), not local files: the blueprint
 * zip shipped no .woff2 binaries, so `next/font/local` pointed at missing
 * files and broke the build. Fontsource serves the same Cairo / Plus Jakarta
 * Sans families ("Cairo Variable", "Plus Jakarta Sans Variable" — see
 * globals.css) with unicode-range subsets, offline-capable after install.
 * Only the PDF certificates still need real .ttf files (src/assets/pdf/).
 */
export const fontVariables = "";
