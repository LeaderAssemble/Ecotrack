"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calculator,
  Lightbulb,
  Plus,
  PlusCircle,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n";

const spring = { type: "spring", stiffness: 420, damping: 30 } as const;

/** Floating speed-dial for the three most common actions. */
export default function QuickActionMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  const actions = [
    {
      href: "/activities/new",
      label: t("nav.addActivity"),
      icon: PlusCircle,
    },
    {
      href: "/calculator",
      label: t("nav.calculator"),
      icon: Calculator,
    },
    {
      href: "/recommendations",
      label: t("nav.recommendations"),
      icon: Lightbulb,
    },
  ];

  return (
    <div className="fixed bottom-[88px] right-4 z-40 flex flex-col items-end gap-2 md:bottom-7 md:right-7">
      <AnimatePresence>
        {open && (
          <motion.div
            initial="closed"
            animate="open"
            exit="closed"
            variants={{
              open: { transition: { staggerChildren: 0.055, staggerDirection: -1 } },
              closed: { transition: { staggerChildren: 0.035, staggerDirection: 1 } },
            }}
            className="flex flex-col items-end gap-2"
          >
            {actions.map((a) => (
              <motion.div
                key={a.href}
                variants={{
                  open: { opacity: 1, y: 0, scale: 1 },
                  closed: { opacity: 0, y: 14, scale: 0.88 },
                }}
                transition={spring}
              >
                <Link
                  href={a.href}
                  onClick={() => setOpen(false)}
                  className="group flex items-center gap-2.5"
                >
                  <span className="rounded-lg border border-line bg-surface/95 px-3 py-2 text-[11.5px] font-bold text-inkxl shadow-lg backdrop-blur">
                    {a.label}
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-forest shadow-lg ring-1 ring-line transition-transform group-hover:scale-110">
                    <a.icon className="h-[18px] w-[18px]" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileTap={{ scale: 0.9 }}
        whileHover={{ scale: 1.05 }}
        animate={{ rotate: open ? 90 : 0 }}
        transition={spring}
        className="relative flex h-13 w-13 items-center justify-center rounded-full bg-forest text-white shadow-[0_10px_35px_rgba(22,101,52,0.35)] ring-4 ring-mist"
        aria-label={open ? "Close quick actions" : "Open quick actions"}
        aria-expanded={open}
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-leaf/20 [animation-duration:2.4s]" />
        {open ? <X className="relative h-5 w-5" /> : <Plus className="relative h-5 w-5" />}
      </motion.button>
    </div>
  );
}
