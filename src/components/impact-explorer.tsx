"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bike,
  Lightbulb,
  ShoppingBag,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/i18n";
import { CATEGORY_COLORS, type Category } from "@/lib/factors";

const ICONS: Record<Category, LucideIcon> = {
  transport: Bike,
  electricity: Zap,
  food: UtensilsCrossed,
  shopping: ShoppingBag,
};

const TIP_KEY: Record<Category, string> = {
  transport: "transport_public",
  electricity: "electricity_ac",
  food: "food_plant",
  shopping: "shopping_repair",
};

/** Clickable category explorer: turns a static breakdown into a mini story. */
export default function ImpactExplorer({
  values,
}: {
  values: Record<string, number>;
}) {
  const { t } = useI18n();
  const available = useMemo(
    () =>
      (Object.keys(ICONS) as Category[])
        .map((category) => ({ category, kg: values[category] ?? 0 }))
        .sort((a, b) => b.kg - a.kg),
    [values]
  );
  const [selected, setSelected] = useState<Category>(
    available[0]?.category ?? "transport"
  );

  const total = available.reduce((s, x) => s + x.kg, 0) || 1;
  const current = available.find((x) => x.category === selected) ?? available[0];
  const pct = Math.round(((current?.kg ?? 0) / total) * 100);
  const color = CATEGORY_COLORS[selected];
  const Icon = ICONS[selected];
  const tip = TIP_KEY[selected];

  return (
    <div className="card overflow-hidden p-5 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-forest">
            {t("interact.explorer")}
          </p>
          <h2 className="mt-1 text-[15px] font-bold">{t("dash.breakdown")}</h2>
        </div>
        <p className="text-[11px] font-medium text-muted">{t("interact.tap")}</p>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2">
        {available.map((x) => {
          const I = ICONS[x.category];
          const active = selected === x.category;
          return (
            <motion.button
              key={x.category}
              type="button"
              onClick={() => setSelected(x.category)}
              whileTap={{ scale: 0.94 }}
              className={`relative flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-2xl border px-1 py-3 transition-colors ${
                active
                  ? "border-transparent text-white"
                  : "border-line bg-mist/60 text-muted hover:border-leaf"
              }`}
              style={active ? { background: color } : undefined}
            >
              {active && (
                <motion.span
                  layoutId="impact-glow"
                  className="absolute inset-0 bg-white/10"
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <I className="relative h-4.5 w-4.5" />
              <span className="relative w-full truncate text-center text-[9.5px] font-bold">
                {t(`cats.${x.category}`)}
              </span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selected}
          initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
          transition={{ duration: 0.24 }}
          className="mt-4 rounded-2xl bg-mist p-4"
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ background: color }}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-[13px] font-bold">{t(`cats.${selected}`)}</p>
                <p className="text-[15px] font-extrabold" style={{ color }}>
                  {(current?.kg ?? 0).toFixed(1)} kg
                </p>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
                <motion.div
                  key={`${selected}-bar`}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ type: "spring", stiffness: 100, damping: 18 }}
                  className="h-full rounded-full"
                  style={{ background: color }}
                />
              </div>
              <p className="mt-1 text-[10.5px] font-semibold text-muted">
                {pct}% of your selected-period footprint
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl bg-surface px-3.5 py-3">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warm" />
            <div className="min-w-0 flex-1">
              <p className="text-[11.5px] font-bold">{t(`recs.items.${tip}.title`)}</p>
              <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                {t(`recs.items.${tip}.action`)}
              </p>
            </div>
            <Link
              href="/recommendations"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-leaf-soft text-forest transition-transform hover:translate-x-0.5"
              aria-label={t("nav.recommendations")}
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
