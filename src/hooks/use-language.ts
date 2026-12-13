import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useRouter, useRouterState } from "@tanstack/react-router";
import {
  LANGUAGES,
  isLang,
  isLocalizablePath,
  langFromHref,
  localizePath,
  type Lang,
} from "@/lib/locale";

export { LANGUAGES, type Lang };
export type LangDir = "ltr" | "rtl";

const RTL_LANGUAGES: Lang[] = ["ar"];

export function langDir(lang: Lang): LangDir {
  return RTL_LANGUAGES.includes(lang) ? "rtl" : "ltr";
}

type LanguageContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

// Languages already pre-translated in this session.
const warmedLanguages = new Set<Lang>();

const STORAGE_KEY = "lang";

// Country (ISO 3166-1 alpha-2, from Cloudflare) → site language, used only when
// the browser does not ask for any of the site's languages.
const COUNTRY_LANG: Record<string, Lang> = {
  IT: "it",
  SM: "it",
  VA: "it",
  DE: "de",
  AT: "de",
  LI: "de",
  ES: "es",
  MX: "es",
  AR: "es",
  CO: "es",
  CL: "es",
  PE: "es",
  VE: "es",
  EC: "es",
  GT: "es",
  CU: "es",
  BO: "es",
  DO: "es",
  HN: "es",
  PY: "es",
  SV: "es",
  NI: "es",
  CR: "es",
  PA: "es",
  UY: "es",
  PR: "es",
  GQ: "es",
  CN: "zh",
  TW: "zh",
  HK: "zh",
  MO: "zh",
  SG: "zh",
  RU: "ru",
  BY: "ru",
  KZ: "ru",
  KG: "ru",
  SA: "ar",
  AE: "ar",
  EG: "ar",
  QA: "ar",
  KW: "ar",
  BH: "ar",
  OM: "ar",
  JO: "ar",
  LB: "ar",
  IQ: "ar",
  SY: "ar",
  YE: "ar",
  MA: "ar",
  DZ: "ar",
  TN: "ar",
  LY: "ar",
  SD: "ar",
  PS: "ar",
  MR: "ar",
  FR: "fr",
  BE: "fr",
  LU: "fr",
  MC: "fr",
  SN: "fr",
  CI: "fr",
  CM: "fr",
  ML: "fr",
  BF: "fr",
  NE: "fr",
  TG: "fr",
  BJ: "fr",
  GA: "fr",
  CG: "fr",
  CD: "fr",
  MG: "fr",
  HT: "fr",
  IN: "hi",
};

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|mediapartners|facebookexternalhit|embedly|lighthouse|headless|google-inspectiontool|chrome-lighthouse/i;

function readStoredLang(): Lang | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}

/** Visitor location set by the Worker on <html data-visitor-geo="CH-TI">. */
function readGeo(): { country: string; region: string } {
  const raw = document.documentElement.getAttribute("data-visitor-geo") ?? "";
  const [country = "", region = ""] = raw.split("-");
  return { country: country.toUpperCase(), region: region.toUpperCase() };
}

/**
 * Language for a first-time visitor: the browser's preferred languages first,
 * then the country they connect from, then English for foreign visitors and
 * Italian for Italy and Canton Ticino.
 */
export function detectLanguage(): Lang {
  const prefs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const pref of prefs) {
    const base = (pref ?? "").toLowerCase().split("-")[0];
    if (isLang(base)) return base;
  }
  const { country, region } = readGeo();
  if (!country || country === "XX" || country === "T1") return "it";
  if (country === "CH") {
    if (region === "TI") return "it";
    if (["GE", "VD", "NE", "JU"].includes(region)) return "fr";
    return "de";
  }
  return COUNTRY_LANG[country] ?? "en";
}

/** Pre-translate the whole site into a language once per session (fire-and-forget). */
function warmUp(next: Lang) {
  if (next === "it" || warmedLanguages.has(next)) return;
  warmedLanguages.add(next);
  void import("@/lib/translate-warmup.functions")
    .then(async (m) => {
      // Each call handles a bounded slice, so resume until nothing is left.
      for (let pass = 0; pass < 12; pass++) {
        const res = await m.warmupTranslations({ data: { target: next } });
        if (!res || res.done || res.remaining === 0) break;
      }
    })
    .catch(() => warmedLanguages.delete(next));
}

/** True for crawlers and automated browsers: they always get the URL's language. */
export function isAutomatedVisitor(): boolean {
  if (typeof navigator === "undefined") return true;
  return BOT_RE.test(navigator.userAgent) || navigator.webdriver === true;
}

/**
 * The language comes from the URL: no prefix is Italian, /en/… is English and
 * so on. The server renders every page directly in its language, so search
 * engines index each language version at its own address.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  // The location being shown (the previous one while the next page loads), so
  // the page switches language only once its translations are ready.
  const publicHref = useRouterState({
    select: (s) => (s.resolvedLocation ?? s.location).publicHref,
  });
  const lang = langFromHref(publicHref);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = langDir(lang);
    warmUp(lang);
  }, [lang]);

  const goTo = useCallback(
    (next: Lang, replace: boolean) => {
      const loc = router.state.location;
      if (!isLocalizablePath(loc.pathname)) return;
      const hash = loc.hash ? `#${loc.hash}` : "";
      void router.navigate({
        href: `${localizePath(loc.pathname, next)}${loc.searchStr}${hash}`,
        replace,
        resetScroll: false,
      });
    },
    [router],
  );

  // First visit on an Italian (unprefixed) address: send people to their own
  // language, as before. An address with a language prefix is always respected,
  // and crawlers are never redirected.
  const checked = useRef(false);
  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    if (isAutomatedVisitor()) return;
    if (langFromHref(window.location.pathname) !== "it") return;
    const preferred = readStoredLang() ?? detectLanguage();
    if (preferred !== "it") goTo(preferred, true);
  }, [goTo]);

  // A choice made from the language selector is remembered for next visits.
  const setLang = useCallback(
    (next: Lang) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* storage unavailable: the choice lasts for this visit only */
      }
      if (next !== lang) goTo(next, false);
    },
    [goTo, lang],
  );

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);

  return createElement(LanguageContext.Provider, { value }, children);
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return { lang: "it" as const, setLang: () => {} };
  }
  return context;
}
