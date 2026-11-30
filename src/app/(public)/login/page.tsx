"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogIn } from "lucide-react";
import { Logo } from "@/components/ui";
import { useI18n } from "@/i18n";

export default function LoginPage() {
  const { t, setLang } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return setErr(t("auth.errEmail"));
    if (password.length < 6) return setErr(t("auth.errPassword"));
    setBusy(true);
    let r: Response;
    let d: { error?: string; user?: { preferredLanguage?: string } };
    try {
      r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      d = await r.json();
    } catch {
      setErr(t("common.error"));
      setBusy(false);
      return;
    }
    if (!r.ok) {
      setErr(t(`auth.${d.error ?? "errCreds"}`));
      setBusy(false);
      return;
    }
    if (d.user?.preferredLanguage) setLang(d.user.preferredLanguage as "en" | "hi");
    router.refresh();
    router.replace("/dashboard");
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2 text-[13px] font-semibold text-muted hover:text-forest">
        <ArrowLeft className="h-4 w-4" /> {t("common.back")}
      </Link>
      <div className="card rise p-7">
        <div className="flex items-center gap-2.5">
          <Logo />
          <div>
            <h1 className="text-[20px] font-extrabold tracking-tight">{t("auth.welcomeBack")}</h1>
            <p className="text-[12px] font-medium text-muted">EcoTrack</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="email">
              {t("auth.email")}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="inp"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="pw">
              {t("auth.password")}
            </label>
            <input
              id="pw"
              type="password"
              autoComplete="current-password"
              className="inp"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {err && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-danger">
              {err}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
            <LogIn className="h-4 w-4" />
            {busy ? t("common.loading") : t("auth.login")}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-[12.5px] font-semibold">
          <Link href="/forgot-password" className="text-forest hover:underline">
            {t("auth.forgotTitle")}
          </Link>
          <Link href="/signup" className="text-muted hover:text-forest">
            {t("auth.noAccount")} {t("auth.signup")}
          </Link>
        </div>
      </div>
    </div>
  );
}
