import type { QueryClient } from "@tanstack/react-query";
import { getCachedTranslationBatch } from "@/lib/translate.functions";
import type { Lang } from "@/lib/locale";

// Shared by useTranslated (components) and the route loaders, which read the
// translations of a page before it renders so the server sends it already
// translated. Same texts → same query key in both places.

export const TRANSLATION_QUERY_ROOT = "translate";
const TRANSLATION_QUERY_VERSION = "v8-url-lang";
const CHUNK = 50;
const PRIME_CHUNK = 300;

export type TranslationResult = { translations: string[]; missing: boolean };

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
}

export function translationQueryKey(lang: Lang, texts: string[]) {
  return [
    TRANSLATION_QUERY_ROOT,
    `tr:${TRANSLATION_QUERY_VERSION}:${lang}:${hash(texts.join("\u0001"))}`,
  ] as const;
}

export function needsTranslation(lang: Lang, texts: string[]): boolean {
  return lang !== "it" && texts.some((t) => t.trim().length > 0);
}

export async function fetchTranslations(lang: Lang, texts: string[]): Promise<TranslationResult> {
  const chunks: string[][] = [];
  for (let i = 0; i < texts.length; i += CHUNK) chunks.push(texts.slice(i, i + CHUNK));
  const results = await Promise.all(
    chunks.map((c) => getCachedTranslationBatch({ data: { texts: c, target: lang } })),
  );
  return {
    translations: results.flatMap((r) => r.translations),
    missing: results.some((r) => r.missing),
  };
}

/**
 * Read the translations of several groups of texts with as few requests as
 * possible and store each group under the key its component will ask for.
 * Returns the translated groups (originals where a translation is missing).
 */
export async function primeTranslations(
  queryClient: QueryClient,
  lang: Lang,
  groups: string[][],
): Promise<string[][]> {
  const wanted = groups.filter((g) => needsTranslation(lang, g));
  if (wanted.length === 0) return groups;

  const unique = Array.from(new Set(wanted.flat().filter((t) => t.trim().length > 0)));
  const map = new Map<string, string>();
  const missingSet = new Set<string>();
  try {
    for (let i = 0; i < unique.length; i += PRIME_CHUNK) {
      const slice = unique.slice(i, i + PRIME_CHUNK);
      const res = await getCachedTranslationBatch({ data: { texts: slice, target: lang } });
      slice.forEach((src, j) => {
        const tr = res.translations[j] ?? src;
        map.set(src, tr);
        if (tr === src) missingSet.add(src);
      });
    }
  } catch (err) {
    console.error("Translation prefetch failed:", err);
    return groups;
  }

  return groups.map((g) => {
    if (!needsTranslation(lang, g)) return g;
    const translations = g.map((t) => (t.trim() ? (map.get(t) ?? t) : t));
    const missing = g.some((t) => t.trim() && missingSet.has(t));
    // Only complete groups are stored: an incomplete one is fetched again by
    // its component, which also keeps polling until the cache is filled.
    if (!missing) {
      queryClient.setQueryData(translationQueryKey(lang, g), { translations, missing: false });
    }
    return translations;
  });
}
