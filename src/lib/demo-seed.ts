/**
 * Deterministic sample data for the clearly-labelled demo account.
 * Generated only for demo@ecotrack.app — never mixed with real user data.
 */
import { calculate, type ActivityLike } from "./carbon-engine";
import type { Category } from "./factors";

export interface SeedActivity extends ActivityLike {
  activityType: string;
  quantity: number;
  unit: string;
  emissionFactor: number;
  calculationMethod: string;
  factorSource: string;
  notes: string | null;
}

// mulberry32 — deterministic PRNG so demo data is stable across runs
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: () => number, arr: T[]): T =>
  arr[Math.floor(r() * arr.length)];

export function generateDemoActivities(userIdless = false): SeedActivity[] {
  void userIdless;
  const r = rng(20260215);
  const out: SeedActivity[] = [];
  const today = new Date();

  const push = (
    daysAgo: number,
    category: Category,
    type: string,
    qty: number,
    extra?: Parameters<typeof calculate>[3]
  ) => {
    const res = calculate(category, type, qty, extra);
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    out.push({
      date: d.toISOString().slice(0, 10),
      category,
      activityType: category === "electricity" ? "electricity" : type,
      quantity: qty,
      unit: res.unit,
      emissionFactor: res.factor,
      emissionsKg: res.emissionsKg,
      calculationMethod: res.method,
      factorSource: res.source,
      notes: null,
    });
  };

  for (let daysAgo = 84; daysAgo >= 0; daysAgo--) {
    const roll = r();
    // commute most days
    if (roll < 0.62) {
      const mode = pick(r, [
        ["petrol_car", 9 + r() * 9] as const,
        ["motorcycle", 6 + r() * 6] as const,
        ["bus", 8 + r() * 7] as const,
        ["train", 12 + r() * 10] as const,
        ["bicycle", 3 + r() * 3] as const,
        ["walking", 1 + r() * 1.5] as const,
      ]);
      push(daysAgo, "transport", mode[0], Math.round(mode[1] * 10) / 10);
    }
    // occasional longer trip / flight
    if (r() < 0.02) push(daysAgo, "transport", "flight", 550 + r() * 600);
    // electricity: weekly meter entry, shared flat of 3
    if (daysAgo % 7 === 0)
      push(daysAgo, "electricity", "electricity", 55 + r() * 30, {
        occupants: 3,
      });
    // food daily estimate, mostly veg/mixed
    if (r() < 0.85)
      push(daysAgo, "food", r() < 0.45 ? "vegetarian" : r() < 0.75 ? "mixed" : "meat_heavy", 1);
    // occasional shopping
    if (r() < 0.1)
      push(
        daysAgo,
        "shopping",
        pick(r, ["clothing", "grocery_bag", "grocery_bag", "electronics_accessory", "footwear"]),
        1 + Math.floor(r() * 2)
      );
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
