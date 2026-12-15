// Exact, nonnegative rational arithmetic (no floating point for tax amounts).
export function decimal(input, name, { positive = false, integer = false } = {}) {
  const str = String(input ?? '').trim().replace(',', '.');
  if (!/^\d{1,15}(?:\.\d{1,8})?$/.test(str)) throw new Error(name + ' için geçerli bir sayı girin.');
  const [whole, fraction = ''] = str.split('.');
  const value = [BigInt(whole + fraction), 10n ** BigInt(fraction.length)];
  if (positive && value[0] === 0n) throw new Error(name + ' sıfırdan büyük olmalı.');
  if (integer && value[0] % value[1] !== 0n) throw new Error(name + ' tam sayı olmalı.');
  return value;
}
export const add = ([an, ad], [bn, bd]) => [an * bd + bn * ad, ad * bd];
export const mul = ([an, ad], [bn, bd]) => [an * bn, ad * bd];
export const divideBy = ([n, d], divisor) => [n, d * BigInt(divisor)];
export const max = (a, b) => a[0] * b[1] >= b[0] * a[1] ? a : b;
export function fixed([n, d], places = 2) {
  const scale = 10n ** BigInt(places);
  const rounded = (n * scale * 2n + d) / (2n * d);
  const digits = rounded.toString().padStart(places + 1, '0');
  return places ? digits.slice(0, -places) + '.' + digits.slice(-places) : digits;
}
