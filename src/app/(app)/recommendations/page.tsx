"use client";

import { useEffect, useState } from "react";
import {
  Bike,
  Check,
  CheckCircle2,
  Info,
  Leaf,
  ShoppingBag,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { EmptyState, ProgressBar, Spinner } from "@/components/ui";
import { useI18n } from "@/i18n";
import { buildRecommendations, type Rec } from "@/lib/recommendations";
import type { ActivityLike } from "@/lib/carbon-engine";

const CAT_ICON: Record<string, LucideIcon> = {
  transport: Bike,
  electricity: Zap,
  food: UtensilsCrossed,
  shopping: ShoppingBag,
};

export default function RecommendationsPage() {
  const { t } = useI18n();
  const [recs, setRecs] = useState<Rec[] | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [hasAny, setHasAny] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/activities?limit=50").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/recommendations").then((r) => (r.ok ? r.json() : null)),
    ]).then(([acts, comp]) => {
      const list: ActivityLike[] = acts?.activities ?? [];
      setHasAny(list.length > 0);
      setRecs(buildRecommendations(list));
      setDone(new Set((comp?.completed ?? []).map((c: { recommendationKey: string }) => c.recommendationKey)));
    });
  }, []);

  const markDone = async (key: string) => {
    setDone((p) => new Set(p).add(key));
    await fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recommendationKey: key }),
    });
  };

  if (recs === null) return <Spinner label={t("common.loading")} />;

  if (!hasAny) {
    return (
      <div className="rise">
        <Header t={t} />
        <div className="mt-6">
          <EmptyState
            title={t("recs.empty")}
            body={t("recs.estimatesNote")}
            ctaLabel={t("nav.addActivity")}
            onCta={() => (window.location.href = "/activities/new")}
          />
        </div>
      </div>
    );
  }

  const doneCount = recs.filter((r) => done.has(r.key)).length;

  return (
    <div className="rise">
      <Header t={t} />

      {/* progress */}
      <div className="card mt-5 p-5">
        <div className="flex items-center justify-between text-[13px] font-bold">
          <span>{t("recs.progress", { done: doneCount, total: recs.length })}</span>
          <span className="text-forest">{Math.round((doneCount / Math.max(recs.length, 1)) * 100)}%</span>
        </div>
        <div className="mt-3">
          <ProgressBar value={doneCount} max={recs.length} height={10} />
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-[11.5px] font-medium leading-snug text-muted">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t("recs.estimatesNote")}
        </p>
      </div>

      <div className="mt-5 space-y-4">
        {recs.map((r, i) => {
          const I = CAT_ICON[r.category] ?? Leaf;
          const isDone = done.has(r.key);
          return (
            <div
              key={r.key}
              className={`card rise p-6 transition-opacity ${isDone ? "opacity-75" : ""}`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="flex min-w-0 items-start gap-3.5">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${isDone ? "bg-leaf-soft text-forest" : "bg-mist text-forest"}`}>
                    <I className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-[15.5px] font-extrabold ${isDone ? "line-through" : ""}`}>
                        {t(`recs.items.${r.key}.title`)}
                      </h3>
                      <span className="rounded-full bg-mist px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                        {t(`cats.${r.category}`)}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-muted">
                      <span className="font-bold text-inkxl">{t("recs.why")}: </span>
                      {t(`recs.items.${r.key}.why`)}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed">
                      <span className="font-bold">{t("recs.action")}: </span>
                      <span className="text-forest-dark">{t(`recs.items.${r.key}.action`)}</span>
                    </p>
                    <p className="mt-2 text-[12px] font-semibold text-muted">
                      {t("recs.potential")}:{" "}
                      {r.savingKgPerYear !== null ? (
                        <span className="text-forest">≈ {r.savingKgPerYear.toFixed(0)} {t("common.kgPerYear")}</span>
                      ) : (
                        <span className="italic">{t("recs.items." + r.key + ".saving")}</span>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => markDone(r.key)}
                  disabled={isDone}
                  className={`shrink-0 self-end rounded-xl px-4 py-2.5 text-[12px] font-bold transition-all active:scale-95 sm:self-auto ${
                    isDone
                      ? "bg-leaf-soft text-forest"
                      : "bg-forest text-white hover:bg-forest-dark"
                  }`}
                >
                  {isDone ? (
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" /> {t("recs.done")}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Check className="h-4 w-4" /> {t("recs.markDone")}
                    </span>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Header({ t }: { t: (k: string) => string }) {
  return (
    <div>
      <h1 className="text-[24px] font-extrabold tracking-tight">{t("recs.title")}</h1>
      <p className="mt-1 text-[13px] font-medium text-muted">{t("recs.subtitle")}</p>
    </div>
  );
}
