import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import "katex/dist/katex.min.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PdfCanvasViewer } from "@/components/PdfCanvasViewer";
import { formatDateShort, pickPdfUrl } from "@/data/papers";
import { getPublishedPaperBySlug } from "@/lib/papers.functions";
import { supabase } from "@/integrations/supabase/client";
import { parseContent, renderMathHtml, estimateReadingMinutes } from "@/lib/paper-reading";
import { useT } from "@/lib/i18n";
import { useLanguage } from "@/hooks/use-language";
import { useTranslated } from "@/hooks/use-translated";
import { ogImageMeta } from "@/lib/og";

export const Route = createFileRoute("/paper/$slug")({
  loader: async ({ params }) => {
    const paper = await getPublishedPaperBySlug({ data: { slug: params.slug } });
    if (!paper) throw notFound();
    return { paper };
  },
  head: ({ params, loaderData }) => {
    const paper = loaderData?.paper;
    const url = `https://www.andreamuti.com/paper/${params.slug}`;
    if (!paper) {
      return {
        meta: [
          { title: "Paper non trovato — Andrea Muti" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    return {
      meta: [
        { title: `${paper.title} — Andrea Muti` },
        { name: "description", content: paper.abstract },
        { property: "og:title", content: paper.title },
        { property: "og:description", content: paper.abstract },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "article:published_time", content: paper.publishedDate },
        { property: "article:author", content: "Andrea Muti" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: paper.title },
        { name: "twitter:description", content: paper.abstract },
        ...ogImageMeta(),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: paper.title,
            description: paper.abstract,
            datePublished: paper.publishedDate,
            author: {
              "@type": "Person",
              name: "Andrea Muti",
              url: "https://www.andreamuti.com/about",
            },
            mainEntityOfPage: { "@type": "WebPage", "@id": url },
            inLanguage: paper.language ?? "it",
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.andreamuti.com/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Archivio",
                item: "https://www.andreamuti.com/archivio",
              },
              { "@type": "ListItem", position: 3, name: paper.title, item: url },
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: NotFound,
  component: PaperDetail,
});

function NotFound() {
  const t = useT();
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <div className="flex-1 max-w-3xl mx-auto px-6 py-32 text-center">
        <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-4">
          404
        </div>
        <h1 className="text-3xl font-display font-bold tracking-tighter italic mb-6">
          {t("paper.notFound")}
        </h1>
        <Link
          to="/archivio"
          className="inline-block px-4 py-2 bg-foreground text-background font-display text-[11px] font-bold uppercase tracking-wider hover:bg-primary transition-colors"
        >
          {t("paper.backToArchive")}
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}

function PaperDetail() {
  const { paper } = Route.useLoaderData();
  const t = useT();
  const { lang } = useLanguage();

  useEffect(() => {
    void supabase.rpc("increment_paper_views", { _slug: paper.slug });
  }, [paper.slug]);

  const [tTitle, tAbstract] = useTranslated([paper.title, paper.abstract]);

  const { blocks: rawBlocks, toc: rawToc } = useMemo(
    () => parseContent(paper.content),
    [paper.content],
  );
  const blockTexts = useMemo(() => rawBlocks.map((b) => b.text), [rawBlocks]);
  const tBlockTexts = useTranslated(blockTexts);
  const blocks = useMemo(
    () => rawBlocks.map((b, i) => ({ ...b, text: tBlockTexts[i] ?? b.text })),
    [rawBlocks, tBlockTexts],
  );
  const toc = useMemo(
    () =>
      rawToc.map((entry, i) => {
        const idx = rawBlocks.findIndex((b) => b.type === "h2" && b.id === entry.id);
        return { id: entry.id, text: idx >= 0 ? (tBlockTexts[idx] ?? entry.text) : entry.text };
      }),
    [rawToc, rawBlocks, tBlockTexts],
  );
  const readingMinutes = useMemo(() => estimateReadingMinutes(paper.content), [paper.content]);
  // The server renders Italian and the visitor's language is applied right
  // after hydration: wait for mount so the PDF is fetched once, in the right language.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pdfUrl = mounted ? pickPdfUrl(paper, lang) : null;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <article className="prose-safe max-w-[52rem] mx-auto px-4 sm:px-5 md:px-8 py-8 sm:py-10 md:py-16 w-full min-w-0">
        <Link
          to="/archivio"
          className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors mb-8 inline-block"
        >
          {t("paper.back")}
        </Link>

        <header className="mb-10 animate-fade-up">
          <div className="font-mono text-xs text-muted-foreground mb-6 flex flex-wrap items-center gap-3">
            <span>{formatDateShort(paper.publishedDate, lang)}</span>
            <span className="text-border">/</span>
            <span>{t("paper.readingMin", readingMinutes)}</span>
            <span className="text-border">/</span>
            <span className="text-primary uppercase tracking-tighter">
              {paper.tags.map((tg: string) => `#${tg}`).join(" ")}
            </span>
          </div>
          <h1 className="text-[1.65rem] leading-[1.15] sm:text-3xl md:text-4xl font-display font-bold tracking-tight sm:leading-[1.1] text-balance italic mb-5">
            {tTitle}
          </h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed text-pretty">
            {tAbstract}
          </p>
        </header>

        <div>
          <div className="w-full space-y-5 text-base md:text-[17px] leading-[1.7] text-foreground/90">
            {blocks.map((block, i) =>
              block.type === "h2" ? (
                <h2
                  key={i}
                  id={block.id}
                  className="text-xl md:text-2xl font-display font-bold tracking-tight italic pt-4 scroll-mt-24"
                >
                  {block.text}
                </h2>
              ) : (
                <p
                  key={i}
                  className="w-full text-pretty"
                  dangerouslySetInnerHTML={{ __html: renderMathHtml(block.text) }}
                />
              ),
            )}
          </div>

          {toc.length > 0 && (
            <aside className="mt-12 border-t border-border pt-6">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-4">
                  {t("paper.toc")}
                </div>
                <nav className="grid gap-2 border-l border-border pl-4 sm:grid-cols-2">
                  {toc.map((entry) => (
                    <a
                      key={entry.id}
                      href={`#${entry.id}`}
                      className="block text-sm text-muted-foreground hover:text-foreground transition-colors leading-snug"
                    >
                      {entry.text}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>

        {pdfUrl && <PdfPreview key={pdfUrl} url={pdfUrl} title={paper.title} t={t} />}

        {paper.related && paper.related.length > 0 && (
          <RelatedPapers items={paper.related} lang={lang} t={t} />
        )}
      </article>

      <div className="flex-1" />
      <SiteFooter />
    </div>
  );
}

function RelatedPapers({
  items,
  lang,
  t,
}: {
  items: Array<{ slug: string; title: string; publishedDate: string }>;
  lang: ReturnType<typeof useLanguage>["lang"];
  t: ReturnType<typeof useT>;
}) {
  const titles = useTranslated(items.map((r) => r.title));
  return (
    <section className="mt-12 pt-8 border-t border-border">
      <h2 className="font-display text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-4">
        {t("paper.related")}
      </h2>
      <ul className="grid gap-3">
        {items.map((r, i) => (
          <li key={r.slug}>
            <Link
              to="/paper/$slug"
              params={{ slug: r.slug }}
              className="group flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 hover:text-primary transition-colors"
            >
              <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                {formatDateShort(r.publishedDate, lang)}
              </span>
              <span className="min-w-0 font-display italic text-base leading-snug group-hover:underline">
                {titles[i] ?? r.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PdfPreview({ url, t }: { url: string; title: string; t: ReturnType<typeof useT> }) {
  return (
    <section id="pdf-reader" className="mt-12 pt-8 border-t border-border scroll-mt-24">
      <h2 className="font-display text-[11px] font-bold uppercase tracking-widest text-muted-foreground mb-4">
        {t("paper.pdfHeading")}
      </h2>
      <PdfCanvasViewer url={url} />
    </section>
  );
}
