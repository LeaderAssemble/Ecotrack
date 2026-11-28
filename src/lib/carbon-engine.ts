/**
 * EcoTrack reusable calculation engine.
 *
 * Core formula: CO₂e (kg) = activity quantity × emission factor.
 * Fuel-based method: fuel = distance / efficiency; CO₂e = fuel × per-litre factor.
 * Pure functions → unit-testable, no UI dependency.
 */

import {
  DIET_DAILY_KG,
  FUEL_EMISSION_PER_LITRE,
  GRID_FACTOR,
  LPG_FACTOR_PER_CYLINDER,
  LPG_SOURCE,
  SHOPPING_TYPES,
  TRANSPORT_TYPES,
  type Category,
} from "./factors";

export interface CalcResult {
  emissionsKg: number;
  factor: number;
  unit: string;
  method: string;
  source: string;
}

export class CalcError extends Error {}

const assertQty = (q: number) => {
  if (!Number.isFinite(q) || q <= 0)
    throw new CalcError("Quantity must be a positive number");
  if (q > 1_000_000) throw new CalcError("Quantity is unrealistically large");
};

/** Transportation. Fuel method and distance method are mutually exclusive. */
export function calcTransport(
  type: string,
  distanceKm: number,
  fuel?: { fuel: "petrol" | "diesel"; efficiencyKmPerL: number }
): CalcResult {
  assertQty(distanceKm);
  const def = TRANSPORT_TYPES[type];
  if (!def) throw new CalcError(`Unknown transport type: ${type}`);

  if (fuel && (type === "petrol_car" || type === "diesel_car" || type === "motorcycle")) {
    if (!Number.isFinite(fuel.efficiencyKmPerL) || fuel.efficiencyKmPerL <= 0)
      throw new CalcError("Efficiency must be a positive number (km/l)");
    const perL = FUEL_EMISSION_PER_LITRE[fuel.fuel];
    const litres = distanceKm / fuel.efficiencyKmPerL;
    return {
      emissionsKg: round2(litres * perL),
      factor: perL,
      unit: "litre",
      method: "fuel-efficiency",
      source: "Fuel = distance ÷ efficiency; IPCC per-litre factor (illustrative)",
    };
  }

  return {
    emissionsKg: round2(distanceKm * def.factor),
    factor: def.factor,
    unit: def.unit,
    method: "distance×factor",
    source: def.source,
  };
}

/** Electricity. occupants > 1 divides shared household consumption (no double count). */
export function calcElectricity(
  kwh: number,
  lpgCylinders = 0,
  occupants = 1
): CalcResult {
  if (!Number.isFinite(kwh) || kwh < 0) throw new CalcError("kWh must be ≥ 0");
  if (!Number.isFinite(lpgCylinders) || lpgCylinders < 0)
    throw new CalcError("LPG cylinders must be ≥ 0");
  if (kwh === 0 && lpgCylinders === 0)
    throw new CalcError("Enter electricity or LPG usage");
  const occ = Math.max(1, Math.floor(occupants || 1));
  const total = kwh * GRID_FACTOR.factor + lpgCylinders * LPG_FACTOR_PER_CYLINDER;
  return {
    emissionsKg: round2(total / occ),
    factor: GRID_FACTOR.factor,
    unit: "kWh",
    method: occ > 1 ? `consumption×factor ÷ ${occ} occupants` : "consumption×factor",
    source: `${GRID_FACTOR.source}; LPG: ${LPG_SOURCE}`,
  };
}

/** Food: days × rough per-day diet estimate. Clearly an estimate. */
export function calcFood(diet: string, days: number): CalcResult {
  assertQty(days);
  if (days > 366) throw new CalcError("Days must be ≤ 366");
  const def = DIET_DAILY_KG[diet];
  if (!def) throw new CalcError(`Unknown diet: ${diet}`);
  return {
    emissionsKg: round2(days * def.factor),
    factor: def.factor,
    unit: "day",
    method: "daily-diet-estimate",
    source: def.source,
  };
}

/** Shopping: quantity × configured per-item factor (or ₹1000 spend unit). */
export function calcShopping(type: string, quantity: number): CalcResult {
  assertQty(quantity);
  const def = SHOPPING_TYPES[type];
  if (!def) throw new CalcError(`Unknown shopping type: ${type}`);
  return {
    emissionsKg: round2(quantity * def.factor),
    factor: def.factor,
    unit: def.unit,
    method: def.method === "spend" ? "spend-based-rough" : "item×factor",
    source: def.source,
  };
}

export function calculate(
  category: Category,
  type: string,
  quantity: number,
  extra?: {
    fuel?: "petrol" | "diesel";
    efficiency?: number;
    occupants?: number;
    lpgCylinders?: number;
  }
): CalcResult {
  switch (category) {
    case "transport":
      return calcTransport(
        type,
        quantity,
        extra?.fuel && extra?.efficiency
          ? { fuel: extra.fuel, efficiencyKmPerL: extra.efficiency }
          : undefined
      );
    case "electricity":
      return calcElectricity(quantity, extra?.lpgCylinders ?? 0, extra?.occupants ?? 1);
    case "food":
      return calcFood(type, quantity);
    case "shopping":
      return calcShopping(type, quantity);
    default:
      throw new CalcError(`Unknown category: ${category}`);
  }
}

export const round2 = (n: number) => Math.round(n * 100) / 100;

/* --------------------------- aggregation helpers --------------------------- */

export interface ActivityLike {
  date: string;
  category: Category | string;
  activityType: string;
  quantity: number;
  emissionsKg: number;
}

export const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export function dailySeries(
  acts: ActivityLike[],
  days: number,
  end = new Date()
): { date: string; kg: number }[] {
  const map = new Map<string, number>();
  for (const a of acts) map.set(a.date, (map.get(a.date) ?? 0) + a.emissionsKg);
  const out: { date: string; kg: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    out.push({ date: k, kg: round2(map.get(k) ?? 0) });
  }
  return out;
}

export function byCategory(acts: ActivityLike[]): Record<string, number> {
  const out: Record<string, number> = {
    transport: 0,
    electricity: 0,
    food: 0,
    shopping: 0,
  };
  for (const a of acts) out[a.category] = round2((out[a.category] ?? 0) + a.emissionsKg);
  return out;
}

/** Consecutive days with ≥1 activity, ending today (streak survives if today empty but yesterday active). */
export function streakDays(acts: ActivityLike[], today = new Date()): number {
  const days = new Set(acts.map((a) => a.date));
  let streak = 0;
  const d = new Date(today);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // grace: today not logged yet
  while (days.has(dayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
