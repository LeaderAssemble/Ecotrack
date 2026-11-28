"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  FlaskConical,
  Globe2,
  ShieldCheck,
  TreePine,
  Users,
} from "lucide-react";
import { CategoryDoughnut, WeeklyBars } from "@/components/charts";
import { Spinner } from "@/components/ui";
import { useI18n } from "@/i18n";
import { CATEGORY_COLORS } from "@/lib/factors";
import { treesEquivalent } from "@/lib/equivalents";

interface Payload {
  activities: number;
  totalKg: number;
  members: number;
  demoActivities: number;
  byCategory: Record<string, number>;
  weekly: { label: string; kg: number; count: number }[];
}

export default function CommunityPage() {
  const { t } = useI18n();
  const [data, setData] = useState<Payload | null>(null);

  useEffect(() => {
    fetch("/api/community")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => setData(null));
  }, []);

  if (!data) return <Spinner label={t("common.loading")} />;

  const trees = treesEquivalent(data.totalKg);
  const doughnut = Object.entries(data.byCategory).map(([category, kg]) => ({
    category,
    kg,
  }));

  return (
    <div className="rise">
      <div>
        <h1 className="text-[24px] font-extrabold tracking-tight">{t("comm.title")}</h1>
        <p className="mt-1 text-[13px] font-medium text-muted">{t("comm.sub")}</p>
      </div>

      {/* hero aggregate */}
      <div className="card mt-5 overflow-hidden bg-gradient-to-br from-forest to-forest-dark text-white">
        <div className="relative p-7">
          <Globe2 className="absolute -right-6 -top-6 h-36 w-36 text-white/[0.07]" />
          <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/65">
            {t("comm.tracked")}
          </p>
          <p className="mt-2 text-[44px] font-extrabold leading-none tracking-tight">
            {data.totalKg.toFixed(0)}
            <span className="ml-2 text-[16px] font-semibold text-white/70">kg CO₂e</span>
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              { icon: Activity, v: data.activities.toLocaleString(), l: t("comm.activities") },
              { icon: Users, v: data.members.toLocaleString(), l: t("comm.members") },
              { icon: TreePine, v: trees.toLocaleString(), l: t("comm.trees") },
            ].map((s, i) => (
              <div key={i} className="rounded-2xl bg-white/10 px-3.5 py-3 backdrop-blur-sm">
                <s.icon className="h-4.5 w-4.5 text-leaf" strokeWidth={2} />
                <p className="mt-1.5 text-[19px] font-extrabold leading-tight">{s.v}</p>
                <p className="text-[10px] font-semibold leading-tight text-white/65">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* weekly + category share */}
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="card rise p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <BarChart3 className="h-4.5 w-4.5 text-forest" />
            {t("comm.weekly")}
          </h2>
          <div className="mt-4">
            <WeeklyBars data={data.weekly.map((w) => ({ label: w.label, kg: w.kg }))} />
          </div>
        </div>
        <div className="card rise p-6">
          <h2 className="text-[15px] font-bold">{t("comm.share")}</h2>
          <div className="mt-2 flex items-center">
            <div className="w-1/2">
              <CategoryDoughnut data={doughnut} labelFor={(c) => t(`cats.${c}`)} />
            </div>
            <ul className="w-1/2 space-y-2.5">
              {Object.entries(data.byCategory).map(([c, kg]) => (
                <li key={c} className="flex items-center gap-2.5 text-[12px] font-semibold">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ background: CATEGORY_COLORS[c as keyof typeof CATEGORY_COLORS] }}
                  />
                  <span className="flex-1">{t(`cats.${c}`)}</span>
                  <span className="text-muted">{kg.toFixed(0)} kg</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* privacy notes */}
      <div className="mt-5 space-y-3">
        <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[12px] font-medium leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
          {t("comm.note")}
        </p>
        {data.demoActivities > 0 && (
          <p className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] font-medium leading-relaxed text-amber-800">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
            {t("comm.demoNote")}
          </p>
        )}
      </div>
    </div>
  );
}
