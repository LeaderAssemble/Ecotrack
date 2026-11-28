/**
 * EcoTrack — configurable emission factors.
 *
 * Every factor carries a source note. Factors marked `illustrative` are
 * prototype estimates and must be replaced with verified regional data
 * before any production use. All outputs are kg CO₂e.
 */

export type Category = "transport" | "electricity" | "food" | "shopping";

export interface FactorDef {
  factor: number; // kg CO2e per unit
  unit: string;
  method: "distance" | "fuel" | "consumption" | "estimate" | "item" | "spend";
  source: string;
  illustrative: boolean;
}

/* ------------------------------- TRANSPORT ------------------------------- */
/** Per-passenger-km factors (distance method). */
export const TRANSPORT_TYPES: Record<string, FactorDef> = {
  petrol_car: {
    factor: 0.192,
    unit: "km",
    method: "distance",
    source: "UK DEFRA-style avg petrol car, 1 occupant (illustrative)",
    illustrative: true,
  },
  diesel_car: {
    factor: 0.171,
    unit: "km",
    method: "distance",
    source: "UK DEFRA-style avg diesel car, 1 occupant (illustrative)",
    illustrative: true,
  },
  motorcycle: {
    factor: 0.072,
    unit: "km",
    method: "distance",
    source: "Avg petrol two-wheeler India (illustrative)",
    illustrative: true,
  },
  bus: {
    factor: 0.105,
    unit: "km",
    method: "distance",
    source: "Per passenger-km city bus (illustrative)",
    illustrative: true,
  },
  train: {
    factor: 0.041,
    unit: "km",
    method: "distance",
    source: "Indian Railways per passenger-km, electric mix (illustrative)",
    illustrative: true,
  },
  flight: {
    factor: 0.156,
    unit: "km",
    method: "distance",
    source: "Economy short/medium haul per passenger-km (illustrative)",
    illustrative: true,
  },
  ev: {
    factor: 0.053,
    unit: "km",
    method: "distance",
    source: "EV charged on Indian grid mix (illustrative)",
    illustrative: true,
  },
  bicycle: {
    factor: 0,
    unit: "km",
    method: "distance",
    source: "Zero direct operational emissions; lifecycle excluded",
    illustrative: false,
  },
  walking: {
    factor: 0,
    unit: "km",
    method: "distance",
    source: "Zero direct operational emissions; lifecycle excluded",
    illustrative: false,
  },
};

/** Fuel-efficiency method: fuel = km / (km per litre); kg CO2 per litre. */
export const FUEL_EMISSION_PER_LITRE: Record<string, number> = {
  petrol: 2.31,
  diesel: 2.68,
};

/* ------------------------------ ELECTRICITY ------------------------------ */
export const GRID_FACTOR: FactorDef = {
  factor: 0.708,
  unit: "kWh",
  method: "consumption",
  source: "India national grid average, CEA-based (illustrative until verified)",
  illustrative: true,
};

export const LPG_FACTOR_PER_CYLINDER = 42.8; // 14.2 kg cylinder, ~3.0 kg CO2/kg LPG
export const LPG_SOURCE =
  "14.2 kg LPG cylinder, IPCC combustion factor (illustrative)";

/* ---------------------------------- FOOD --------------------------------- */
/** Rough per-day dietary estimates — explicitly NOT precise measurements. */
export const DIET_DAILY_KG: Record<string, FactorDef> = {
  plant_based: {
    factor: 2.9,
    unit: "day",
    method: "estimate",
    source: "Lifecycle diet studies, plant-based avg (illustrative estimate)",
    illustrative: true,
  },
  vegetarian: {
    factor: 3.8,
    unit: "day",
    method: "estimate",
    source: "Lifecycle diet studies, vegetarian avg (illustrative estimate)",
    illustrative: true,
  },
  mixed: {
    factor: 5.2,
    unit: "day",
    method: "estimate",
    source: "Lifecycle diet studies, mixed diet avg (illustrative estimate)",
    illustrative: true,
  },
  meat_heavy: {
    factor: 6.8,
    unit: "day",
    method: "estimate",
    source: "Lifecycle diet studies, meat-heavy avg (illustrative estimate)",
    illustrative: true,
  },
};

/* -------------------------------- SHOPPING ------------------------------- */
export const SHOPPING_TYPES: Record<string, FactorDef> = {
  clothing: {
    factor: 12.5,
    unit: "item",
    method: "item",
    source: "Avg garment cradle-to-gate (illustrative)",
    illustrative: true,
  },
  footwear: {
    factor: 14,
    unit: "item",
    method: "item",
    source: "Avg footwear pair (illustrative)",
    illustrative: true,
  },
  electronics_accessory: {
    factor: 25,
    unit: "item",
    method: "item",
    source: "Small electronics accessory (illustrative)",
    illustrative: true,
  },
  small_appliance: {
    factor: 60,
    unit: "item",
    method: "item",
    source: "Small home appliance (illustrative)",
    illustrative: true,
  },
  smartphone: {
    factor: 70,
    unit: "item",
    method: "item",
    source: "Smartphone embodied emissions (illustrative)",
    illustrative: true,
  },
  grocery_bag: {
    factor: 2.5,
    unit: "bag",
    method: "item",
    source: "Avg mixed grocery bag (illustrative)",
    illustrative: true,
  },
  spend_based: {
    factor: 8,
    unit: "₹1000",
    method: "spend",
    source:
      "Rough spend-based estimate ONLY — spending does not determine actual footprint",
    illustrative: true,
  },
};

export const CATEGORY_LIST: Category[] = [
  "transport",
  "electricity",
  "food",
  "shopping",
];

export const CATEGORY_COLORS: Record<Category, string> = {
  transport: "#2563EB",
  electricity: "#F59E0B",
  food: "#22C55E",
  shopping: "#A855F7",
};
