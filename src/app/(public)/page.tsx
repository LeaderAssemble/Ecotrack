"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Globe,
  History,
  Languages,
  Leaf,
  Lightbulb,
  Moon,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TreePine,
  Trophy,
  Users,
} from "lucide-react";
import { Logo, Spinner } from "@/components/ui";
import ThemeToggle from "@/components/theme-toggle";
import { useI18n } from "@/i18n";

const BI = (lang: string, en: string, hi: string) => (lang === "hi" ? hi : en);

export default function WelcomePage() {
  const { t, lang, setLang } = useI18n();
  const router = useRouter();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState(false);
  const [checking, setChecking] = useState(true);
  const [community, setCommunity] = useState<{ totalKg: number; activities: number } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          router.replace("/dashboard");
          return;
        }
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router]);

  // community teaser is public-safe aggregates; fail silently
  useEffect(() => {
    fetch("/api/community")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setCommunity(d))
      .catch(() => {});
  }, []);

  const tryDemo = () => {
    setDemoLoading(true);
    setDemoError(false);
    // Full server navigation is intentional: the endpoint creates the demo
    // session, sets the cookie, then redirects to /dashboard. This avoids
    // fetch/cookie races in embedded previews and strict mobile browsers.
    window.location.assign("/api/auth/demo");
  };

  if (checking) return <Spinner label={t("common.loading")} />;

  const FEATURES = [
    { icon: ClipboardList, en: "Activity-based tracking", hi: "गतिविधि-आधारित ट्रैकिंग", d: BI(lang, "Log transport, electricity, food & shopping — each with its method and factor source.", "परिवहन, बिजली, भोजन व खरीदारी दर्ज करें — हर एक की पद्धति व स्रोत सहित।") },
    { icon: BarChart3, en: "Analytics that explain", hi: "समझदार विश्लेषण", d: BI(lang, "Daily, weekly, monthly and yearly views with period comparisons.", "दैनिक, साप्ताहिक, मासिक व वार्षिक दृश्य — तुलना के साथ।") },
    { icon: Lightbulb, en: "Personalised action plan", hi: "व्यक्तिगत कार्ययोजना", d: BI(lang, "Recommendations ranked by your biggest emission categories.", "आपकी सबसे बड़ी उत्सर्जन श्रेणियों के अनुसार सुझाव।") },
    { icon: Trophy, en: "Goals, streaks & badges", hi: "लक्ष्य, शृंखला व बैज", d: BI(lang, "A monthly carbon budget with real-action achievements.", "मासिक कार्बन बजट और असली कार्यों वाली उपलब्धियाँ।") },
    { icon: Languages, en: "English + हिंदी", hi: "English + हिंदी", d: BI(lang, "Full bilingual interface — switch instantly, preference saved.", "पूरा द्विभाषी इंटरफ़ेस — तुरंत बदलें, पसंद सहेजी जाती है।") },
    { icon: Smartphone, en: "Installable app", hi: "इंस्टॉल योग्य ऐप", d: BI(lang, "PWA — add to home screen on any phone, works like a native app.", "PWA — किसी भी फोन की होम स्क्रीन पर जोड़ें, native जैसा।") },
  ];

  const STEPS = [
    { n: "01", en: "Log your day", hi: "अपना दिन दर्ज करें", d: BI(lang, "Trips, units of electricity, meals, purchases — 30 seconds each.", "ट्रिप, बिजली यूनिट, भोजन, खरीद — हर एक में 30 सेकंड।") },
    { n: "02", en: "See the maths", hi: "गणित देखें", d: BI(lang, "Every activity shows CO₂e = quantity × factor, method and source.", "हर गतिविधि दिखाती है CO₂e = मात्रा × फ़ैक्टर, पद्धति व स्रोत।") },
    { n: "03", en: "Shrink it", hi: "इसे घटाएँ", d: BI(lang, "Follow ranked tips, join weekly challenges, watch your trend fall.", "रैंक किए सुझाव अपनाएँ, साप्ताहिक चैलेंज में जुड़ें, गिरता रुझान देखें।") },
  ];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 py-6 md:px-8">
      {/* top bar */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[17px] font-extrabold tracking-tight text-forest">
            EcoTrack
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "hi" : "en")}
            className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-[12px] font-bold text-forest"
          >
            <Globe className="h-4 w-4" />
            {lang === "en" ? "हिंदी" : "English"}
          </button>
        </div>
      </header>

      {/* hero */}
      <section className="grid flex-1 items-center gap-10 py-14 md:grid-cols-[1.1fr_0.9fr]">
        <div className="rise">
          <span className="inline-flex items-center gap-2 rounded-full bg-leaf-soft px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-forest-dark">
            <Leaf className="h-3.5 w-3.5" />
            {t("app.tagline")}
          </span>
          <h1 className="mt-5 text-balance text-[40px] font-extrabold leading-[1.03] tracking-tight text-inkxl md:text-[56px]">
            {t("auth.welcomeTitle")}
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
            {t("auth.welcomeSub")}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/signup" className="btn-primary px-7 py-3.5 text-[15px]">
              {t("auth.getStarted")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/login" className="btn-ghost px-6 py-3.5 text-[15px]">
              {t("auth.login")}
            </Link>
            <button
              type="button"
              onClick={tryDemo}
              disabled={demoLoading}
              className="btn-soft px-6 py-3.5 text-[15px]"
            >
              <Play className="h-4 w-4" />
              {demoLoading ? t("common.loading") : t("auth.tryDemo")}
            </button>
          </div>
          <p className="mt-3 text-[12px] font-medium text-muted">{t("auth.demoNote")}</p>
          {demoError && (
            <p className="mt-2 inline-block rounded-xl bg-red-50 px-4 py-2.5 text-[12px] font-semibold text-danger">
              {t("common.error")}
            </p>
          )}

          {/* community counters */}
          {community && community.activities > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-6 rounded-2xl border border-line bg-surface px-5 py-4">
              <span className="flex items-center gap-2 text-[12px] font-bold text-muted">
                <Users className="h-4 w-4 text-forest" />
                {BI(lang, "Community so far", "अभी तक समुदाय")}
              </span>
              <span className="text-[13px] font-extrabold text-inkxl">
                {community.activities.toLocaleString()}{" "}
                <span className="font-semibold text-muted">{t("comm.activities")}</span>
              </span>
              <span className="text-[13px] font-extrabold text-inkxl">
                {community.totalKg.toFixed(0)} kg{" "}
                <span className="font-semibold text-muted">CO₂e</span>
              </span>
              <span className="flex items-center gap-1.5 text-[13px] font-extrabold text-forest">
                <TreePine className="h-4 w-4" />
                {Math.round(community.totalKg / 21).toLocaleString()}{" "}
                <span className="font-semibold text-muted">{BI(lang, "tree-years", "वृक्ष-वर्ष")}</span>
              </span>
            </div>
          )}
        </div>

        {/* preview mock */}
        <div className="rise hidden md:block" style={{ animationDelay: "0.15s" }}>
          <div className="card overflow-hidden !rounded-3xl">
            <div className="bg-forest px-6 py-5 text-white">
              <p className="text-[12px] font-medium text-white/70">
                {BI(lang, "Today's emissions", "आज के उत्सर्जन")}
              </p>
              <p className="mt-1 text-[34px] font-extrabold tracking-tight">
                7.4 <span className="text-[15px] font-semibold">kg CO₂e</span>
              </p>
              <p className="mt-1 text-[11.5px] font-semibold text-leaf">
                ▼ 18% {BI(lang, "vs last week", "पिछले सप्ताह से")}
              </p>
            </div>
            <div className="space-y-3 p-6">
              {[
                [BI(lang, "Transport", "परिवहन"), "#2563EB", 62],
                [BI(lang, "Electricity", "बिजली"), "#F59E0B", 44],
                [BI(lang, "Food", "भोजन"), "#22C55E", 78],
                [BI(lang, "Shopping", "खरीदारी"), "#A855F7", 22],
              ].map(([label, color, w], i) => (
                <div key={i}>
                  <div className="mb-1 flex justify-between text-[11.5px] font-semibold">
                    <span>{label}</span>
                    <span className="text-muted">{w}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-mist">
                    <div className="h-full rounded-full" style={{ width: `${w}%`, background: color as string }} />
                  </div>
                </div>
              ))}
              <div className="mt-4 flex items-center justify-between rounded-xl bg-mist px-4 py-3">
                <span className="text-[11.5px] font-bold text-muted">
                  {BI(lang, "Monthly budget", "मासिक बजट")}
                </span>
                <span className="text-[13px] font-extrabold text-forest">64 / 120 kg</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* how it works */}
      <section className="border-t border-line py-14">
        <h2 className="rise text-[26px] font-extrabold tracking-tight">
          {BI(lang, "How EcoTrack works", "EcoTrack कैसे काम करता है")}
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.n} className="card rise p-6" style={{ animationDelay: `${i * 0.08}s` }}>
              <p className="text-[28px] font-extrabold text-leaf">{s.n}</p>
              <h3 className="mt-2 text-[17px] font-extrabold">{BI(lang, s.en, s.hi)}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* feature grid */}
      <section className="border-t border-line py-14">
        <h2 className="rise flex items-center gap-2 text-[26px] font-extrabold tracking-tight">
          <Sparkles className="h-5 w-5 text-forest" />
          {BI(lang, "Built for real change", "असली बदलाव के लिए बनाया गया")}
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <div key={i} className="card rise p-6 transition-all hover:-translate-y-1 hover:border-leaf hover:shadow-md" style={{ animationDelay: `${i * 0.05}s` }}>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-leaf-soft text-forest">
                <f.icon className="h-5 w-5" strokeWidth={2} />
              </span>
              <h3 className="mt-3.5 text-[15.5px] font-extrabold">{f.en}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA band */}
      <section className="rise py-8">
        <div className="card relative overflow-hidden bg-gradient-to-br from-forest to-forest-dark p-8 text-white md:p-10">
          <Moon className="absolute -right-4 -top-4 h-28 w-28 text-white/[0.06]" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-md">
              <h2 className="text-[24px] font-extrabold leading-tight tracking-tight">
                {BI(lang, "Every kilogram you track is a kilogram you can cut.", "हर किलोग्राम जो आप ट्रैक करते हैं, वही आप काट सकते हैं।")}
              </h2>
              <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-white/75">
                <ShieldCheck className="h-4 w-4" />
                {BI(lang, "Private by design · Free forever · Open methodology", "गोपनीयता पहले · हमेशा मुफ़्त · खुली पद्धति")}
              </p>
            </div>
            <Link href="/signup" className="btn-soft !bg-white !text-forest-dark px-7 py-3.5 text-[15px]">
              {t("auth.getStarted")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-[11.5px] font-medium text-muted">
        <span className="flex items-center gap-2">
          <Leaf className="h-3.5 w-3.5 text-forest" />
          EcoTrack · {BI(lang, "Estimation prototype — not a certified audit", "अनुमान प्रोटोटाइप — प्रमाणित ऑडिट नहीं")}
        </span>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <History className="h-3.5 w-3.5" />
            {BI(lang, "Full history + CSV export", "पूरा इतिहास + CSV निर्यात")}
          </span>
          <span className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" />
            {BI(lang, "Weekly challenges", "साप्ताहिक चैलेंज")}
          </span>
        </div>
      </footer>
    </div>
  );
}
