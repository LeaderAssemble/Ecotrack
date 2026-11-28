"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useI18n } from "@/i18n";
import ActivityForm, { type ExistingActivity } from "@/components/activity-form";
import { Spinner } from "@/components/ui";

export default function EditActivityPage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const [row, setRow] = useState<ExistingActivity | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/activities/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setRow(d?.activity ?? null))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <Spinner label={t("common.loading")} />;
  if (!row) return <p className="text-muted">{t("common.error")}</p>;

  return (
    <div className="rise">
      <h1 className="text-[24px] font-extrabold tracking-tight">{t("act.editTitle")}</h1>
      <p className="mb-6 mt-1 text-[13px] font-medium text-muted">
        {t(`cats.${row.category}`)} · {row.date}
      </p>
      <ActivityForm existing={row} />
    </div>
  );
}
