"use client";

import { BookOpenText, Calculator, CircleAlert, Cpu } from "lucide-react";
import { Logo } from "@/components/ui";
import { useI18n } from "@/i18n";

export default function AboutPage() {
  const { t } = useI18n();

  return (
    <div className="rise mx-auto max-w-3xl">
      <div className="flex items-center gap-3">
        <Logo size={44} />
        <div>
          <h1 className="text-[24px] font-extrabold tracking-tight">{t("about.title")}</h1>
          <p className="text-[13px] font-medium text-muted">{t("about.subtitle")}</p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <BookOpenText className="h-4.5 w-4.5 text-forest" />
            {t("about.whatTitle")}
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("about.whatBody")}</p>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <Calculator className="h-4.5 w-4.5 text-forest" />
            {t("about.methodsTitle")}
          </h2>
          <ul className="mt-3 space-y-2.5">
            {[
              t("about.methodDistance"),
              t("about.methodFuel"),
              t("about.methodConsumption"),
              t("about.methodEstimates"),
            ].map((m, i) => (
              <li key={i} className="flex items-start gap-2.5 rounded-xl bg-mist px-4 py-3 text-[13px] font-medium leading-relaxed text-inkxl">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf" />
                {m}
              </li>
            ))}
          </ul>
        </section>

        <section className="card border-l-4 !border-l-warm p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <CircleAlert className="h-4.5 w-4.5 text-warm" />
            {t("about.limitsTitle")}
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("about.limitsBody")}</p>
        </section>

        <section className="card p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <Cpu className="h-4.5 w-4.5 text-forest" />
            {t("about.stackTitle")}
          </h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{t("about.stackBody")}</p>
        </section>
      </div>
    </div>
  );
}
