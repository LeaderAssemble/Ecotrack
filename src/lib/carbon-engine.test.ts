import { describe, expect, it } from "vitest";
import {
  calcElectricity,
  calcFood,
  calcShopping,
  calcTransport,
  CalcError,
  dailySeries,
  streakDays,
} from "./carbon-engine";

describe("transport — distance method", () => {
  it("petrol car 10 km = 1.92 kg", () => {
    expect(calcTransport("petrol_car", 10).emissionsKg).toBeCloseTo(1.92, 2);
  });
  it("walking and cycling are zero", () => {
    expect(calcTransport("walking", 5).emissionsKg).toBe(0);
    expect(calcTransport("bicycle", 12).emissionsKg).toBe(0);
  });
  it("bus uses per-passenger-km factor", () => {
    expect(calcTransport("bus", 20).emissionsKg).toBeCloseTo(2.1, 2);
  });
});

describe("transport — fuel method", () => {
  it("uses distance ÷ efficiency × per-litre factor", () => {
    const r = calcTransport("petrol_car", 160, {
      fuel: "petrol",
      efficiencyKmPerL: 16,
    });
    expect(r.method).toBe("fuel-efficiency");
    expect(r.emissionsKg).toBeCloseTo(10 * 2.31, 2); // 10 litres
  });
  it("never combines both methods in one result", () => {
    const r = calcTransport("diesel_car", 100, {
      fuel: "diesel",
      efficiencyKmPerL: 20,
    });
    // fuel method only — not also distance×0.171
    expect(r.emissionsKg).toBeCloseTo(5 * 2.68, 2);
  });
  it("rejects invalid efficiency", () => {
    expect(() =>
      calcTransport("petrol_car", 100, { fuel: "petrol", efficiencyKmPerL: 0 })
    ).toThrow(CalcError);
  });
});

describe("electricity", () => {
  it("200 kWh single occupant = 141.6 kg", () => {
    expect(calcElectricity(200).emissionsKg).toBeCloseTo(141.6, 1);
  });
  it("divides shared household consumption across occupants", () => {
    const one = calcElectricity(300, 0, 1).emissionsKg;
    const three = calcElectricity(300, 0, 3).emissionsKg;
    expect(three).toBeCloseTo(one / 3, 2);
  });
  it("adds LPG cylinders", () => {
    expect(calcElectricity(0, 1, 1).emissionsKg).toBeCloseTo(42.8, 1);
  });
  it("rejects empty input", () => {
    expect(() => calcElectricity(0, 0, 1)).toThrow(CalcError);
  });
});

describe("food & shopping", () => {
  it("vegetarian day = 3.8 kg estimate", () => {
    expect(calcFood("vegetarian", 1).emissionsKg).toBeCloseTo(3.8, 1);
  });
  it("rejects more than a year of days", () => {
    expect(() => calcFood("mixed", 400)).toThrow(CalcError);
  });
  it("clothing item × quantity", () => {
    expect(calcShopping("clothing", 3).emissionsKg).toBeCloseTo(37.5, 1);
  });
});

describe("validation & aggregation", () => {
  it("rejects negative / zero / NaN quantities", () => {
    expect(() => calcTransport("bus", -4)).toThrow(CalcError);
    expect(() => calcTransport("bus", 0)).toThrow(CalcError);
    expect(() => calcShopping("clothing", NaN)).toThrow(CalcError);
  });
  it("dailySeries fills missing days with 0", () => {
    const s = dailySeries(
      [{ date: new Date().toISOString().slice(0, 10), category: "food", activityType: "mixed", quantity: 1, emissionsKg: 5 }],
      7
    );
    expect(s).toHaveLength(7);
    expect(s[s.length - 1].kg).toBe(5);
    expect(s.slice(0, -1).every((d) => d.kg === 0)).toBe(true);
  });
  it("streak counts consecutive logged days", () => {
    const day = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      return d.toISOString().slice(0, 10);
    };
    const acts = [0, 1, 2, 4].map((n) => ({
      date: day(n),
      category: "food",
      activityType: "mixed",
      quantity: 1,
      emissionsKg: 5,
    }));
    expect(streakDays(acts)).toBe(3);
  });
});
