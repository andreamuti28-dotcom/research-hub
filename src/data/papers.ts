import type { Lang } from "@/hooks/use-language";

export type PaperLanguage = "it" | "en" | "both";

export interface Paper {
  id: string;
  slug: string;
  title: string;
  abstract: string;
  content: string;
  tags: string[];
  pdfUrl: string | null;
  /** PDF per lingua (es. { it: "/pdf/slug/it.pdf" }). Ha la precedenza su pdfUrl. */
  pdfUrls?: Partial<Record<string, string>>;
  publishedDate: string;
  /** Last change to the paper (ISO timestamp), when known. */
  updatedAt?: string | null;
  isPublished: boolean;
  views: number;
  downloads: number;
  language: PaperLanguage;
}

const LOCALE_MAP: Record<Lang, string> = {
  it: "it-IT",
  en: "en-GB",
  es: "es-ES",
  de: "de-DE",
  zh: "zh-CN",
  ru: "ru-RU",
  ar: "ar-SA",
  fr: "fr-FR",
  hi: "hi-IN",
};

export function formatLanguage(lang: PaperLanguage): string {
  if (lang === "it") return "🇮🇹";
  if (lang === "en") return "🇬🇧";
  return "🇮🇹 🇬🇧";
}

export function languageLabel(lang: PaperLanguage): string {
  if (lang === "it") return "Italiano";
  if (lang === "en") return "Inglese";
  return "Italiano e Inglese";
}

export function formatDate(iso: string, lang: Lang = "it"): string {
  return new Date(iso).toLocaleDateString(LOCALE_MAP[lang] ?? "it-IT", {
    month: "long",
    year: "numeric",
    // Dates are calendar days (YYYY-MM-DD): read them in UTC so the server and
    // every visitor's browser show the same day.
    timeZone: "UTC",
  });
}

export function formatDateShort(iso: string, lang: Lang = "it"): string {
  return new Date(iso).toLocaleDateString(LOCALE_MAP[lang] ?? "it-IT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Sceglie il PDF nella lingua del visitatore. Se manca, ripiega su inglese,
 * poi italiano, poi sul PDF unico storico (pdf_url).
 */
export function pickPdfUrl(paper: Pick<Paper, "pdfUrl" | "pdfUrls">, lang: string): string | null {
  const urls = paper.pdfUrls ?? {};
  return urls[lang] ?? urls.en ?? urls.it ?? paper.pdfUrl ?? null;
}
