"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Calculator,
  Globe,
  History,
  Info,
  LayoutDashboard,
  Users,
  Lightbulb,
  LogOut,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Target,
  UserRound,
  X,
} from "lucide-react";
import { Logo, Spinner } from "@/components/ui";
import ThemeToggle from "@/components/theme-toggle";
import QuickActionMenu from "@/components/quick-action-menu";
import { useI18n } from "@/i18n";
import { UserProvider, useUser } from "@/lib/use-user";

const NAV = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/activities/new", key: "addActivity", icon: PlusCircle },
  { href: "/calculator", key: "calculator", icon: Calculator },
  { href: "/activities", key: "history", icon: History },
  { href: "/analytics", key: "analytics", icon: BarChart3 },
  { href: "/recommendations", key: "recommendations", icon: Lightbulb },
  { href: "/goals", key: "goals", icon: Target },
  { href: "/community", key: "community", icon: Users },
  { href: "/profile", key: "profile", icon: UserRound },
  { href: "/about", key: "about", icon: Info },
];

const MOBILE_NAV = NAV.filter((n) =>
  ["dashboard", "addActivity", "history", "analytics"].includes(n.key)
);
const MORE_NAV = NAV.filter((n) => !MOBILE_NAV.some((mobile) => mobile.key === n.key));

function LangSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-bold text-forest transition-colors hover:border-leaf"
      aria-label="Switch language"
    >
      <Globe className="h-3.5 w-3.5" />
      {lang === "en" ? "हिंदी" : "EN"}
    </button>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <UserProvider>
      <AppShellContent>{children}</AppShellContent>
    </UserProvider>
  );
}

function AppShellContent({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const { user, loading } = useUser();
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const mobileMoreButtonRef = useRef<HTMLButtonElement>(null);
  const firstMoreLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!loading && !user) {
      // one retry before bouncing — avoids false logouts on a network blip
      const tmr = setTimeout(async () => {
        try {
          const r = await fetch("/api/auth/me");
          const d = await r.json();
          if (!d?.user) router.replace("/login");
          else window.location.reload();
        } catch {
          router.replace("/login");
        }
      }, 600);
      return () => clearTimeout(tmr);
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMoreOpen(false);
        mobileMoreButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMoreOpen]);

  useEffect(() => {
    if (mobileMoreOpen) firstMoreLinkRef.current?.focus();
  }, [mobileMoreOpen]);

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  if (loading) return <Spinner label={t("common.loading")} />;
  if (!user) return <Spinner label={t("common.loading")} />;

  const isActive = (href: string) =>
    href === "/activities/new"
      ? pathname === href
      : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-forest focus:px-4 focus:py-2.5 focus:text-[13px] focus:font-bold focus:text-white"
      >
        {t("a11y.skip")}
      </a>
      {/* ---------------------- desktop sidebar ---------------------- */}
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-300 md:flex ${
          collapsed ? "w-[76px]" : "w-[248px]"
        }`}
      >
        <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
          <Logo />
          {!collapsed && (
            <div className="leading-tight">
              <p className="text-[16px] font-extrabold tracking-tight text-forest">
                EcoTrack
              </p>
              <p className="text-[10px] font-medium text-muted">
                {t("app.tagline")}
              </p>
            </div>
          )}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                title={t(`nav.${key}`)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors ${
                  active
                    ? "bg-forest text-white"
                    : "text-muted hover:bg-leaf-soft hover:text-forest-dark"
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
                {!collapsed && (key === "community" ? t("nav2.community") : t(`nav.${key}`))}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={logout}
            title={t("nav.logout")}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-muted transition-colors hover:bg-red-50 hover:text-danger"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
            {!collapsed && t("nav.logout")}
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
            aria-expanded={!collapsed}
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[12px] font-semibold text-muted/70 transition-colors hover:bg-mist"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            ) : (
              <>
                <PanelLeftClose className="h-[18px] w-[18px]" />
                <span>{t("nav.collapse")}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* --------------------------- main --------------------------- */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-mist/85 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <Logo size={28} />
            <span className="text-[15px] font-extrabold text-forest">EcoTrack</span>
          </div>
          <div className="hidden md:block" />
          <div className="flex items-center gap-2.5">
            {user.isDemo === true && (
              <span
                title={t("demoSeed.banner")}
                className="hidden min-[380px]:inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-700"
              >
                <span className="md:hidden">DEMO</span>
                <span className="hidden md:inline">{t("demoSeed.banner")}</span>
              </span>
            )}
            <ThemeToggle />
            <LangSwitch />
            <Link
              href="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-[13px] font-bold text-white"
              title={user.fullName}
            >
              {user.fullName.trim().charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <QuickActionMenu />

        {/* ------------------- mobile bottom nav ------------------- */}
        <div
          id="mobile-more-menu"
          hidden={!mobileMoreOpen}
          aria-labelledby="mobile-more-title"
          className="fixed bottom-[84px] left-1/2 z-[60] max-h-[min(70dvh,28rem)] w-[min(28rem,calc(100vw-1.5rem))] -translate-x-1/2 overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-2xl md:hidden"
        >
          <div className="flex items-center justify-between px-1">
            <h2 id="mobile-more-title" className="text-[13px] font-extrabold text-inkxl">
              {t("nav.more")}
            </h2>
            <button
              type="button"
              aria-label={t("nav.closeMenu")}
              onClick={() => {
                setMobileMoreOpen(false);
                mobileMoreButtonRef.current?.focus();
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-mist"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {MORE_NAV.map(({ href, key, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                ref={href === MORE_NAV[0]?.href ? firstMoreLinkRef : undefined}
                onClick={() => setMobileMoreOpen(false)}
                className={`flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold ${
                  isActive(href)
                    ? "bg-leaf-soft text-forest"
                    : "bg-mist text-inkxl hover:bg-leaf-soft"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {key === "community" ? t("nav2.community") : t(`nav.${key}`)}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold text-danger hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            {t("nav.logout")}
          </button>
        </div>
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:hidden">
          <div className="grid grid-cols-5 px-2 py-1.5">
            {MOBILE_NAV.map(({ href, key, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMoreOpen(false)}
                  className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 ${
                    active ? "text-forest" : "text-muted/60"
                  }`}
                >
                  <span
                    className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                      active ? "bg-leaf-soft" : ""
                    }`}
                  >
                    <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.3 : 1.9} />
                  </span>
                  <span className="text-[9.5px] font-bold">{t(`nav.${key}`)}</span>
                </Link>
              );
            })}
            <button
              type="button"
              ref={mobileMoreButtonRef}
              onClick={() => setMobileMoreOpen((open) => !open)}
              aria-expanded={mobileMoreOpen}
              aria-controls="mobile-more-menu"
              aria-label={t("nav.more")}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-1.5 ${
                mobileMoreOpen || MORE_NAV.some((item) => isActive(item.href))
                  ? "text-forest"
                  : "text-muted/60"
              }`}
            >
              <span
                className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                  mobileMoreOpen || MORE_NAV.some((item) => isActive(item.href))
                    ? "bg-leaf-soft"
                    : ""
                }`}
              >
                <MoreHorizontal className="h-[19px] w-[19px]" strokeWidth={2} />
              </span>
              <span className="text-[9.5px] font-bold">{t("nav.more")}</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
