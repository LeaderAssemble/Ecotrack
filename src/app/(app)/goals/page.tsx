"use client";

import { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Flag,
  Flame,
  Lock,
  PartyPopper,
  Target,
} from "lucide-react";
import { ProgressBar, Spinner } from "@/components/ui";
import { useI18n } from "@/i18n";
import { isoWeek } from "@/lib/equivalents";
import { buildAchievements, type Achievement } from "@/lib/recommendations";
import type { ActivityLike } from "@/lib/carbon-engine";
import { fmtDate, useUser } from "@/lib/use-user";

export default function GoalsPage() {
  const { t, lang } = useI18n();
  const { refresh } = useUser();
  const [target, setTarget] = useState("120");
  const [monthTotal, setMonthTotal] = useState(0);
  const [streak, setStreak] = useState(0);
  const [monthlyTarget, setMonthlyTarget] = useState(120);
  const [badges, setBadges] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedMsg, setSavedMsg] = useState(false);
  const [joined, setJoined] = useState(false);

  const weekId = isoWeek();
  const challengeIdx = weekId % 4;
  const challengeKey = `challenge_w${weekId}`;

  useEffect(() => {
    Promise.all([
      fetch("/api/stats?period=month").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/activities?limit=50").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/recommendations").then((r) => (r.ok ? r.json() : null)),
    ]).then(([stats, acts, comp]) => {
      if (stats) {
        setMonthTotal(stats.monthTotal);
        setMonthlyTarget(stats.monthlyTarget);
        setTarget(String(stats.monthlyTarget));
        setStreak(stats.streak ?? 0);
      }
      const list: ActivityLike[] = acts?.activities ?? [];
      setBadges(buildAchievements(list, stats?.streak ?? 0, stats?.monthlyTarget ?? 120));
      const done: string[] = (comp?.completed ?? []).map(
        (c: { recommendationKey: string }) => c.recommendationKey
      );
      setJoined(done.includes(challengeKey));
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const joinChallenge = async () => {
    setJoined(true);
    await fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recommendationKey: challengeKey }),
    });
  };

  const saveTarget = async () => {
    const v = Number(target);
    if (!Number.isFinite(v) || v <= 0) return;
    const r = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthlyReductionGoalKg: v }),
    });
    if (r.ok) {
      setMonthlyTarget(v);
      setSavedMsg(true);
      refresh();
      setTimeout(() => setSavedMsg(false), 2500);
    }
  };

  if (loading) return <Spinner label={t("common.loading")} />;

  const earned = badges.filter((b) => b.earned).length;
  const justEarned = badges.some(
    (b) => b.earned && b.earnedOn === new Date().toISOString().slice(0, 10)
  );

  return (
    <div className="rise">
      <h1 className="text-[24px] font-extrabold tracking-tight">{t("goals.title")}</h1>
      <p className="mt-1 text-[13px] font-medium text-muted">{t("goals.subtitle")}</p>

      {justEarned && (
        <div className="card pop mt-5 flex items-center gap-3 border-l-4 !border-l-leaf p-4">
          <PartyPopper className="h-5 w-5 text-forest" />
          <p className="text-[13px] font-bold">{t("goals.wellDone")}</p>
        </div>
      )}

      {/* weekly eco-challenge */}
      <div className="card rise mt-5 border-l-4 !border-l-leaf p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-leaf-soft text-forest">
              <Flag className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
                {t("ch.title")} · {t("ch.ends")}
              </p>
              <h2 className="font-display mt-1 text-[17px] font-extrabold tracking-tight">
                {t(`ch.c${challengeIdx + 1}t`)}
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                {t(`ch.c${challengeIdx + 1}d`)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={joinChallenge}
            disabled={joined}
            className={`shrink-0 rounded-xl px-5 py-2.5 text-[12.5px] font-bold transition-all active:scale-95 ${
              joined ? "bg-leaf-soft text-forest" : "bg-forest text-white hover:bg-forest-dark"
            }`}
          >
            {joined ? (
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" /> {t("ch.joined")}
              </span>
            ) : (
              t("ch.join")
            )}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {/* target */}
        <div className="card p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-leaf-soft text-forest">
              <Target className="h-4.5 w-4.5" />
            </span>
            <h2 className="text-[15px] font-bold">{t("goals.monthlyTarget")}</h2>
          </div>
          <div className="mt-4 flex gap-2.5">
            <input
              type="number"
              min={1}
              className="inp"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
            <button type="button" onClick={saveTarget} className="btn-primary shrink-0">
              {savedMsg ? <CheckCircle2 className="h-4.5 w-4.5" /> : t("goals.setTarget")}
            </button>
          </div>
          <div className="mt-6">
            <div className="mb-2 flex justify-between text-[12.5px] font-bold">
              <span>{t("goals.progress")}</span>
              <span className="text-muted">
                {monthTotal.toFixed(1)} / {monthlyTarget} kg
              </span>
            </div>
            <ProgressBar value={monthTotal} max={monthlyTarget} height={12} />
          </div>
        </div>

        {/* streak */}
        <div className="card flex flex-col justify-center bg-gradient-to-br from-forest to-forest-dark p-6 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Flame className="h-6 w-6 text-amber-300" />
            </span>
            <div>
              <p className="text-[12px] font-bold uppercase tracking-widest text-white/60">
                {t("goals.streak")}
              </p>
              <p className="text-[32px] font-extrabold leading-none">
                {t("goals.streakDays", { days: streak })}
              </p>
            </div>
          </div>
          <p className="mt-4 text-[12.5px] font-medium leading-relaxed text-white/75">
            {t("goals.keepGoing")}
          </p>
        </div>
      </div>

      {/* badges */}
      <div className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold">{t("dash.achievements")}</h2>
          <p className="text-[12px] font-bold text-forest">
            {t("goals.badgesEarned", { earned, total: badges.length })}
          </p>
        </div>
        <div className="mt-1.5 mb-4">
          <ProgressBar value={earned} max={badges.length} height={8} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b, i) => (
            <div
              key={b.key}
              className={`card rise p-5 ${b.earned ? "border-leaf/50 bg-leaf-soft/40" : "opacity-80"}`}
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="flex items-start justify-between">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                    b.earned ? "bg-forest text-white" : "bg-mist text-muted/50"
                  }`}
                >
                  {b.earned ? <Award className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                </span>
                {b.earned && <CheckCircle2 className="h-5 w-5 text-forest" />}
              </div>
              <h3 className="mt-3 text-[14px] font-extrabold">{t(`goals.badge.${b.key}.name`)}</h3>
              <p className="mt-0.5 text-[12px] font-medium leading-snug text-muted">
                {t(`goals.badge.${b.key}.desc`)}
              </p>
              <p className={`mt-2.5 text-[11px] font-bold ${b.earned ? "text-forest" : "text-muted/60"}`}>
                {b.earned && b.earnedOn
                  ? t("goals.congrats", { date: fmtDate(b.earnedOn, lang) })
                  : t("goals.locked")}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
