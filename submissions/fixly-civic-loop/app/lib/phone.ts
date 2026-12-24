/** Phone number rules shared by the browser and the server. */
const PK_PREFIX = /^3[0-4]\d$/; // Pakistani mobile networks 030x to 034x

/** Returns +<country><number>, or null if the format is not valid. Pakistani mobiles may be typed as 03xx xxxxxxx. */
export function normalizePhone(raw: string): string | null {
  let s = raw.trim().replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(s.replace(/^00/, "+"))) return null;
  if (s.startsWith("00")) s = "+" + s.slice(2);
  if (s.startsWith("03")) s = "+92" + s.slice(1);
  else if (/^92\d/.test(s)) s = "+" + s;
  if (!/^\+[1-9]\d{9,14}$/.test(s)) return null;
  if (s.startsWith("+92")) return /^\+92\d{10}$/.test(s) && PK_PREFIX.test(s.slice(3, 6)) ? s : null; // 3xx xxxxxxx
  return s;
}
/** A short, plain reason the number was refused, or "" when it is fine (or still empty). */
export function phoneProblem(raw: string): string {
  if (!raw.trim()) return "";
  if (/[^\d\s\-().+]/.test(raw)) return "Use digits only, for example 0300 1234567.";
  if (normalizePhone(raw)) return "";
  const s = raw.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("03") || s.startsWith("+92") || s.startsWith("92")) return "A Pakistani mobile number has 11 digits and starts with 030 to 034, for example 0300 1234567.";
  return "Enter the number with its country code, for example +44 7700 900123.";
}
