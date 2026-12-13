import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { listPublishedPapers } from "@/lib/papers.functions";
import { DASHBOARD_REGISTRY } from "@/lib/dashboard-registry";
import { DEFAULT_LANG, HREFLANG, LANGUAGES, absoluteUrl } from "@/lib/locale";

interface SitemapEntry {
  path: string;
  /** Every language version exists (one URL each, with hreflang alternates). */
  translated: boolean;
  lastmod?: string;
}

const xmlEscape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function urlBlock(loc: string, lastmod: string | undefined, alternates: string[]): string {
  return [
    `  <url>`,
    `    <loc>${xmlEscape(loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
    ...alternates,
    `  </url>`,
  ]
    .filter(Boolean)
    .join("\n");
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        let papers: Awaited<ReturnType<typeof listPublishedPapers>> = [];
        try {
          papers = await listPublishedPapers();
        } catch {
          // If papers fail to load, still serve the static entries.
        }
        // The home and the archive change whenever a paper is published.
        const newest = papers
          .map((p) => p.publishedDate)
          .sort()
          .at(-1);

        const entries: SitemapEntry[] = [
          { path: "/", translated: true, lastmod: newest },
          { path: "/about", translated: true },
          { path: "/archivio", translated: true, lastmod: newest },
          { path: "/privacy", translated: true },
          { path: "/cookie-policy", translated: true },
          { path: "/termini", translated: false },
        ];

        // Interactive dashboards: Italian pages.
        for (const { path } of Object.values(DASHBOARD_REGISTRY)) {
          entries.push({ path, translated: false });
        }

        for (const p of papers) {
          const updated = p.updatedAt?.slice(0, 10);
          entries.push({
            path: `/paper/${p.slug}`,
            translated: true,
            lastmod: updated && updated > p.publishedDate ? updated : p.publishedDate,
          });
        }

        const blocks: string[] = [];
        for (const e of entries) {
          if (!e.translated) {
            blocks.push(urlBlock(absoluteUrl(e.path, DEFAULT_LANG), e.lastmod, []));
            continue;
          }
          const alternates = [
            ...LANGUAGES.map(
              (l) =>
                `    <xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${xmlEscape(absoluteUrl(e.path, l))}"/>`,
            ),
            `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(absoluteUrl(e.path, DEFAULT_LANG))}"/>`,
          ];
          for (const l of LANGUAGES) {
            blocks.push(urlBlock(absoluteUrl(e.path, l), e.lastmod, alternates));
          }
        }

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
          ...blocks,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
