// Formatage unique des nombres, à la française : 1 234 · 12,3 k · 4,56 M · 7,8 Md …
const UNITES = ["", " k", " M", " Md", " Bn", " Bd", " Tn", " Td", " Qn", " Qd"];
const espace = " "; // espace fine insécable
export function nombre(n, decimales = 1) {
  if (!Number.isFinite(n)) return "∞";
  if (Math.abs(n) < 1000) {
    const d = Math.abs(n) < 10 && n % 1 !== 0 ? decimales : 0;
    return n.toFixed(d).replace(".", ",");
  }
  if (Math.abs(n) < 1e6) return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, espace);
  const i = Math.min(UNITES.length - 1, Math.floor(Math.log10(Math.abs(n)) / 3));
  const v = n / 10 ** (i * 3);
  return v.toFixed(v < 100 ? 2 : 1).replace(".", ",") + UNITES[i];
}
export const argent = (n) => nombre(n) + espace + "$";
export const parSeconde = (n) => nombre(n) + espace + "$/s";
