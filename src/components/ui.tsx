"use client";

import type { ReactNode } from "react";
import { PlusCircle } from "lucide-react";

export function Logo({ size = 34 }: { size?: number }) {
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 40 40" width={size} height={size} aria-label="EcoTrack logo">
        <circle cx="20" cy="20" r="18" fill="none" stroke="#166534" strokeWidth="3" strokeDasharray="84 30" strokeLinecap="round" transform="rotate(-45 20 20)" />
        <path d="M20 8c6 3.6 9 8 9 12.6 0 4.8-3.6 7.8-9 11.4-5.4-3.6-9-6.6-9-11.4C11 16 14 11.6 20 8z" fill="#22C55E" />
        <path d="M20 30V16" stroke="#166534" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  accent = false,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon?: ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`card p-5 rise ${
        accent ? "!bg-forest !border-forest text-white" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[12px] font-semibold ${accent ? "text-white/75" : "text-muted"}`}>
          {label}
        </p>
        {icon && (
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              accent ? "bg-white/15 text-white" : "bg-leaf-soft text-forest"
            }`}
          >
            {icon}
          </span>
        )}
      </div>
      <p className={`mt-1.5 text-[26px] font-bold leading-tight tracking-tight ${accent ? "text-white" : "text-inkxl"}`}>
        {value}
      </p>
      {sub && (
        <p className={`mt-1 text-[12px] font-medium ${accent ? "text-white/75" : "text-muted"}`}>
          {sub}
        </p>
      )}
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  color = "#22C55E",
  height = 10,
}: {
  value: number;
  max: number;
  color?: string;
  height?: number;
}) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  const over = max > 0 && value > max;
  return (
    <div className="w-full rounded-full bg-line" style={{ height }}>
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{
          width: `${pct}%`,
          background: over ? "#DC2626" : color,
        }}
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}

export function EmptyState({
  title,
  body,
  ctaLabel,
  onCta,
}: {
  title: string;
  body: string;
  ctaLabel?: string;
  onCta?: () => void;
}) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-leaf-soft text-forest">
        <PlusCircle className="h-7 w-7" strokeWidth={1.7} />
      </span>
      <h3 className="mt-4 text-[16px] font-bold">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">{body}</p>
      {ctaLabel && onCta && (
        <button type="button" onClick={onCta} className="btn-primary mt-5">
          {ctaLabel}
        </button>
      )}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex min-h-[40dvh] flex-col items-center justify-center gap-3 text-muted">
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-line border-t-forest" />
      {label && <p className="text-[13px] font-medium">{label}</p>}
    </div>
  );
}

export function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all active:scale-95 ${
        active
          ? "bg-forest text-white"
          : "border border-line bg-surface text-muted hover:border-leaf"
      }`}
    >
      {children}
    </button>
  );
}
