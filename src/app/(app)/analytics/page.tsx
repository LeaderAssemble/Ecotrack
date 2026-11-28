"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Leaf,
  PlusCircle,
  Scale,
  Sigma,
  Timer,
} from "lucide-react";
import { TrendArea, WeeklyBars } from "@/components/charts";
import { Chip, EmptyState, ProgressBar, Spinner, StatCard } from "@/components/ui";
import { useI18n } from "@/i18n";
import { CATEGORY_COLORS } from "@/lib/factors";
import { fmtDate, useStats } from "@/lib/use-user";

const PERIODS = ["day", "week", "month", "year"] as const;

export default function AnalyticsPage() {
  const { t, lang } = useI18n();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("month");
  const { stats, loading } = useStats(period);

  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight">{t("analytics.title")}</h1>
          <p className="mt-1 text-[13px] font-medium text-muted">{t("analytics.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <Chip key={p} active={period === p} onClick={() => setPeriod(p)}>
              {t(`analytics.${p}`)}
            </Chip>
          ))}
        </div>
      </div>

      {loading ? (
        <Spinner label={t("common.loading")} />
      ) : !stats || stats.count === 0 ? (
        <div className="mt-6">
          <EmptyState
            title={t("analytics.empty")}
            body={t("recs.empty")}
            ctaLabel={t("nav.addActivity")}
            onCta={() => (window.location.href = "/activities/new")}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <StatCard
              accent
              label={t("analytics.total")}
              value={
                <>
                  {stats.total.toFixed(1)}
                  <span className="ml-1 text-[13px] font-semibold opacity-75">kg</span>
                </>
              }
              sub={
                stats.prevTotal > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    {stats.total <= stats.prevTotal ? (
                      <ArrowDownRight className="h-3.5 w-3.5 text-leaf" />
                    ) : (
                      <ArrowUpRight className="h-3.5 w-3.5 text-red-300" />
                    )}
                    {Math.abs(
                      Math.round(((stats.total - stats.prevTotal) / stats.prevTotal) * 100)
                    )}
                    % {t("analytics.vsPrev", { period: t(`analytics.${period}`).toLowerCase() })}
                  </span>
                ) : (
                  t("dash.noPrev")
                )
              }
              icon={<Sigma className="h-4 w-4" />}
            />
            <StatCard
              label={t("analytics.avgDaily")}
              value={
                <>
                  {stats.avgDaily.toFixed(1)}
                  <span className="ml-1 text-[13px] font-semibold text-muted">kg</span>
                </>
              }
              sub={`${stats.count} ${t("hist.rows", { n: stats.count }).replace(String(stats.count), "").trim()}`}
              icon={<Timer className="h-4 w-4" />}
            />
            <StatCard
              label={t("analytics.highestActivity")}
              value={
                stats.highest ? (
                  <span className="text-[16px] leading-snug">
                    {t(`act.types.${stats.highest.activityType}`)}
                  </span>
                ) : (
                  "—"
                )
              }
              sub={
                stats.highest
                  ? `${stats.highest.emissionsKg.toFixed(1)} kg · ${fmtDate(stats.highest.date, lang)}`
                  : ""
              }
              icon={<Award className="h-4 w-4" />}
            />
            <StatCard
              label={t("analytics.lowestCategory")}
              value={
                stats.lowestCategory ? (
                  <span className="text-[16px]">{t(`cats.${stats.lowestCategory}`)}</span>
                ) : (
                  "—"
                )
              }
              sub={
                stats.lowestCategory
                  ? `${stats.byCategory[stats.lowestCategory].toFixed(1)} kg ${t("common.estimated").toLowerCase()}`
                  : ""
              }
              icon={<Leaf className="h-4 w-4" />}
            />
          </div>

          <div className="card p-6">
            <h2 className="text-[15px] font-bold">{t("analytics.trend")}</h2>
            <div className="mt-4">
              <TrendArea data={stats.series} formatDate={(d) => fmtDate(d, lang)} />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-6">
              <h2 className="text-[15px] font-bold">{t("dash.breakdown")}</h2>
              <div className="mt-4 space-y-4">
                {Object.entries(stats.byCategory)
                  .filter(([, v]) => v > 0)
                  .sort((a, b) => b[1] - a[1])
                  .map(([c, kg]) => (
                    <div key={c}>
                      <div className="mb-1.5 flex justify-between text-[12.5px] font-bold">
                        <span>{t(`cats.${c}`)}</span>
                        <span>
                          {kg.toFixed(1)} kg · {Math.round((kg / stats.total) * 100)}%
                        </span>
                      </div>
                      <ProgressBar
                        value={kg}
                        max={Math.max(...Object.values(stats.byCategory))}
                        color={CATEGORY_COLORS[c as keyof typeof CATEGORY_COLORS]}
                        height={9}
                      />
                    </div>
                  ))}
              </div>
            </div>
            <div className="card p-6">
              <h2 className="text-[15px] font-bold">{t("dash.weeklyBars")}</h2>
              <div className="mt-4">
                <WeeklyBars data={stats.weeks} />
              </div>
            </div>
          </div>

          {/* goal progress */}
          <div className="card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold">{t("goals.progress")}</h2>
              <Link href="/goals" className="text-[12px] font-bold text-forest hover:underline">
                {t("goals.setTarget")} →
              </Link>
            </div>
            <div className="mt-4">
              <ProgressBar value={stats.monthTotal} max={stats.monthlyTarget} height={12} />
              <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-muted">
                <Scale className="h-3.5 w-3.5" />
                {t("dash.goalUsed", {
                  used: stats.monthTotal.toFixed(1),
                  target: stats.monthlyTarget,
                })}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
