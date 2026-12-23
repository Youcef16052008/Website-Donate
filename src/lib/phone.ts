/** Turns Arabic-Indic (٠١٢) and Persian (۰۱۲) digits into 0-9. */
export function toWesternDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * Validates an Algerian mobile number (05, 06 or 07 followed by 8 digits) and
 * returns it as +213XXXXXXXXX. Accepts spaces, dashes, +213, 00213 and
 * Arabic digits. Returns null when it is not a valid mobile number.
 */
export function normalizePhone(input: string): string | null {
  let digits = toWesternDigits(input).replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("213")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return /^[567]\d{8}$/.test(digits) ? `+213${digits}` : null;
}

/** "+213550123456" becomes "+213 550 12 34 56". Always render it with dir="ltr". */
export function formatPhone(phone: string): string {
  const match = /^\+213(\d{3})(\d{2})(\d{2})(\d{2})$/.exec(phone);
  return match ? `+213 ${match[1]} ${match[2]} ${match[3]} ${match[4]}` : phone;
}

/** Digits to match against stored numbers when searching: "0550 12" finds "+21355012...". */
export function phoneSearchDigits(query: string): string | null {
  const western = toWesternDigits(query);
  if (!/^[\d\s+().-]+$/.test(western)) return null;
  const digits = western.replace(/\D/g, "").replace(/^00213|^213|^0/, "");
  return digits.length >= 2 ? digits : null;
}

/** wa.me wants the number without "+" or spaces. */
export function whatsappUrl(phone: string, message: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
