// Language-in-the-URL routing shared by the server, the router and the pages.
//
// Italian is the source language and lives at the root (/, /archivio, /paper/x);
// every other language has its own prefix (/en/, /en/archivio, /de/paper/x).
// The prefix is stripped before routing (see the rewrite in src/router.tsx), so
// route files stay language-agnostic.

export const LANGUAGES = ["it", "en", "es", "de", "fr", "zh", "ru", "ar", "hi"] as const;
export type Lang = (typeof LANGUAGES)[number];

export const DEFAULT_LANG: Lang = "it";
export const SITE_URL = "https://www.andreamuti.com";

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGUAGES as readonly string[]).includes(v);
}

/** Paths that never carry a language prefix (admin, API, files served as-is). */
export function isLocalizablePath(pathname: string): boolean {
  if (/^\/(admin|api|pdf|pdfjs|assets)(\/|$)/.test(pathname)) return false;
  if (pathname === "/sitemap.xml" || pathname === "/robots.txt") return false;
  // Static files (favicon.ico, og-image.jpg…).
  if (/\.[a-z0-9]{2,5}$/i.test(pathname)) return false;
  return true;
}

/**
 * Pages whose whole content exists in every language: these get one URL per
 * language with reciprocal hreflang. The interactive dashboards and the terms
 * page are Italian only: they can be browsed under a prefix (the site chrome is
 * translated) but their canonical is the Italian URL.
 */
export function isTranslatedPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/archivio" ||
    pathname === "/privacy" ||
    pathname === "/cookie-policy" ||
    /^\/paper\/[^/]+$/.test(pathname)
  );
}

/** "/en/archivio" → { lang: "en", pathname: "/archivio" }; "/archivio" → it. */
export function splitLangPath(pathname: string): {
  lang: Lang;
  pathname: string;
  prefixed: boolean;
} {
  const m = /^\/([a-z]{2})(\/.*)?$/.exec(pathname);
  if (m && isLang(m[1])) {
    return { lang: m[1], pathname: m[2] && m[2].length > 0 ? m[2] : "/", prefixed: true };
  }
  return { lang: DEFAULT_LANG, pathname, prefixed: false };
}

/** Public path of an internal path in a language. */
export function localizePath(pathname: string, lang: Lang): string {
  if (lang === DEFAULT_LANG || !isLocalizablePath(pathname)) return pathname;
  return pathname === "/" ? `/${lang}/` : `/${lang}${pathname}`;
}

/** Language of a public href (path, optionally with search and hash). */
export function langFromHref(href: string | undefined | null): Lang {
  if (!href) return DEFAULT_LANG;
  let path = href;
  try {
    if (/^https?:\/\//.test(href)) path = new URL(href).pathname;
  } catch {
    /* keep as is */
  }
  path = path.split(/[?#]/)[0] ?? "/";
  return splitLangPath(path).lang;
}

export function absoluteUrl(pathname: string, lang: Lang = DEFAULT_LANG): string {
  return `${SITE_URL}${localizePath(pathname, lang)}`;
}

export const OG_LOCALE: Record<Lang, string> = {
  it: "it_IT",
  en: "en_GB",
  es: "es_ES",
  de: "de_DE",
  fr: "fr_FR",
  zh: "zh_CN",
  ru: "ru_RU",
  ar: "ar_SA",
  hi: "hi_IN",
};

/** BCP 47 tags used in hreflang and inLanguage. */
export const HREFLANG: Record<Lang, string> = {
  it: "it",
  en: "en",
  es: "es",
  de: "de",
  fr: "fr",
  zh: "zh-Hans",
  ru: "ru",
  ar: "ar",
  hi: "hi",
};

type MetaTag = Record<string, string>;
type LinkTag = Record<string, string>;

/**
 * Canonical, hreflang alternates and the locale/URL meta tags for a page.
 * Translated pages point to themselves and list every language version plus
 * x-default (the Italian root URL, which also sends first-time visitors to
 * their own language). Italian-only pages always canonicalize to Italian.
 */
export function seoLinks(pathname: string, lang: Lang): { meta: MetaTag[]; links: LinkTag[] } {
  const translated = isTranslatedPath(pathname);
  const pageLang = translated ? lang : DEFAULT_LANG;
  const canonical = absoluteUrl(pathname, pageLang);
  const links: LinkTag[] = [{ rel: "canonical", href: canonical }];
  const meta: MetaTag[] = [
    { property: "og:url", content: canonical },
    { property: "og:locale", content: OG_LOCALE[pageLang] },
  ];
  if (translated) {
    for (const l of LANGUAGES) {
      links.push({ rel: "alternate", hrefLang: HREFLANG[l], href: absoluteUrl(pathname, l) });
      if (l !== pageLang) meta.push({ property: "og:locale:alternate", content: OG_LOCALE[l] });
    }
    links.push({
      rel: "alternate",
      hrefLang: "x-default",
      href: absoluteUrl(pathname, DEFAULT_LANG),
    });
  }
  return { meta, links };
}

/** Title, description and their Open Graph / Twitter copies. */
export function pageMeta(opts: {
  title: string;
  description: string;
  socialTitle?: string;
  type?: string;
}): MetaTag[] {
  const social = opts.socialTitle ?? opts.title;
  return [
    { title: opts.title },
    { name: "description", content: opts.description },
    { property: "og:title", content: social },
    { property: "og:description", content: opts.description },
    { property: "og:type", content: opts.type ?? "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: social },
    { name: "twitter:description", content: opts.description },
  ];
}
