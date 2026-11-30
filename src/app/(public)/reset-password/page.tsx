"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, KeyRound } from "lucide-react";
import { Logo, Spinner } from "@/components/ui";
import { useI18n } from "@/i18n";

function ResetPasswordForm() {
  const { t } = useI18n();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const hasValidToken = /^[a-f0-9]{64}$/.test(token);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (!hasValidToken) return setError(t("auth.resetInvalid"));
    if (password.length < 8) return setError(t("auth.resetPasswordLength"));
    if (password !== confirm) return setError(t("auth.errConfirm"));

    setBusy(true);
    try {
      const response = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(
          data.error === "invalid_reset"
            ? t("auth.resetInvalid")
            : t("common.error")
        );
        return;
      }
      setDone(true);
    } catch {
      setError(t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link
        href="/login"
        className="mb-8 flex items-center gap-2 text-[13px] font-semibold text-muted hover:text-forest"
      >
        <ArrowLeft className="h-4 w-4" /> {t("auth.backToLogin")}
      </Link>
      <div className="card rise p-7">
        <div className="flex items-center gap-2.5">
          <Logo />
          <h1 className="text-[20px] font-extrabold tracking-tight">
            {t("auth.forgotTitle")}
          </h1>
        </div>

        {done ? (
          <div className="mt-6 rounded-2xl bg-leaf-soft p-5 text-center">
            <KeyRound className="mx-auto h-8 w-8 text-forest" />
            <p className="mt-3 text-[13px] font-semibold leading-relaxed text-forest-dark">
              {t("auth.resetSuccess")}
            </p>
            <Link href="/login" className="btn-primary mt-5 w-full py-3">
              {t("auth.login")}
            </Link>
          </div>
        ) : !hasValidToken ? (
          <div
            role="alert"
            className="mt-6 rounded-2xl bg-red-50 p-5 text-center text-[13px] font-semibold leading-relaxed text-danger"
          >
            <p>{t("auth.resetInvalid")}</p>
            <Link href="/forgot-password" className="btn-primary mt-5 w-full py-3">
              {t("auth.requestResetLink")}
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-bold"
                htmlFor="new-password"
              >
                {t("auth.newPassword")}
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  aria-invalid={password.length > 0 && password.length < 8}
                  aria-describedby="password-length-hint"
                  className="inp pr-12"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={t(showPassword ? "auth.hidePassword" : "auth.showPassword")}
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              <p
                id="password-length-hint"
                aria-live="polite"
                className={`mt-1.5 text-[12px] font-medium ${
                  password.length >= 8 ? "text-forest" : "text-muted"
                }`}
              >
                {password.length >= 8
                  ? t("auth.passwordLengthMet")
                  : t("auth.resetPasswordLength")}
              </p>
            </div>
            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-bold"
                htmlFor="confirm-new-password"
              >
                {t("auth.confirmNewPassword")}
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  aria-invalid={confirm.length > 0 && password !== confirm}
                  aria-describedby={confirm ? "password-match-hint" : undefined}
                  className="inp pr-12"
                  value={confirm}
                  onChange={(event) => {
                    setConfirm(event.target.value);
                    setError("");
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((visible) => !visible)}
                  aria-label={t(showConfirm ? "auth.hidePassword" : "auth.showPassword")}
                  className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {confirm && (
                <p
                  id="password-match-hint"
                  aria-live="polite"
                  className={`mt-1.5 text-[12px] font-medium ${
                    password === confirm ? "text-forest" : "text-danger"
                  }`}
                >
                  {t(password === confirm ? "auth.passwordsMatch" : "auth.errConfirm")}
                </p>
              )}
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-danger"
              >
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              aria-busy={busy}
              className="btn-primary w-full py-3.5"
            >
              {busy ? t("common.loading") : t("auth.completeReset")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Spinner label="Loading…" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
