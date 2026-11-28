"use client";

import { useCallback, useEffect, useState } from "react";

export interface PubUser {
  id: number;
  fullName: string;
  email: string;
  preferredLanguage: string;
  monthlyReductionGoalKg: number;
  units: string;
  isDemo: boolean;
  createdAt: string;
}

export function useUser() {
  const [user, setUser] = useState<PubUser | null>(null);
  const [loading, setLoading] = useState(true);

  const readUser = useCallback(async () => {
    const r = await fetch("/api/auth/me");
    if (r.status === 401) return null;
    if (!r.ok) throw new Error(`Failed to load user: HTTP ${r.status}`);
    const d = await r.json();
    return d.user ?? null;
  }, []);

  const refresh = useCallback(async () => {
    try {
      setUser(await readUser());
    } catch (error) {
      console.error("Failed to refresh the current user", error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [readUser]);

  useEffect(() => {
    let active = true;
    readUser()
      .then((nextUser) => {
        if (active) {
          setUser(nextUser);
          setLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Failed to load the current user", error);
          setUser(null);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [readUser]);

  return { user, loading, refresh, setUser };
}

export interface StatsPayload {
  period: string;
  total: number;
  prevTotal: number;
  avgDaily: number;
  avgDaily30: number;
  todayTotal: number;
  monthTotal: number;
  byCategory: Record<string, number>;
  series: { date: string; kg: number }[];
  weeks: { label: string; kg: number }[];
  highest: {
    date: string;
    category: string;
    activityType: string;
    quantity: number;
    unit: string;
    emissionsKg: number;
  } | null;
  lowestCategory: string | null;
  streak: number;
  count: number;
  allCount: number;
  monthlyTarget: number;
}

export function useStats(period: string) {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const fetchStats = useCallback(async () => {
    const r = await fetch(`/api/stats?period=${period}`);
    if (!r.ok) throw new Error(`Failed to load stats: HTTP ${r.status}`);
    return (await r.json()) as StatsPayload;
  }, [period]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStats(await fetchStats());
    } catch (error) {
      console.error("Failed to load carbon statistics", error);
    } finally {
      setLoading(false);
    }
  }, [fetchStats]);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetchStats()
        .then((nextStats) => {
          if (active) setStats(nextStats);
        })
        .catch((error: unknown) => {
          if (active) console.error("Failed to load carbon statistics", error);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [fetchStats]);
  return { stats, loading, reload: load };
}

export const fmtDate = (iso: string, lang: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
  });
