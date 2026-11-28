"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, KeyRound } from "lucide-react";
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

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (!token) return setError(t("auth.resetInvalid"));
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
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-bold"
                htmlFor="new-password"
              >
                {t("auth.newPassword")}
              </label>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="inp"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-bold"
                htmlFor="confirm-new-password"
              >
                {t("auth.confirmNewPassword")}
              </label>
              <input
                id="confirm-new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                className="inp"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            </div>
            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-danger">
                {error}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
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
