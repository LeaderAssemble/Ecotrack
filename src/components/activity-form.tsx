"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, Bus, Car, CheckCircle2, Info, Leaf, Phone, ShoppingBag, Train, Plane, Footprints, UtensilsCrossed, Zap, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n";
import { calculate, CalcError } from "@/lib/carbon-engine";
import {
  DIET_DAILY_KG,
  SHOPPING_TYPES,
  TRANSPORT_TYPES,
  type Category,
} from "@/lib/factors";

const TYPE_ICON: Record<string, LucideIcon> = {
  petrol_car: Car,
  diesel_car: Car,
  motorcycle: Bike,
  bus: Bus,
  train: Train,
  flight: Plane,
  ev: Zap,
  bicycle: Bike,
  walking: Footprints,
  plant_based: Leaf,
  vegetarian: Leaf,
  mixed: UtensilsCrossed,
  meat_heavy: UtensilsCrossed,
  electricity: Zap,
  clothing: ShoppingBag,
  footwear: ShoppingBag,
  electronics_accessory: Phone,
  small_appliance: Zap,
  smartphone: Phone,
  grocery_bag: ShoppingBag,
  spend_based: ShoppingBag,
};

const CATS: Category[] = ["transport", "electricity", "food", "shopping"];

const typesFor = (c: Category): string[] =>
  c === "transport"
    ? Object.keys(TRANSPORT_TYPES)
    : c === "electricity"
      ? ["electricity"]
      : c === "food"
        ? Object.keys(DIET_DAILY_KG)
        : Object.keys(SHOPPING_TYPES);

export interface ExistingActivity {
  id: number;
  date: string;
  category: string;
  activityType: string;
  quantity: number;
  unit: string;
  emissionFactor: number;
  emissionsKg: number;
  calculationMethod: string;
  factorSource: string;
  notes: string | null;
}

export default function ActivityForm({
  existing,
  sandbox = false,
}: {
  existing?: ExistingActivity | null;
  sandbox?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();

  const [date, setDate] = useState(
    existing?.date ?? new Date().toISOString().slice(0, 10)
  );
  const [category, setCategory] = useState<Category>(
    (existing?.category as Category) ?? "transport"
  );
  const [type, setType] = useState(existing?.activityType ?? "petrol_car");
  const [quantity, setQuantity] = useState(String(existing?.quantity ?? 10));
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [fuelMethod, setFuelMethod] = useState(
    existing?.calculationMethod === "fuel-efficiency"
  );
  const [fuel, setFuel] = useState<"petrol" | "diesel">("petrol");
  const [efficiency, setEfficiency] = useState("16");
  const [occupants, setOccupants] = useState("1");
  const [lpg, setLpg] = useState("0");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState("");

  const switchCategory = (c: Category) => {
    setCategory(c);
    setType(typesFor(c)[0]);
  };

  /** live preview through the same engine the server-truth uses */
  const preview = useMemo(() => {
    try {
      const q = Number(quantity);
      if (!Number.isFinite(q) || q <= 0) return null;
      return calculate(category, type, q, {
        fuel: fuelMethod ? fuel : undefined,
        efficiency: fuelMethod ? Number(efficiency) : undefined,
        occupants: category === "electricity" ? Number(occupants) : undefined,
        lpgCylinders: category === "electricity" ? Number(lpg) : undefined,
      });
    } catch (e) {
      if (e instanceof CalcError) return null;
      return null;
    }
  }, [quantity, category, type, fuelMethod, fuel, efficiency, occupants, lpg]);

  const qtyLabel =
    category === "transport"
      ? t("act.distance")
      : category === "electricity"
        ? t("act.kwh")
        : category === "food"
          ? t("act.days")
          : `${t("act.quantity")} (${type === "spend_based" ? "₹1000" : t("act.unit")})`;

  const isVehicle = ["petrol_car", "diesel_car", "motorcycle"].includes(type);
  const zeroEmission = ["walking", "bicycle"].includes(type);

  const save = async () => {
    if (!preview) return setErr(t("common.error"));
    setErr("");
    setBusy(true);
    const payload = {
      date,
      category,
      activityType: type,
      quantity: Number(quantity),
      unit: preview.unit,
      emissionFactor: preview.factor,
      emissionsKg: preview.emissionsKg,
      calculationMethod: preview.method,
      factorSource: preview.source,
      notes: notes || null,
    };
    const r = await fetch(
      existing ? `/api/activities/${existing.id}` : "/api/activities",
      {
        method: existing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    setBusy(false);
    if (!r.ok) return setErr(t("common.error"));
    setSaved(true);
    setTimeout(() => {
      if (sandbox) {
        setSaved(false);
      } else {
        router.push("/activities");
        router.refresh();
      }
    }, 900);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
      {/* ------------------------------- form ------------------------------- */}
      <div className="card p-6">
        {!sandbox && (
          <div className="mb-5">
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="date">
              {t("act.date")}
            </label>
            <input
              id="date"
              type="date"
              className="inp"
              max={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div> 
        )}

        <label className="mb-1.5 block text-[12.5px] font-bold">{t("act.category")}</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => switchCategory(c)}
              className={`rounded-xl border px-3 py-2.5 text-[12px] font-bold transition-all active:scale-95 ${
                category === c
                  ? "border-forest bg-forest text-white"
                  : "border-line bg-surface text-muted hover:border-leaf"
              }`}
            >
              {t(`cats.${c}`)}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="type">
            {t("act.type")}
          </label>
          {category === "electricity" ? (
            <div className="inp bg-mist text-muted">{t("act.types.electricity")}</div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {typesFor(category).map((ty) => {
                const I = TYPE_ICON[ty] ?? Info;
                return (
                  <button
                    key={ty}
                    type="button"
                    onClick={() => setType(ty)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[11.5px] font-bold leading-tight transition-all active:scale-95 ${
                      type === ty
                        ? "border-forest bg-leaf-soft text-forest-dark"
                        : "border-line bg-surface text-muted hover:border-leaf"
                    }`}
                  >
                    <I className="h-4 w-4 shrink-0" />
                    {t(`act.types.${ty}`)}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="qty">
              {qtyLabel}
            </label>
            <input
              id="qty"
              type="number"
              min="0"
              step="any"
              className="inp"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          {isVehicle && (
            <div>
              <label className="mb-1.5 flex items-center gap-2 text-[12.5px] font-bold">
                <input
                  type="checkbox"
                  checked={fuelMethod}
                  onChange={(e) => setFuelMethod(e.target.checked)}
                  className="h-4 w-4 accent-forest"
                />
                {t("act.useFuelMethod")}
              </label>
              {fuelMethod && (
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="inp"
                    value={fuel}
                    onChange={(e) => setFuel(e.target.value as "petrol" | "diesel")}
                    aria-label={t("act.fuel")}
                  >
                    <option value="petrol">Petrol</option>
                    <option value="diesel">Diesel</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    className="inp"
                    value={efficiency}
                    onChange={(e) => setEfficiency(e.target.value)}
                    placeholder={t("act.efficiency")}
                    aria-label={t("act.efficiency")}
                  />
                </div>
              )}
            </div>
          )}

          {category === "electricity" && (
            <>
              <div>
                <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="occ">
                  {t("act.occupants")}
                </label>
                <input
                  id="occ"
                  type="number"
                  min="1"
                  max="20"
                  className="inp"
                  value={occupants}
                  onChange={(e) => setOccupants(e.target.value)}
                />
                <p className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-snug text-muted">
                  <Info className="mt-0.5 h-3 w-3 shrink-0" />
                  {t("act.occupancyNote")}
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="lpg">
                  {t("act.lpg")} ({t("common.optional")})
                </label>
                <input
                  id="lpg"
                  type="number"
                  min="0"
                  step="0.5"
                  className="inp"
                  value={lpg}
                  onChange={(e) => setLpg(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        {!sandbox && (
          <div className="mt-5">
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="notes">
              {t("act.notes")} ({t("common.optional")})
            </label>
            <textarea
              id="notes"
              className="inp min-h-20 resize-y"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
            />
          </div>
        )}

        {zeroEmission && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-leaf-soft px-4 py-3 text-[12px] font-semibold leading-relaxed text-forest-dark">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {t("act.zeroNote")}
          </p>
        )}
        {category === "food" && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[12px] font-semibold leading-relaxed text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {t("act.dietNote")}
          </p>
        )}
        {type === "spend_based" && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[12px] font-semibold leading-relaxed text-amber-800">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            {t("act.spendNote")}
          </p>
        )}

        {err && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-danger">
            {err}
          </p>
        )}

        <button
          type="button"
          onClick={save}
          disabled={busy || !preview}
          className="btn-primary mt-6 w-full py-3.5 sm:w-auto sm:px-10"
        >
          {saved ? (
            <>
              <CheckCircle2 className="h-4.5 w-4.5" /> {t("act.savedMsg")}
            </>
          ) : busy ? (
            t("common.loading")
          ) : (
            t("act.saveActivity")
          )}
        </button>
      </div>

      {/* --------------------------- live result --------------------------- */}
      <div className="space-y-4">
        <div className="card bg-gradient-to-b from-forest to-forest-dark p-6 text-white">
          <p className="text-[11px] font-bold uppercase tracking-widest text-white/60">
            {t("act.result")}
          </p>
          <p className="mt-2 text-[40px] font-extrabold leading-none tracking-tight">
            {preview ? preview.emissionsKg.toFixed(2) : "—"}
            <span className="ml-1.5 text-[14px] font-semibold text-white/70">
              kg CO₂e
            </span>
          </p>
          {preview && (
            <p className="mt-3 text-[12px] font-medium text-white/70">
              ≈ {(preview.emissionsKg / 21).toFixed(2)} {lang_tree(t)}
            </p>
          )}
        </div>

        {preview && (
          <div className="card p-5">
            <dl className="space-y-3 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-muted">{t("act.method")}</dt>
                <dd className="text-right font-semibold">{preview.method}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="font-bold text-muted">CO₂e = qty × factor</dt>
                <dd className="text-right font-semibold">
                  {quantity} × {preview.factor} kg/{preview.unit}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-muted">{t("act.source")}</dt>
                <dd className="mt-1 rounded-lg bg-mist px-3 py-2 text-[11.5px] font-medium leading-relaxed text-muted">
                  {preview.source}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}

function lang_tree(t: (k: string) => string) {
  return t("common.estimated").toLowerCase() === "estimated"
    ? "tree-year equivalents (illustrative)"
    : "वृक्ष-वर्ष समतुल्य (सांकेतिक)";
}
