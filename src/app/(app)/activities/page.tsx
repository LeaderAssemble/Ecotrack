"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bike,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Search,
  ShoppingBag,
  Trash2,
  TriangleAlert,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Chip, EmptyState, Spinner } from "@/components/ui";
import { useI18n } from "@/i18n";
import { fmtDate } from "@/lib/use-user";

const CAT_ICON: Record<string, LucideIcon> = {
  transport: Bike,
  electricity: Zap,
  food: UtensilsCrossed,
  shopping: ShoppingBag,
};

interface Row {
  id: number;
  date: string;
  category: string;
  activityType: string;
  quantity: number;
  unit: string;
  emissionsKg: number;
  notes: string | null;
}

export default function HistoryPage() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);

  const load = useCallback(
    async (p = 1) => {
      setLoading(true);
      const params = new URLSearchParams({ page: String(p), limit: "10" });
      if (q) params.set("q", q);
      if (category !== "all") params.set("category", category);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const r = await fetch(`/api/activities?${params}`);
      if (r.ok) {
        const d = await r.json();
        setRows(d.activities);
        setTotal(d.total);
        setPages(d.pages);
        setPage(d.page);
      }
      setLoading(false);
    },
    [q, category, from, to]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load(page);
    }, page === 1 ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [load, page]);

  const doDelete = async () => {
    if (!confirmDelete) return;
    await fetch(`/api/activities/${confirmDelete.id}`, { method: "DELETE" });
    setConfirmDelete(null);
    load(1);
  };

  return (
    <div className="rise">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight">{t("hist.title")}</h1>
          <p className="mt-1 text-[13px] font-medium text-muted">{t("hist.subtitle")}</p>
        </div>
        <a href="/api/export" className="btn-ghost" download>
          <Download className="h-4 w-4" />
          {t("hist.exportCsv")}
        </a>
      </div>

      {/* filters */}
      <div className="card mt-5 space-y-3.5 p-5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            className="inp !pl-10"
            placeholder={t("common.search")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip active={category === "all"} onClick={() => setCategory("all")}>
            {t("common.all")}
          </Chip>
          {["transport", "electricity", "food", "shopping"].map((c) => (
            <Chip key={c} active={category === c} onClick={() => {
              setCategory(c);
              setPage(1);
            }}>
              {t(`cats.${c}`)}
            </Chip>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
          <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-muted">
            {t("hist.dateFrom")}
            <input type="date" className="inp !w-auto !px-2.5 !py-1.5 text-[12px]" value={from} onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }} />
          </label>
          <label className="flex items-center gap-1.5 text-[11.5px] font-bold text-muted">
            {t("hist.dateTo")}
            <input type="date" className="inp !w-auto !px-2.5 !py-1.5 text-[12px]" value={to} onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }} />
          </label>
        </div>
      </div>

      {/* list */}
      {loading ? (
        <Spinner label={t("common.loading")} />
      ) : rows.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            title={t("hist.empty")}
            body={t("recs.empty")}
            ctaLabel={t("nav.addActivity")}
            onCta={() => (window.location.href = "/activities/new")}
          />
        </div>
      ) : (
        <>
          <div className="card mt-5 overflow-hidden">
            {/* header row (desktop) */}
            <div className="hidden grid-cols-[110px_1fr_120px_110px_90px] gap-3 border-b border-line bg-mist/60 px-5 py-3 text-[10.5px] font-extrabold uppercase tracking-wider text-muted md:grid">
              <span>{t("hist.colDate")}</span>
              <span>{t("hist.colActivity")}</span>
              <span>{t("hist.colQty")}</span>
              <span className="text-right">{t("hist.colEmissions")}</span>
              <span />
            </div>
            <ul className="divide-y divide-line/70">
              {rows.map((r) => {
                const I = CAT_ICON[r.category] ?? Bike;
                return (
                  <li key={r.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 transition-colors hover:bg-mist/50 md:grid-cols-[110px_1fr_120px_110px_90px]">
                    <span className="text-[12px] font-semibold text-muted">
                      {fmtDate(r.date, lang)}
                    </span>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-leaf-soft text-forest">
                        <I className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-bold">
                          {t(`act.types.${r.activityType}`)}
                        </span>
                        {r.notes && (
                          <span className="block truncate text-[11px] font-medium text-muted">
                            {r.notes}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="hidden text-[12px] font-semibold text-muted md:block">
                      {r.quantity} {r.unit}
                    </span>
                    <span className="text-right text-[13px] font-extrabold">
                      {r.emissionsKg.toFixed(2)}
                      <span className="ml-1 text-[10px] font-bold text-muted">kg</span>
                    </span>
                    <span className="flex justify-end gap-1">
                      <Link
                        href={`/activities/${r.id}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-leaf-soft hover:text-forest"
                        aria-label={t("common.edit")}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(r)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-danger"
                        aria-label={t("common.delete")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* pagination */}
          <div className="mt-4 flex items-center justify-between">
            <p className="text-[12px] font-semibold text-muted">
              {t("hist.rows", { n: total })} · {t("hist.page", { page, pages })}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-ghost !px-3 !py-2"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="btn-ghost !px-3 !py-2"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                aria-label="next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* delete confirmation modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inkxl/40 p-5 backdrop-blur-sm">
          <div className="card pop w-full max-w-sm p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-danger">
              <TriangleAlert className="h-6 w-6" />
            </span>
            <h3 className="mt-4 text-[16px] font-extrabold">{t("act.deleteTitle")}</h3>
            <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-muted">
              {t("act.deleteBody")}
            </p>
            <p className="mt-3 rounded-xl bg-mist px-3.5 py-2.5 text-[12.5px] font-bold">
              {t(`act.types.${confirmDelete.activityType}`)} ·{" "}
              {confirmDelete.emissionsKg.toFixed(2)} kg ·{" "}
              {fmtDate(confirmDelete.date, lang)}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(null)}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                className="btn-primary !bg-danger hover:!bg-red-700"
                onClick={doDelete}
              >
                {t("common.delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
