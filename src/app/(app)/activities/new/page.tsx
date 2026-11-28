"use client";

import { useI18n } from "@/i18n";
import ActivityForm from "@/components/activity-form";

export default function AddActivityPage() {
  const { t } = useI18n();
  return (
    <div className="rise">
      <h1 className="text-[24px] font-extrabold tracking-tight">{t("act.title")}</h1>
      <p className="mb-6 mt-1 text-[13px] font-medium text-muted">
        CO₂e = {t("act.quantity")} × emission factor
      </p>
      <ActivityForm />
    </div>
  );
}
