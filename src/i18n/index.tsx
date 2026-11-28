"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { en, type Dict } from "./en";
import { hi } from "./hi";

export type Lang = "en" | "hi";
const dicts: Record<Lang, Dict> = { en, hi };
const KEY = "ecotrack-lang";
const CHANGE_EVENT = `${KEY}-change`;

function subscribeToLanguage(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getLanguageSnapshot(): Lang {
  return window.localStorage.getItem(KEY) === "hi" ? "hi" : "en";
}

function getServerLanguageSnapshot(): Lang {
  return "en";
}

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (path: string, vars?: Record<string, string | number>) => string;
}

const Ctx = createContext<I18nCtx>({
  lang: "en",
  setLang: () => {},
  t: (p) => p,
});

function lookup(dict: Dict, path: string): string {
  const val = path.split(".").reduce<unknown>((o, k) => {
    if (o && typeof o === "object") return (o as Dict)[k];
    return undefined;
  }, dict);
  return typeof val === "string" ? val : path;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot
  );

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    window.localStorage.setItem(KEY, l);
    document.documentElement.lang = l;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const t = useCallback(
    (path: string, vars?: Record<string, string | number>) => {
      let s = lookup(dicts[lang], path);
      if (vars)
        for (const [k, v] of Object.entries(vars))
          s = s.replaceAll(`{${k}}`, String(v));
      return s;
    },
    [lang]
  );

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
