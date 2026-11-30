"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Bike,
  CalendarDays,
  Calculator,
  CarFront,
  CheckCircle2,
  Flame,
  Leaf,
  Lightbulb,
  PlusCircle,
  Share2,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Target,
  TreePine,
  TrendingDown,
  Trophy,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  equivalents,
  fmtInt,
  isoWeek,
  projectedMonthTotal,
  treesEquivalent,
} from "@/lib/equivalents";
import { CategoryDoughnut, TrendArea, WeeklyBars } from "@/components/charts";
import ImpactExplorer from "@/components/impact-explorer";
import { ProgressBar, Spinner, StatCard } from "@/components/ui";
import { useI18n } from "@/i18n";
import { CATEGORY_COLORS } from "@/lib/factors";
import { buildAchievements } from "@/lib/recommendations";
import { fmtDate, useStats, useUser } from "@/lib/use-user";

const CAT_ICON: Record<string, LucideIcon> = {
  transport: Bike,
  electricity: Zap,
  food: UtensilsCrossed,
  shopping: ShoppingBag,
};

interface RecentRow {
  id: number;
  date: string;
  category: string;
  activityType: string;
  quantity: number;
  unit: string;
  emissionsKg: number;
}

export default function DashboardPage() {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const { stats, loading, unauthorized, reload } = useStats("month");
  const [recent, setRecent] = useState<RecentRow[]>([]);
  const [allActs, setAllActs] = useState<{ date: string; category: string; activityType: string; quantity: number; emissionsKg: number }[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadActivities = async (url: string, apply: (activities: RecentRow[]) => void) => {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const data = await response.json();
          apply(data.activities ?? []);
          return;
        } catch {
          if (attempt === 0) await new Promise((resolve) => window.setTimeout(resolve, 600));
        }
      }
    };

    void loadActivities("/api/activities?limit=5", (activities) =>
      setRecent(activities)
    );
    void loadActivities("/api/activities?limit=50&page=1", (activities) =>
      setAllActs(activities)
    );
  }, []);

  if (loading || !user) return <Spinner label={t("common.loading")} />;

  const firstName = user.fullName.trim().split(" ")[0];
  const hasData = (stats?.allCount ?? 0) > 0;

  const shareImpact = async () => {
    if (!stats) return;
    const text = t("share.text", {
      kg: stats.monthTotal.toFixed(1),
      trees: treesEquivalent(stats.monthTotal),
    });
    const payload = { title: "EcoTrack", text, url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(payload);
      else {
        await navigator.clipboard.writeText(`${text} ${payload.url}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      /* user dismissed share sheet */
    }
  };

  if (stats && !hasData) {
    const starterSteps = [
      {
        href: "/activities/new",
        icon: PlusCircle,
        title: t("dash.firstActivity"),
        body: t("dash.firstActivityBody"),
        action: t("nav.addActivity"),
      },
      {
        href: "/calculator",
        icon: Calculator,
        title: t("dash.tryCalculator"),
        body: t("dash.tryCalculatorBody"),
        action: t("nav.calculator"),
      },
      {
        href: "/goals",
        icon: Target,
        title: t("dash.setGoal"),
        body: t("dash.setGoalBody"),
        action: t("goals.setTarget"),
      },
    ];

    return (
      <div className="rise">
        <Greeting t={t} name={firstName} />
        <section
          aria-labelledby="getting-started-title"
          className="card mt-6 p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-forest">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 id="getting-started-title" className="text-[16px] font-extrabold">
                {t("dash.gettingStartedTitle")}
              </h2>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                {t("dash.gettingStartedSub")}
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {starterSteps.map(({ href, icon: Icon, title, body, action }, index) => (
              <Link
                key={href}
                href={href}
                className="group flex items-start gap-3 rounded-2xl border border-line bg-mist p-3 transition-colors hover:border-leaf hover:bg-leaf-soft sm:min-h-40 sm:flex-col sm:p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-forest">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1 sm:flex sm:flex-1 sm:flex-col">
                  <div className="flex items-baseline gap-2">
                    <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-muted">
                      0{index + 1}
                    </span>
                    <h3 className="text-[13px] font-extrabold">{title}</h3>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">{body}</p>
                  <span className="mt-2 flex items-center justify-between text-[11.5px] font-bold text-forest sm:mt-auto sm:pt-3">
                    {action}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    );
  }
  if (!stats) {
    return (
      <div className="card rise mx-auto mt-8 max-w-lg p-6 text-center" role="alert">
        <p className="text-[13px] font-medium text-muted">
          {t(unauthorized ? "common.sessionExpired" : "common.error")}
        </p>
        <button
          type="button"
          onClick={() => {
            if (unauthorized) window.location.assign("/login");
            else void reload();
          }}
          className="btn-primary mt-4"
        >
          {t(unauthorized ? "common.signInAgain" : "common.retry")}
        </button>
      </div>
    );
  }

  const deltaPct =
    stats.prevTotal > 0
      ? Math.round(((stats.monthTotal - stats.prevTotal) / stats.prevTotal) * 100)
      : null;
  const goal = stats.monthlyTarget;
  const goalLeft = Math.max(0, goal - stats.monthTotal);
  const cats = Object.entries(stats.byCategory).filter(([, v]) => v > 0);
  const catMax = Math.max(...Object.values(stats.byCategory), 1);
  const doughnut = Object.entries(stats.byCategory).map(([category, kg]) => ({
    category,
    kg,
  }));
  const badges = buildAchievements(allActs, stats.streak, goal);
  const earnedCount = badges.filter((b) => b.earned).length;

  const eqs = equivalents(stats.monthTotal);
  const EQ_ICON = [TreePine, Smartphone, CarFront];
  const projection = projectedMonthTotal(stats.monthTotal);
  const weekFact = t(`fact.f${(isoWeek() % 6) + 1}`);

  return (
    <div className="space-y-6">
      <Greeting t={t} name={firstName} onShare={shareImpact} copied={copied} />

      {/* stat cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard
          accent
          label={t("dash.todayEmissions")}
          value={
            <>
              {stats.todayTotal.toFixed(1)}
              <span className="ml-1 text-[13px] font-semibold opacity-75">kg</span>
            </>
          }
          sub={t("common.today")}
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <StatCard
          label={t("dash.monthEmissions")}
          value={
            <>
              {stats.monthTotal.toFixed(1)}
              <span className="ml-1 text-[13px] font-semibold text-muted">kg</span>
            </>
          }
          sub={
            deltaPct !== null ? (
              <span className={`inline-flex items-center gap-1 ${deltaPct <= 0 ? "text-forest" : "text-danger"}`}>
                {deltaPct <= 0 ? <ArrowDownRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                {t("dash.vsPrev", {
                  pct: Math.abs(deltaPct),
                  dir: t(deltaPct <= 0 ? "dash.down" : "dash.up"),
                })}
              </span>
            ) : (
              t("dash.noPrev")
            )
          }
          icon={<TrendingDown className="h-4 w-4" />}
        />
        <StatCard
          label={t("dash.avgDaily")}
          value={
            <>
              {stats.avgDaily30.toFixed(1)}
              <span className="ml-1 text-[13px] font-semibold text-muted">kg</span>
            </>
          }
          sub={`${(stats.avgDaily30 * 365).toFixed(0)} ${t("common.kgPerYear")}`}
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label={t("goals.streak")}
          value={t("goals.streakDays", { days: stats.streak })}
          sub={t("goals.keepGoing")}
          icon={<Flame className="h-4 w-4" />}
        />
      </div>

      {/* goal progress */}
      <div className="card rise p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf-soft text-forest">
              <Target className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-[15px] font-bold">{t("dash.goalProgress")}</h2>
              <p className="text-[12px] font-medium text-muted">
                {t("dash.goalUsed", {
                  used: stats.monthTotal.toFixed(1),
                  target: goal,
                })}
              </p>
            </div>
          </div>
          <p className={`text-[12.5px] font-bold ${stats.monthTotal > goal ? "text-danger" : "text-forest"}`}>
            {stats.monthTotal > goal
              ? t("dash.goalOver", { over: (stats.monthTotal - goal).toFixed(1) })
              : t("dash.goalLeft", { left: goalLeft.toFixed(1) })}
          </p>
        </div>
        <div className="mt-4">
          <ProgressBar value={stats.monthTotal} max={goal} height={12} />
        </div>
        <p className="mt-2.5 text-[11.5px] font-semibold">
          {t("proj.pace", { proj: projection })}{" "}
          <span className={projection <= goal ? "text-forest" : "text-danger"}>
            ·{" "}
            {projection <= goal
              ? t("proj.onTrack")
              : t("proj.over", { target: goal })}
          </span>
        </p>
      </div>

      {/* interactive category explorer */}
      <ImpactExplorer values={stats.byCategory} />

      {/* real-world equivalents */}
      <div className="rise">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-bold uppercase tracking-wider text-muted">
              {t("eq.title")}
            </h2>
            <p className="text-[11px] font-medium text-muted/80">{t("eq.sub")}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {eqs.map((e, i) => {
            const I = EQ_ICON[i];
            return (
              <div
                key={e.key}
                className="card flex flex-col items-center gap-1.5 p-4 text-center transition-all hover:-translate-y-0.5 hover:border-leaf"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-leaf-soft text-forest">
                  <I className="h-5 w-5" strokeWidth={1.9} />
                </span>
                <p className="text-[19px] font-extrabold leading-tight tracking-tight">
                  {e.key === "phones" ? fmtInt(e.value) : e.value.toFixed(1)}
                </p>
                <p className="text-[10.5px] font-semibold leading-tight text-muted">
                  {t(`eq.${e.key}`)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* quick actions */}
      <div>
        <h2 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-muted">
          {t("dash.quickActions")}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { href: "/activities/new", icon: PlusCircle, label: t("nav.addActivity") },
            { href: "/calculator", icon: Calculator, label: t("nav.calculator") },
            { href: "/analytics", icon: BarChart3, label: t("nav.analytics") },
            { href: "/recommendations", icon: Lightbulb, label: t("nav.recommendations") },
            { href: "/goals", icon: Target, label: t("goals.setTarget") },
          ].map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className={`card group flex items-center gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-leaf hover:shadow-md ${
                a.href === "/recommendations" ? "col-span-2 sm:col-span-1" : ""
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-forest transition-colors group-hover:bg-forest group-hover:text-white">
                <a.icon className="h-5 w-5" strokeWidth={2} />
              </span>
              <span className="text-[12.5px] font-bold leading-tight">{a.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* charts row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card rise p-6">
          <h2 className="text-[15px] font-bold">{t("dash.dailyTrend")}</h2>
          <div className="mt-4">
            <TrendArea data={stats.series.slice(-14)} formatDate={(d) => fmtDate(d, lang)} />
          </div>
        </div>
        <div className="card rise p-6">
          <h2 className="text-[15px] font-bold">{t("dash.categoryShare")}</h2>
          <div className="mt-2 flex items-center">
            <div className="w-1/2">
              <CategoryDoughnut data={doughnut} labelFor={(c) => t(`cats.${c}`)} />
            </div>
            <ul className="w-1/2 space-y-2.5">
              {cats.map(([c, kg]) => {
                const I = CAT_ICON[c];
                return (
                  <li key={c} className="flex items-center gap-2.5 text-[12px] font-semibold">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg"
                      style={{ background: `${CATEGORY_COLORS[c as keyof typeof CATEGORY_COLORS]}18`, color: CATEGORY_COLORS[c as keyof typeof CATEGORY_COLORS] }}
                    >
                      <I className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex-1">{t(`cats.${c}`)}</span>
                    <span className="text-muted">{kg.toFixed(1)} kg</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* category breakdown */}
        <div className="card rise p-6">
          <h2 className="text-[15px] font-bold">{t("dash.breakdown")}</h2>
          <div className="mt-4 space-y-4">
            {cats.map(([c, kg]) => {
              const I = CAT_ICON[c];
              const color = CATEGORY_COLORS[c as keyof typeof CATEGORY_COLORS];
              return (
                <div key={c}>
                  <div className="mb-1.5 flex items-center justify-between text-[12.5px] font-bold">
                    <span className="flex items-center gap-2">
                      <I className="h-4 w-4" style={{ color }} />
                      {t(`cats.${c}`)}
                    </span>
                    <span>
                      {kg.toFixed(1)} kg
                      <span className="ml-2 font-medium text-muted">
                        {Math.round((kg / stats.total) * 100)}%
                      </span>
                    </span>
                  </div>
                  <ProgressBar value={kg} max={catMax} color={color} height={9} />
                </div>
              );
            })}
          </div>
          <h2 className="mb-2 mt-7 text-[15px] font-bold">{t("dash.weeklyBars")}</h2>
          <WeeklyBars data={stats.weeks} />
        </div>

        <div className="space-y-4">
          {/* recent activities */}
          <div className="card rise p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">{t("dash.recentActivities")}</h2>
              <Link href="/activities" className="flex items-center gap-1 text-[12px] font-bold text-forest hover:underline">
                {t("dash.viewAll")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="mt-4 space-y-2.5">
              {recent.map((r) => {
                const I = CAT_ICON[r.category] ?? Leaf;
                return (
                  <li key={r.id} className="flex items-center gap-3 rounded-xl border border-line/70 bg-mist/60 px-3.5 py-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface text-forest shadow-sm">
                      <I className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold">
                        {t(`act.types.${r.activityType}`)}
                      </p>
                      <p className="text-[10.5px] font-medium text-muted">
                        {fmtDate(r.date, lang)} · {r.quantity} {r.unit}
                      </p>
                    </div>
                    <p className="text-[12.5px] font-extrabold">{r.emissionsKg.toFixed(1)} kg</p>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* tip + achievements */}
          <div className="card rise border-l-4 !border-l-leaf p-5">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
              <Lightbulb className="h-3.5 w-3.5 text-warm" />
              {t("dash.tipsTitle")}
            </p>
            <p className="mt-2 text-[13px] font-semibold leading-relaxed">
              {t("recs.items.electricity_ac.title")} — {t("recs.items.electricity_ac.action")}
            </p>
          </div>

          {/* rotating climate fact */}
          <div className="card rise border-l-4 !border-l-amber-400 p-5">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
              <Sparkles className="h-3.5 w-3.5 text-warm" />
              {t("fact.title")}
            </p>
            <p className="mt-2 text-[13px] font-semibold leading-relaxed">{weekFact}</p>
          </div>

          <Link href="/goals" className="card rise flex items-center gap-4 p-5 transition-all hover:-translate-y-0.5 hover:border-leaf hover:shadow-md">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Trophy className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="text-[13.5px] font-bold">{t("dash.achievements")}</p>
              <p className="text-[11.5px] font-medium text-muted">
                {t("goals.badgesEarned", { earned: earnedCount, total: badges.length })}
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function Greeting({
  t,
  name,
  onShare,
  copied,
}: {
  t: (k: string, v?: Record<string, string | number>) => string;
  name: string;
  onShare?: () => void;
  copied?: boolean;
}) {
  return (
    <div className="rise flex flex-wrap items-end justify-between gap-2">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight md:text-[30px]">
          {t("dash.hello", { name })}
        </h1>
        <p className="mt-0.5 text-[13px] font-medium text-muted">{t("dash.dateSub")}</p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <p className="text-[12px] font-semibold text-muted">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
        {onShare && (
          <button
            type="button"
            onClick={onShare}
            className="btn-ghost !px-3.5 !py-2 !text-[12px]"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-forest" />
                {t("share.copied")}
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                {t("share.btn")}
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
