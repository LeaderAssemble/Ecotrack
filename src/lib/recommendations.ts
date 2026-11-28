/**
 * Recommendation engine — derives a prioritised action plan from the user's
 * ACTUAL saved activity data. Savings are computed only where a defensible
 * rough calculation exists; everything is labelled an estimate.
 */

import type { Category } from "./factors";
import { round2, type ActivityLike } from "./carbon-engine";

export interface Rec {
  key: string;
  category: Category;
  priority: number; // higher = show earlier
  savingKgPerYear: number | null; // null = qualitative only
}

const DAYS_IN_YEAR = 365;

export function buildRecommendations(
  acts: ActivityLike[]
): Rec[] {
  const recs: Rec[] = [];
  if (acts.length === 0) return recs;

  const byCat: Record<string, number> = {};
  for (const a of acts) byCat[a.category] = (byCat[a.category] ?? 0) + a.emissionsKg;
  const total = Object.values(byCat).reduce((s, v) => s + v, 0) || 1;

  const transport = acts.filter((a) => a.category === "transport");
  const motorised = transport.filter(
    (a) => !["walking", "bicycle"].includes(a.activityType) && a.emissionsKg > 0
  );
  const carTrips = transport.filter((a) =>
    ["petrol_car", "diesel_car"].includes(a.activityType)
  );
  const shortMotor = motorised.filter((a) => a.quantity <= 5);
  const publicShare =
    transport.filter((a) => ["bus", "train"].includes(a.activityType)).length /
    Math.max(transport.length, 1);

  if (carTrips.length >= 2 && publicShare < 0.5) {
    recs.push({
      key: "transport_public",
      category: "transport",
      priority: 100 * ((byCat.transport ?? 0) / total),
      savingKgPerYear: round2(12 * 0.192 * 3 * 52 * 0.8), // 3 car trips/wk → metro
    });
  }
  if (shortMotor.length >= 2) {
    recs.push({
      key: "transport_active",
      category: "transport",
      priority: 60 * ((byCat.transport ?? 0) / total),
      savingKgPerYear: round2(
        shortMotor.length * 0.192 * 3 * (DAYS_IN_YEAR / 7) * 0.5
      ),
    });
  }
  if (carTrips.length >= 6) {
    recs.push({
      key: "transport_combine",
      category: "transport",
      priority: 40 * ((byCat.transport ?? 0) / total),
      savingKgPerYear: round2(2 * 6 * 0.192 * 52),
    });
  }
  if (carTrips.length >= 4) {
    recs.push({
      key: "transport_carpool",
      category: "transport",
      priority: 45 * ((byCat.transport ?? 0) / total),
      savingKgPerYear: null,
    });
  }

  const elecTotal = byCat.electricity ?? 0;
  const elecEntries = acts.filter((a) => a.category === "electricity");
  if (elecTotal > 0 && elecTotal / total > 0.25) {
    recs.push({
      key: "electricity_standby",
      category: "electricity",
      priority: 90 * (elecTotal / total),
      savingKgPerYear: round2(elecTotal * 0.07 * 12),
    });
    recs.push({
      key: "electricity_ac",
      category: "electricity",
      priority: 80 * (elecTotal / total),
      savingKgPerYear: round2(elecTotal * 0.5 * 0.12 * 12),
    });
  }
  if (elecEntries.length >= 1) {
    recs.push({
      key: "electricity_monitor",
      category: "electricity",
      priority: 50 * (elecTotal / total),
      savingKgPerYear: round2(elecTotal * 0.04 * 12) || null,
    });
  }

  const meatDays = acts.filter(
    (a) => a.category === "food" && a.activityType === "meat_heavy"
  ).length;
  const foodDays = acts.filter((a) => a.category === "food").length;
  if (meatDays >= 1) {
    recs.push({
      key: "food_plant",
      category: "food",
      priority: 85 * ((byCat.food ?? 0) / total),
      savingKgPerYear: round2(Math.min(meatDays, 5) * (6.8 - 2.9) * 52 * 0.4),
    });
  }
  if (foodDays >= 2) {
    recs.push({
      key: "food_waste",
      category: "food",
      priority: 35,
      savingKgPerYear: null,
    });
  }

  const shopping = acts.filter((a) => a.category === "shopping");
  if (shopping.length >= 2) {
    recs.push({
      key: "shopping_repair",
      category: "shopping",
      priority: 55 * ((byCat.shopping ?? 0) / total),
      savingKgPerYear: round2(30),
    });
    recs.push({
      key: "shopping_durable",
      category: "shopping",
      priority: 30,
      savingKgPerYear: null,
    });
  }

  return recs.sort((a, b) => b.priority - a.priority).slice(0, 10);
}

/* ------------------------------ achievements ------------------------------ */

export interface Achievement {
  key: string;
  earned: boolean;
  earnedOn: string | null;
}

export function buildAchievements(
  acts: ActivityLike[],
  streak: number,
  monthlyTarget: number
): Achievement[] {
  const first = acts
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))[0]?.date ?? null;

  // day totals
  const byDay = new Map<string, number>();
  for (const a of acts) byDay.set(a.date, (byDay.get(a.date) ?? 0) + a.emissionsKg);

  const lowTransportDay =
    acts.find(
      (a) =>
        a.category === "transport" &&
        (["walking", "bicycle", "train"].includes(a.activityType) ||
          a.emissionsKg < 0.5)
    )?.date ?? null;

  let lowElecDay: string | null = null;
  const elecByDay = new Map<string, number>();
  for (const a of acts.filter((x) => x.category === "electricity"))
    elecByDay.set(a.date, (elecByDay.get(a.date) ?? 0) + a.emissionsKg);
  for (const [d, v] of elecByDay)
    if (v > 0 && v < 4) {
      lowElecDay = d;
      break;
    }

  const plantDays = new Set(
    acts
      .filter(
        (a) =>
          a.category === "food" &&
          ["plant_based", "vegetarian"].includes(a.activityType)
      )
      .map((a) => a.date)
  );

  const dailyBudget = monthlyTarget / 30;
  let champ = false;
  let champDate: string | null = null;
  const sortedDays = [...byDay.keys()].sort();
  let run = 0;
  for (let i = 0; i < sortedDays.length; i++) {
    if ((byDay.get(sortedDays[i]) ?? 0) <= dailyBudget) {
      run++;
      if (run >= 7) {
        champ = true;
        champDate = sortedDays[i];
        break;
      }
    } else run = 0;
  }

  return [
    { key: "first_step", earned: acts.length > 0, earnedOn: first },
    { key: "green_commuter", earned: !!lowTransportDay, earnedOn: lowTransportDay },
    { key: "energy_saver", earned: !!lowElecDay, earnedOn: lowElecDay },
    {
      key: "waste_reducer",
      earned: plantDays.size >= 3,
      earnedOn: plantDays.size >= 3 ? [...plantDays].sort()[2] : null,
    },
    { key: "consistent", earned: streak >= 3, earnedOn: streak >= 3 ? first : null },
    { key: "climate_champion", earned: champ, earnedOn: champDate },
  ];
}
