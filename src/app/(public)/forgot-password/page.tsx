"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck, Send } from "lucide-react";
import { Logo } from "@/components/ui";
import { useI18n } from "@/i18n";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetUrl, setResetUrl] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return setErr(t("auth.errEmail"));
    setBusy(true);
    try {
      const response = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data: { error?: unknown; resetUrl?: unknown } = await response.json();
      if (!response.ok) {
        setErr(
          data.error === "reset_unavailable"
            ? t("auth.resetUnavailable")
            : t("common.error")
        );
        return;
      }
      setResetUrl(typeof data.resetUrl === "string" ? data.resetUrl : "");
      setSent(true);
    } catch {
      setErr(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link href="/login" className="mb-8 flex items-center gap-2 text-[13px] font-semibold text-muted hover:text-forest">
        <ArrowLeft className="h-4 w-4" /> {t("auth.backToLogin")}
      </Link>
      <div className="card rise p-7">
        <div className="flex items-center gap-2.5">
          <Logo />
          <h1 className="text-[20px] font-extrabold tracking-tight">{t("auth.forgotTitle")}</h1>
        </div>

        {sent ? (
          <div className="pop mt-6 rounded-2xl bg-leaf-soft p-5 text-center">
            <MailCheck className="mx-auto h-8 w-8 text-forest" />
            <p className="mt-3 text-[13px] font-semibold leading-relaxed text-forest-dark">
              {t("auth.resetSent")}
            </p>
            {resetUrl && (
              <div className="mt-4 rounded-xl border border-forest/15 bg-white/70 p-3 text-left">
                <p className="text-[11px] font-bold text-muted">{t("auth.resetPreview")}</p>
                <a className="btn-soft mt-2 w-full py-2.5" href={resetUrl}>
                  {t("auth.openResetLink")}
                </a>
              </div>
            )}
            <Link href="/login" className="btn-primary mt-5 w-full py-3">
              {t("auth.backToLogin")}
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <p className="text-[13px] leading-relaxed text-muted">{t("auth.forgotSub")}</p>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="email">
                {t("auth.email")}
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={254}
                aria-invalid={Boolean(err)}
                aria-describedby={err ? "forgot-password-error" : undefined}
                className="inp"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErr("");
                }}
                placeholder="you@example.com"
              />
            </div>
            {err && (
              <p
                id="forgot-password-error"
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-danger"
              >
                {err}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="btn-primary w-full py-3.5"
            >
              <Send className="h-4 w-4" />
              {busy ? t("auth.sendingReset") : t("auth.sendReset")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
