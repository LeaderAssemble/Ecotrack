"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck, UserPlus } from "lucide-react";
import { Logo } from "@/components/ui";
import { useI18n } from "@/i18n";

export default function SignupPage() {
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirm: "",
    language: lang,
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    if (form.fullName.trim().length < 2) return setErr(t("auth.errName"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setErr(t("auth.errEmail"));
    if (form.password.length < 6) return setErr(t("auth.errPassword"));
    if (form.password !== form.confirm) return setErr(t("auth.errConfirm"));
    setBusy(true);
    let r: Response;
    let d: { error?: string };
    try {
      r = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email.trim(),
          password: form.password,
          preferredLanguage: form.language,
        }),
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
    setLang(form.language as "en" | "hi");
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
            <h1 className="text-[20px] font-extrabold tracking-tight">{t("auth.createAccount")}</h1>
            <p className="text-[12px] font-medium text-muted">EcoTrack</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="name">
              {t("auth.fullName")}
            </label>
            <input id="name" className="inp" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} placeholder="Asha Verma" autoComplete="name" />
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="email">
              {t("auth.email")}
            </label>
            <input id="email" type="email" className="inp" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="pw">
                {t("auth.password")}
              </label>
              <input id="pw" type="password" className="inp" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="6+ chars" autoComplete="new-password" />
            </div>
            <div>
              <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="cpw">
                {t("auth.confirmPassword")}
              </label>
              <input id="cpw" type="password" className="inp" value={form.confirm} onChange={(e) => set("confirm", e.target.value)} placeholder="••••••" autoComplete="new-password" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-bold" htmlFor="lang">
              {t("auth.preferredLanguage")}
            </label>
            <select id="lang" className="inp" value={form.language} onChange={(e) => set("language", e.target.value)}>
              <option value="en">English</option>
              <option value="hi">हिंदी (Hindi)</option>
            </select>
          </div>

          {err && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-[12.5px] font-semibold text-danger">
              {err}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full py-3.5">
            <UserPlus className="h-4 w-4" />
            {busy ? t("common.loading") : t("auth.signup")}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] font-medium text-muted">
            <ShieldCheck className="h-3.5 w-3.5 text-forest" />
            {t("auth.passwordsHashed")}
          </p>
        </form>

        <p className="mt-4 text-center text-[12.5px] font-semibold text-muted">
          {t("auth.haveAccount")}{" "}
          <Link href="/login" className="text-forest hover:underline">
            {t("auth.login")}
          </Link>
        </p>
      </div>
    </div>
  );
}
