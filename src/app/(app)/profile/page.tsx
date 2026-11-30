"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Database,
  FlaskConical,
  LogOut,
  ShieldCheck,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Moon, Sun } from "lucide-react";
import { Spinner } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useTheme } from "@/lib/theme";
import { useUser } from "@/lib/use-user";

export default function ProfilePage() {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const { user, loading, refresh } = useUser();
  const router = useRouter();

  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [goalOverride, setGoalOverride] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [delText, setDelText] = useState("");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const name = nameOverride ?? user?.fullName ?? "";
  const goal = goalOverride ?? String(user?.monthlyReductionGoalKg ?? 120);

  if (loading || !user) return <Spinner label={t("common.loading")} />;

  const save = async () => {
    setBusy(true);
    setSaveError(false);
    try {
      const r = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name,
          preferredLanguage: lang,
          monthlyReductionGoalKg: Number(goal),
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!r.ok) throw new Error(`Failed to save profile: HTTP ${r.status}`);
      setSaved(true);
      refresh();
      setTimeout(() => setSaved(false), 2500);
    } catch (error) {
      console.error("Failed to save profile", error);
      setSaveError(true);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  const deleteAll = async () => {
    if (delText !== "DELETE") return;
    await fetch("/api/profile", { method: "DELETE" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="rise mx-auto max-w-3xl">
      <h1 className="text-[24px] font-extrabold tracking-tight">{t("profile.title")}</h1>
      <p className="mt-1 text-[13px] font-medium text-muted">{t("profile.subtitle")}</p>

      {/* account */}
      <div className="card mt-5 p-6">
        <h2 className="flex items-center gap-2 text-[15px] font-bold">
          <ShieldCheck className="h-4.5 w-4.5 text-forest" />
          {t("profile.account")}
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-[12.5px] font-bold">{t("auth.fullName")}</label>
            <input id="profile-name" className="inp" value={name} onChange={(e) => setNameOverride(e.target.value)} />
          </div>
          <div>
            <label htmlFor="profile-email" className="mb-1.5 block text-[12.5px] font-bold">{t("auth.email")}</label>
            <input id="profile-email" className="inp bg-mist text-muted" value={user.email} disabled />
          </div>
          <div>
            <label htmlFor="profile-language" className="mb-1.5 block text-[12.5px] font-bold">{t("profile.language")}</label>
            <select id="profile-language" className="inp" value={lang} onChange={(e) => setLang(e.target.value as "en" | "hi")}>
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </div>
          <div>
            <label htmlFor="profile-goal" className="mb-1.5 block text-[12.5px] font-bold">{t("profile.monthlyGoal")}</label>
            <input id="profile-goal" type="number" min={1} className="inp" value={goal} onChange={(e) => setGoalOverride(e.target.value)} />
          </div>
          <div>
            <span className="mb-1.5 block text-[12.5px] font-bold">{t("profile.appearance")}</span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label={t("profile.appearance")}>
              {(["light", "dark"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTheme(m)}
                  aria-pressed={theme === m}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-[12px] font-bold transition-all active:scale-95 ${
                    theme === m
                      ? "border-forest bg-leaf-soft text-forest"
                      : "border-line bg-surface text-muted hover:border-leaf"
                  }`}
                >
                  {m === "light" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  {t(`profile.${m}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="profile-units" className="mb-1.5 block text-[12.5px] font-bold">{t("profile.units")}</label>
            <input id="profile-units" className="inp bg-mist text-muted" value={t("profile.metric")} disabled />
          </div>
          <div>
            <label htmlFor="profile-member-since" className="mb-1.5 block text-[12.5px] font-bold">{t("profile.memberSince")}</label>
            <input
              id="profile-member-since"
              className="inp bg-mist text-muted"
              value={new Date(user.createdAt).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" })}
              disabled
            />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={save} disabled={busy} className="btn-primary">
            {saved ? <CheckCircle2 className="h-4.5 w-4.5" /> : t("profile.saveProfile")}
            {saved && t("profile.saved")}
          </button>
          <button type="button" onClick={logout} className="btn-ghost">
            <LogOut className="h-4 w-4" />
            {t("nav.logout")}
          </button>
        </div>
        {saveError && (
          <p className="mt-3 text-[12.5px] font-semibold text-danger" role="alert">
            {t("common.error")}
          </p>
        )}
      </div>

      {user.isDemo && (
        <div className="card mt-4 border-l-4 !border-l-warm p-5">
          <h3 className="flex items-center gap-2 text-[13.5px] font-extrabold">
            <FlaskConical className="h-4 w-4 text-warm" />
            {t("profile.demoMode")}
          </h3>
          <p className="mt-1.5 text-[12.5px] font-medium leading-relaxed text-muted">
            {t("profile.demoActive")}
          </p>
        </div>
      )}

      {/* data sources + privacy */}
      <div className="card mt-4 p-6">
        <h2 className="flex items-center gap-2 text-[15px] font-bold">
          <Database className="h-4.5 w-4.5 text-forest" />
          {t("profile.dataSources")}
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{t("profile.dataSourcesBody")}</p>
        <h2 className="mt-5 flex items-center gap-2 text-[15px] font-bold">
          <ShieldCheck className="h-4.5 w-4.5 text-forest" />
          {t("profile.privacy")}
        </h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">{t("profile.privacyBody")}</p>
      </div>

      {/* danger zone */}
      <div className="card mt-4 border-danger/25 p-6">
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-danger">
          <TriangleAlert className="h-4.5 w-4.5" />
          {t("profile.danger")}
        </h2>
        {!confirmDel ? (
          <button type="button" onClick={() => setConfirmDel(true)} className="btn-ghost mt-4 !border-danger/30 !text-danger hover:!border-danger">
            <Trash2 className="h-4 w-4" />
            {t("profile.deleteData")}
          </button>
        ) : (
          <div className="mt-4 rounded-2xl bg-red-50 p-5">
            <p className="text-[13px] font-semibold leading-relaxed text-red-900">
              {t("profile.deleteDataBody")}
            </p>
            <label className="mb-1.5 mt-4 block text-[12px] font-bold text-danger">
              {t("profile.deleteConfirm")}
            </label>
            <div className="flex flex-wrap gap-2.5">
              <input className="inp !border-danger/30" value={delText} onChange={(e) => setDelText(e.target.value)} placeholder="DELETE" />
              <button
                type="button"
                onClick={deleteAll}
                disabled={delText !== "DELETE"}
                className="btn-primary !bg-danger hover:!bg-red-700"
              >
                {t("common.confirm")}
              </button>
              <button type="button" onClick={() => { setConfirmDel(false); setDelText(""); }} className="btn-ghost">
                {t("common.cancel")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
