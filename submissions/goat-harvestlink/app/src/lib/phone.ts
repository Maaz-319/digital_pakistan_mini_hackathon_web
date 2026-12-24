/** Stores Pakistani numbers one way: 0300 1234567 becomes +923001234567. */
export function normalizePhone(input: string): string {
  const compact = input.replace(/[\s().-]/g, "");
  if (/^0[1-9]\d{8,9}$/.test(compact)) return `+92${compact.slice(1)}`;
  if (/^(00)?92\d{9,10}$/.test(compact)) return `+${compact.replace(/^00/, "")}`;
  return compact;
}
