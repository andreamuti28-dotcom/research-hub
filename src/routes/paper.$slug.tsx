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
import { useLanguage } from "@/hooks/use-language";
import { useTranslated } from "@/hooks/use-translated";
import { OG_IMAGE } from "@/lib/og";
import { i18n, useT } from "@/lib/i18n";
import {
  DEFAULT_LANG,
  HREFLANG,
  SITE_URL,
  absoluteUrl,
  langFromHref,
  pageMeta,
  seoLinks,
} from "@/lib/locale";
import { paperRowTexts } from "@/lib/page-texts";
import { primeTranslations } from "@/lib/translation-query";
import { PERSON_ID, WEBSITE_ID } from "@/lib/profile";

export const Route = createFileRoute("/paper/$slug")({
  loader: async ({ params, context, location }) => {
    const lang = langFromHref(location.publicHref);
    const paper = await getPublishedPaperBySlug({ data: { slug: params.slug } });
    if (!paper) throw notFound();
    const [[title, abstract]] = await primeTranslations(context.queryClient, lang, [
      paperRowTexts(paper),
      parseContent(paper.content).blocks.map((b) => b.text),
      (paper.related ?? []).map((r) => r.title),
    ]);
    return { paper, lang, title, abstract };
  },
  head: ({ params, loaderData }) => {
    const paper = loaderData?.paper;
    if (!paper || !loaderData) {
      return {
        meta: [
          { title: "Paper non trovato — Andrea Muti" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { lang, title, abstract } = loaderData;
    const path = `/paper/${params.slug}`;
    const url = absoluteUrl(path, lang);
    const seo = seoLinks(path, lang);
    const pdf = pickPdfUrl(paper, lang);
    const pdfAbs = pdf ? new URL(pdf, SITE_URL).toString() : null;
    const modified =
      paper.updatedAt && paper.updatedAt.slice(0, 10) > paper.publishedDate
        ? paper.updatedAt
        : paper.publishedDate;
    const strings = i18n[lang];
    return {
      meta: [
        ...pageMeta({
          title: `${title} — Andrea Muti`,
          description: abstract,
          socialTitle: title,
          type: "article",
        }),
        ...seo.meta,
        { property: "article:published_time", content: paper.publishedDate },
        { property: "article:modified_time", content: modified },
        { property: "article:author", content: `${SITE_URL}/about` },
        ...paper.tags.map((tag) => ({ property: "article:tag", content: tag })),
        // Bibliographic tags read by Google Scholar and reference managers.
        { name: "citation_title", content: title },
        { name: "citation_author", content: "Muti, Andrea" },
        { name: "citation_publication_date", content: paper.publishedDate.replace(/-/g, "/") },
        { name: "citation_online_date", content: paper.publishedDate.replace(/-/g, "/") },
        { name: "citation_language", content: HREFLANG[lang] },
        { name: "citation_abstract_html_url", content: url },
        ...(paper.tags.length
          ? [{ name: "citation_keywords", content: paper.tags.join("; ") }]
          : []),
        ...(pdfAbs ? [{ name: "citation_pdf_url", content: pdfAbs }] : []),
      ],
      links: seo.links,
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            genre: "Research paper",
            headline: title.length > 110 ? `${title.slice(0, 107)}…` : title,
            name: title,
            description: abstract,
            datePublished: paper.publishedDate,
            dateModified: modified,
            inLanguage: HREFLANG[lang],
            url,
            mainEntityOfPage: { "@type": "WebPage", "@id": url },
            author: {
              "@type": "Person",
              "@id": PERSON_ID,
              name: "Andrea Muti",
              url: `${SITE_URL}/about`,
            },
            publisher: { "@id": PERSON_ID },
            isPartOf: { "@id": WEBSITE_ID },
            image: [OG_IMAGE],
            keywords: paper.tags.join(", "),
            isAccessibleForFree: true,
            ...(lang !== DEFAULT_LANG
              ? { translationOfWork: { "@id": absoluteUrl(path, DEFAULT_LANG) } }
              : {}),
            ...(pdfAbs
              ? {
                  encoding: {
                    "@type": "MediaObject",
                    contentUrl: pdfAbs,
                    encodingFormat: "application/pdf",
                    inLanguage: HREFLANG[lang],
                  },
                }
              : {}),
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
                name: strings["nav.home"],
                item: absoluteUrl("/", lang),
              },
              {
                "@type": "ListItem",
                position: 2,
                name: strings["nav.archive"],
                item: absoluteUrl("/archivio", lang),
              },
              { "@type": "ListItem", position: 3, name: title, item: url },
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

  const [tTitle, tAbstract] = useTranslated(paperRowTexts(paper));

  const { blocks: rawBlocks } = useMemo(() => parseContent(paper.content), [paper.content]);
  const blockTexts = useMemo(() => rawBlocks.map((b) => b.text), [rawBlocks]);
  const tBlockTexts = useTranslated(blockTexts);
  const blocks = useMemo(
    () => rawBlocks.map((b, i) => ({ ...b, text: tBlockTexts[i] ?? b.text })),
    [rawBlocks, tBlockTexts],
  );
  const readingMinutes = useMemo(() => estimateReadingMinutes(paper.content), [paper.content]);
  // The PDF of the page language. The link is in the server-rendered page (so
  // search engines find the full paper); the reader itself starts in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pdfUrl = pickPdfUrl(paper, lang);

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
        </div>

        {pdfUrl && <PdfPreview key={pdfUrl} url={pdfUrl} title={tTitle} t={t} mounted={mounted} />}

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

function PdfPreview({
  url,
  title,
  t,
  mounted,
}: {
  url: string;
  title: string;
  t: ReturnType<typeof useT>;
  mounted: boolean;
}) {
  return (
    <section id="pdf-reader" className="mt-12 pt-8 border-t border-border scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-4">
        <h2 className="font-display text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
          {t("paper.pdfHeading")}
        </h2>
        <a
          href={url}
          target="_blank"
          rel="noopener"
          type="application/pdf"
          title={title}
          className="font-display text-[11px] font-bold uppercase tracking-widest text-primary hover:underline underline-offset-4"
        >
          {t("paper.openPdf")} ↗
        </a>
      </div>
      {mounted ? <PdfCanvasViewer url={url} /> : null}
    </section>
  );
}
