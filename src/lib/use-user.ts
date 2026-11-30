"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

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

interface UserContextValue {
  user: PubUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  setUser: (user: PubUser | null) => void;
}

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PubUser | null>(null);
  const [loading, setLoading] = useState(true);

  const readUser = useCallback(async () => {
    const r = await fetch("/api/auth/me", {
      signal: AbortSignal.timeout(15_000),
    });
    if (r.status === 401) return null;
    if (!r.ok) throw new Error(`Failed to load user: HTTP ${r.status}`);
    const d = await r.json();
    return d.user ?? null;
  }, []);

  const refresh = useCallback(async () => {
    if (!user) setLoading(true);
    try {
      setUser(await readUser());
    } catch (error) {
      console.error("Failed to refresh the current user", error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [readUser, user]);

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

  const value = useMemo(
    () => ({ user, loading, refresh, setUser }),
    [user, loading, refresh]
  );
  return createElement(UserContext.Provider, { value }, children);
}

export function useUser(): UserContextValue {
  const value = useContext(UserContext);
  if (!value) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return value;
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

class StatsRequestError extends Error {
  constructor(readonly status: number) {
    super(`Failed to load stats: HTTP ${status}`);
  }
}

export function useStats(period: string) {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const fetchStats = useCallback(async () => {
    const r = await fetch(`/api/stats?period=${period}`, {
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) throw new StatsRequestError(r.status);
    return (await r.json()) as StatsPayload;
  }, [period]);
  const fetchStatsWithRetry = useCallback(async () => {
    try {
      return await fetchStats();
    } catch (firstError) {
      if (firstError instanceof StatsRequestError && firstError.status < 500) {
        throw firstError;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      try {
        return await fetchStats();
      } catch (secondError) {
        throw secondError ?? firstError;
      }
    }
  }, [fetchStats]);
  const load = useCallback(async () => {
    setLoading(true);
    setUnauthorized(false);
    try {
      setStats(await fetchStatsWithRetry());
    } catch (error) {
      console.error("Failed to load carbon statistics", error);
      setStats(null);
      setUnauthorized(
        error instanceof StatsRequestError && error.status === 401
      );
    } finally {
      setLoading(false);
    }
  }, [fetchStatsWithRetry]);
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setUnauthorized(false);
      fetchStatsWithRetry()
        .then((nextStats) => {
          if (active) setStats(nextStats);
        })
        .catch((error: unknown) => {
          if (active) {
            console.error("Failed to load carbon statistics", error);
            setStats(null);
            setUnauthorized(
              error instanceof StatsRequestError && error.status === 401
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [fetchStatsWithRetry]);
  return { stats, loading, unauthorized, reload: load };
}

export const fmtDate = (iso: string, lang: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
  });
