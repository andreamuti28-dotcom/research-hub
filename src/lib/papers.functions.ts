import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Paper, PaperLanguage } from "@/data/papers";

const SELECT_COLS =
  "id, slug, title, abstract, content, tags, pdf_url, pdf_urls, related_slugs, published_date, publish_at, is_published, views, downloads, language, updated_at";

function normalizePdfUrls(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "string" && v.length > 0) out[k] = v;
  }
  return out;
}

function mapPaper(row: {
  id: string;
  slug: string;
  title: string;
  abstract: string;
  content: string;
  tags: string[];
  pdf_url: string | null;
  pdf_urls?: unknown;
  published_date: string;
  is_published: boolean;
  views: number;
  downloads: number;
  language: string | null;
  updated_at?: string | null;
}): Paper {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    abstract: row.abstract,
    content: row.content,
    tags: row.tags ?? [],
    pdfUrl: row.pdf_url,
    pdfUrls: normalizePdfUrls(row.pdf_urls),
    publishedDate: row.published_date,
    updatedAt: row.updated_at ?? null,
    isPublished: row.is_published,
    views: row.views,
    downloads: row.downloads,
    language: (row.language ?? "it") as PaperLanguage,
  };
}

export const listPublishedPapers = createServerFn({ method: "GET" }).handler(async () => {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("papers")
    .select(SELECT_COLS)
    .or(`is_published.eq.true,and(publish_at.not.is.null,publish_at.lte.${nowIso})`);

  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Array<
    Parameters<typeof mapPaper>[0] & { publish_at: string | null }
  >;
  // Order by the effective public-visibility date (publish_at when set, else published_date), newest first.
  const effective = (r: { publish_at: string | null; published_date: string }) =>
    new Date(r.publish_at ?? r.published_date).getTime();
  rows.sort((a, b) => effective(b) - effective(a));
  return rows.map(mapPaper).map((p) => ({ ...p, isPublished: true }));
});

export const getPublishedPaperBySlug = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ slug: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data }) => {
    const nowIso = new Date().toISOString();
    const { data: row, error } = await supabaseAdmin
      .from("papers")
      .select(SELECT_COLS)
      .eq("slug", data.slug)
      .or(`is_published.eq.true,and(publish_at.not.is.null,publish_at.lte.${nowIso})`)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!row) return null;

    // Related papers chosen in the admin: only those already public are linked.
    const relatedSlugs = ((row as { related_slugs?: string[] | null }).related_slugs ?? []).filter(
      (s) => s && s !== data.slug,
    );
    let related: Array<{ slug: string; title: string; publishedDate: string }> = [];
    if (relatedSlugs.length > 0) {
      const { data: rel } = await supabaseAdmin
        .from("papers")
        .select("slug, title, published_date")
        .in("slug", relatedSlugs)
        .or(`is_published.eq.true,and(publish_at.not.is.null,publish_at.lte.${nowIso})`);
      const bySlug = new Map((rel ?? []).map((r) => [r.slug, r]));
      related = relatedSlugs
        .map((s) => bySlug.get(s))
        .filter((r): r is NonNullable<typeof r> => !!r)
        .map((r) => ({ slug: r.slug, title: r.title, publishedDate: r.published_date }));
    }

    return { ...mapPaper(row), isPublished: true, related };
  });
