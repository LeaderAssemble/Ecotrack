/**
 * Real-world equivalents — translate abstract kg CO₂e into things
 * everybody understands. Sources are widely used approximations and are
 * illustrative, consistent with the rest of the prototype.
 */

export interface Equivalent {
  key: "trees" | "phones" | "carkm";
  value: number;
}

export function equivalents(monthKg: number): Equivalent[] {
  return [
    // One mature tree absorbs roughly 21 kg CO₂ per year
    { key: "trees", value: monthKg / 21 },
    // One full smartphone charge ≈ 8.6 g CO₂e
    { key: "phones", value: monthKg / 0.0086 },
    // One km in an average petrol car ≈ 0.192 kg CO₂e
    { key: "carkm", value: monthKg / 0.192 },
  ];
}

/** Month-end projection from current daily pace. */
export function projectedMonthTotal(monthTotal: number, now = new Date()): number {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const day = Math.max(1, now.getDate());
  return Math.round(((monthTotal / day) * daysInMonth) * 10) / 10;
}

export const treesEquivalent = (kg: number) => Math.round(kg / 21);

/** ISO week number (1-53) — used to rotate weekly challenges & facts. */
export function isoWeek(d = new Date()): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export const fmtInt = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`;
