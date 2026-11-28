"use client";

import { useI18n } from "@/i18n";
import ActivityForm from "@/components/activity-form";

export default function CalculatorPage() {
  const { t } = useI18n();
  return (
    <div className="rise">
      <h1 className="text-[24px] font-extrabold tracking-tight">{t("nav.calculator")}</h1>
      <p className="mb-6 mt-1 text-[13px] font-medium text-muted">
        {lang_note(t)}
      </p>
      <ActivityForm sandbox />
    </div>
  );
}

function lang_note(t: (k: string, v?: Record<string, string | number>) => string) {
  return t("common.estimated") === "Estimated"
    ? "Quick sandbox — try any activity, see instant emissions, optionally save it. All factors and sources shown."
    : "त्वरित sandbox — कोई भी गतिविधि आज़माएँ, तुरंत उत्सर्जन देखें, चाहें तो सहेजें। सभी फ़ैक्टर व स्रोत दिखते हैं।";
}
