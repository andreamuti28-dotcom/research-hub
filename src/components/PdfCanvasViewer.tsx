import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n";

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;
async function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      // Serve the worker from our own origin: the site CSP forbids third-party scripts.
      mod.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      return mod;
    });
  }
  return pdfjsPromise;
}

const FLIP_MS = 650;

type Flip = { dir: "next" | "prev"; from: number; to: number };

/**
 * PDF reader shown as a book.
 *
 * Inline, only the cover is shown, sized to fit the screen. Clicking it opens a
 * full-screen reader: on wide screens an open book (two pages side by side,
 * starting with the cover on the left), on phones and narrow windows one page
 * at a time. Pages turn with an animation on Space, arrow keys, the buttons,
 * a click on either half of the book or a swipe.
 */
export function PdfCanvasViewer({ url }: { url: string }) {
  const t = useT();
  const pdfLoadError = t("paper.pdfLoadError");
  const [pages, setPages] = useState<string[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [aspect, setAspect] = useState(210 / 297);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  // Render every page once to a JPEG blob; the book only swaps images.
  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    setPages([]);
    setNumPages(0);
    setError(null);

    (async () => {
      try {
        const pdfjs = await loadPdfjs();
        const doc = await pdfjs.getDocument({
          url,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
        }).promise;
        if (cancelled) return;
        setNumPages(doc.numPages);

        const dpr = window.devicePixelRatio || 1;
        const targetH = Math.min(3200, Math.ceil(Math.max(window.screen.height, 900) * dpr * 1.25));

        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          if (i === 1) setAspect(base.width / base.height);
          const viewport = page.getViewport({ scale: targetH / base.height });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          await page.render({ canvasContext: ctx, viewport }).promise;
          const blob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, "image/jpeg", 0.9),
          );
          if (cancelled || !blob) return;
          const objectUrl = URL.createObjectURL(blob);
          created.push(objectUrl);
          setPages((prev) => [...prev, objectUrl]);
        }
      } catch (e) {
        if (!cancelled) {
          console.error(e);
          setError(pdfLoadError);
        }
      }
    })();

    return () => {
      cancelled = true;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [url, pdfLoadError]);

  const cover = pages[0];

  return (
    <div className="w-full" onContextMenu={(e) => e.preventDefault()}>
      {error ? (
        <p className="py-12 text-center font-display text-sm text-foreground">{error}</p>
      ) : !cover ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
          <div className="w-8 h-8 border-2 border-border border-t-foreground rounded-full animate-spin" />
          <p className="font-mono text-[10px] uppercase tracking-widest">{t("paper.pdfLoading")}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group relative mx-auto block cursor-pointer"
            style={{ width: `min(100%, calc(min(72vh, 640px) * ${aspect}))` }}
            aria-label={t("paper.pdfOpen")}
          >
            <img
              src={cover}
              alt=""
              draggable={false}
              className="block w-full h-auto shadow-[0_18px_40px_-12px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-translate-y-1"
            />
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-5 rounded-full bg-[#111] px-5 py-2 font-mono text-[11px] uppercase tracking-widest text-[#d8b45a] transition-colors hover:bg-black"
          >
            {t("paper.pdfOpen")}
            {numPages > 0 ? ` · ${numPages}` : ""}
          </button>
        </div>
      )}

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <BookReader
            pages={pages}
            numPages={numPages}
            aspect={aspect}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </div>
  );
}

/**
 * Size of the area actually available to the book. Measured on the element
 * itself (not window.innerHeight), so mobile browser bars, notches and the
 * on-screen keyboard never push the page outside the screen.
 */
function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      setSize((prev) =>
        Math.round(prev.w) === Math.round(r.width) && Math.round(prev.h) === Math.round(r.height)
          ? prev
          : { w: r.width, h: r.height },
      );
    };
    update();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, []);
  return [ref, size] as const;
}

const ZOOMS = [1, 1.75, 2.5] as const;

function BookReader({
  pages,
  numPages,
  aspect,
  onClose,
}: {
  pages: string[];
  numPages: number;
  aspect: number;
  onClose: () => void;
}) {
  const t = useT();
  const [stageRef, stage] = useElementSize<HTMLDivElement>();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [isFull, setIsFull] = useState(false);
  const canFull =
    typeof document !== "undefined" &&
    !!(document.fullscreenEnabled || (document as unknown as { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled);
  useEffect(() => {
    const on = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => {
      document.removeEventListener("fullscreenchange", on);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);
  const toggleFull = () => {
    const el = rootRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
    else el.webkitRequestFullscreen?.();
  };
  const [zoomIdx, setZoomIdx] = useState(0);
  const zoom = ZOOMS[zoomIdx];
  const zoomed = zoom > 1;
  const w = stage.w;
  const h = stage.h;
  // Two pages side by side only on wide, landscape screens and when not zoomed.
  const twoUp = !zoomed && w >= 860 && w > h * 1.05;
  const step = twoUp ? 2 : 1;

  // First visible page (0-based). In the open-book layout it is always even,
  // so every spread is [cover | 2], [3 | 4], …
  const [pos, setPos] = useState(0);
  const [flip, setFlip] = useState<Flip | null>(null);
  const current = twoUp ? pos - (pos % 2) : pos;

  // Small margins: the page should use as much of the screen as possible.
  const pad = w < 640 ? 2 : w < 1024 ? 8 : 14;
  const availW = Math.max(0, w - pad * 2);
  const availH = Math.max(0, h - pad * 2);
  // Fit the page (or the spread) inside the stage, then apply the zoom.
  const fitH = Math.min(availH, (twoUp ? availW / 2 : availW) / aspect);
  const pageH = Math.max(0, Math.floor(fitH * zoom));
  const pageW = Math.floor(pageH * aspect);

  const total = numPages || pages.length;
  const canNext = current + step < total;
  const canPrev = current > 0;

  // A tap after a swipe, or two quick taps, must not turn two pages.
  const busy = useRef(false);

  const go = useCallback(
    (dir: "next" | "prev") => {
      if (flip || busy.current) return;
      if (dir === "next" && !canNext) return;
      if (dir === "prev" && !canPrev) return;
      const to = dir === "next" ? current + step : Math.max(0, current - step);
      busy.current = true;
      if (zoomed) {
        // Zoomed pages are scrolled, not flipped: change page instantly.
        setPos(to);
        stageRef.current?.scrollTo({ top: 0, left: 0 });
        window.setTimeout(() => {
          busy.current = false;
        }, 150);
        return;
      }
      setFlip({ dir, from: current, to });
      window.setTimeout(() => {
        setPos(to);
        setFlip(null);
        busy.current = false;
      }, FLIP_MS);
    },
    [flip, canNext, canPrev, current, step, zoomed, stageRef],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") setZoomIdx((z) => Math.min(z + 1, ZOOMS.length - 1));
      else if (e.key === "-") setZoomIdx((z) => Math.max(z - 1, 0));
      else if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) {
        e.preventDefault();
        go("next");
      } else if (e.key === "ArrowLeft" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) {
        e.preventDefault();
        go("prev");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const touchX = useRef<number | null>(null);
  const swipedAt = useRef(0);
  const lastTap = useRef(0);
  const tapTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (tapTimer.current) window.clearTimeout(tapTimer.current);
  }, []);
  const toggleZoom = () => setZoomIdx((z) => (z === 0 ? 1 : z === 1 ? 2 : 0));

  const label = useMemo(() => {
    const shown = flip ? flip.to : current;
    const last = twoUp ? Math.min(shown + 2, total) : shown + 1;
    const range = last > shown + 1 ? `${shown + 1}–${last}` : `${shown + 1}`;
    return `${t("paper.pdfPage")} ${range} / ${total}`;
  }, [flip, current, twoUp, total, t]);

  const pageImg = (i: number) =>
    i >= 0 && i < total ? (
      pages[i] ? (
        <img
          src={pages[i]}
          alt=""
          draggable={false}
          className="block h-full w-full select-none bg-white"
        />
      ) : (
        <div className="h-full w-full animate-pulse bg-neutral-200" />
      )
    ) : null;

  const slot = (i: number, side: "left" | "right" | "single") => (
    <div
      className="absolute top-0 h-full"
      style={{
        width: pageW,
        left: side === "right" ? pageW : 0,
        boxShadow: i >= 0 && i < total ? "0 10px 30px rgba(0,0,0,0.45)" : undefined,
      }}
    >
      {pageImg(i)}
    </div>
  );

  // Static pages under the turning leaf, and the leaf itself.
  let layers: React.ReactNode;
  if (twoUp) {
    const L = current;
    if (!flip) {
      layers = (
        <>
          {slot(L, "left")}
          {slot(L + 1, "right")}
        </>
      );
    } else if (flip.dir === "next") {
      layers = (
        <>
          {slot(L, "left")}
          {slot(L + 3, "right")}
          <Leaf
            left={pageW}
            width={pageW}
            origin="left"
            anim="am-flip-next"
            front={pageImg(L + 1)}
            back={pageImg(L + 2)}
          />
        </>
      );
    } else {
      layers = (
        <>
          {slot(L - 2, "left")}
          {slot(L + 1, "right")}
          <Leaf
            left={0}
            width={pageW}
            origin="right"
            anim="am-flip-prev"
            front={pageImg(L)}
            back={pageImg(L - 1)}
          />
        </>
      );
    }
  } else if (!flip) {
    layers = slot(current, "single");
  } else if (flip.dir === "next") {
    layers = (
      <>
        {slot(flip.to, "single")}
        <Leaf
          left={0}
          width={pageW}
          origin="left"
          anim="am-flip-next"
          front={pageImg(flip.from)}
          back={null}
        />
      </>
    );
  } else {
    layers = (
      <>
        {slot(flip.from, "single")}
        <Leaf
          left={0}
          width={pageW}
          origin="left"
          anim="am-flip-back-in"
          front={pageImg(flip.to)}
          back={null}
        />
      </>
    );
  }

  const bookW = twoUp ? pageW * 2 : pageW;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] flex flex-col bg-[#0b0b0b]/95 backdrop-blur-sm"
      style={{
        height: "100dvh",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
      role="dialog"
      aria-modal="true"
      dir="ltr"
      onContextMenu={(e) => e.preventDefault()}
    >
      <style>{`
        @keyframes am-flip-next { from { transform: rotateY(0deg); } to { transform: rotateY(-180deg); } }
        @keyframes am-flip-prev { from { transform: rotateY(0deg); } to { transform: rotateY(180deg); } }
        @keyframes am-flip-back-in { from { transform: rotateY(-180deg); } to { transform: rotateY(0deg); } }
      `}</style>

      <div className="flex h-11 shrink-0 items-center justify-between gap-2 px-2 sm:px-4 text-[#d8b45a]">
        <span className="min-w-0 truncate font-mono text-[10px] sm:text-[11px] uppercase tracking-widest">
          {label}
        </span>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <ToolbarButton
            label={t("paper.pdfZoomOut")}
            disabled={zoomIdx === 0}
            onClick={() => setZoomIdx((z) => Math.max(z - 1, 0))}
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M8 11h6M20 20l-4-4" />
          </ToolbarButton>
          <ToolbarButton
            label={t("paper.pdfZoomIn")}
            disabled={zoomIdx === ZOOMS.length - 1}
            onClick={() => setZoomIdx((z) => Math.min(z + 1, ZOOMS.length - 1))}
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M8 11h6M11 8v6M20 20l-4-4" />
          </ToolbarButton>
          <ToolbarButton label={t("paper.pdfPrev")} disabled={!canPrev} onClick={() => go("prev")}>
            <path d="M15 18l-6-6 6-6" />
          </ToolbarButton>
          <ToolbarButton label={t("paper.pdfNext")} disabled={!canNext} onClick={() => go("next")}>
            <path d="M9 18l6-6-6-6" />
          </ToolbarButton>
          {canFull && (
            <ToolbarButton label={t("paper.pdfFullscreen")} onClick={toggleFull}>
              {isFull ? (
                <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
              ) : (
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              )}
            </ToolbarButton>
          )}
          <ToolbarButton label={t("paper.pdfClose")} onClick={onClose}>
            <path d="M6 6l12 12M18 6L6 18" />
          </ToolbarButton>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`relative min-h-0 flex-1 ${zoomed ? "overflow-auto overscroll-contain" : "overflow-hidden flex items-center justify-center"}`}
        style={{ WebkitOverflowScrolling: "touch" }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !zoomed) onClose();
        }}
        onTouchStart={(e) => {
          touchX.current = zoomed || e.touches.length > 1 ? null : (e.touches[0]?.clientX ?? null);
        }}
        onTouchEnd={(e) => {
          const start = touchX.current;
          touchX.current = null;
          const end = e.changedTouches[0]?.clientX;
          if (start == null || end == null) return;
          if (Math.abs(end - start) > 40) swipedAt.current = Date.now();
          if (end - start < -40) go("next");
          else if (end - start > 40) go("prev");
        }}
      >
        <div
          className={`relative ${zoomed ? "mx-auto my-2" : ""} ${zoomed ? "cursor-zoom-out" : "cursor-pointer"}`}
          style={{
            width: bookW,
            height: pageH,
            perspective: pageW * 4,
            ...(zoomed ? { minWidth: bookW } : {}),
          }}
          onClick={(e) => {
            // The browser also sends a click at the end of a swipe: ignore it.
            if (Date.now() - swipedAt.current < 500) return;
            // One tap turns the page, a double tap zooms: wait briefly to tell them apart.
            const now = Date.now();
            const doubleTap = now - lastTap.current < 280;
            lastTap.current = now;
            if (tapTimer.current) {
              window.clearTimeout(tapTimer.current);
              tapTimer.current = null;
            }
            if (doubleTap) {
              lastTap.current = 0;
              toggleZoom();
              return;
            }
            if (zoomed) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const next = e.clientX - rect.left > rect.width / 2;
            tapTimer.current = window.setTimeout(() => {
              tapTimer.current = null;
              go(next ? "next" : "prev");
            }, 280);
          }}
        >
          {layers}
          {twoUp && (
            <div
              className="pointer-events-none absolute top-0 h-full"
              style={{
                left: pageW - 18,
                width: 36,
                background:
                  "linear-gradient(to right, rgba(0,0,0,0) 0%, rgba(0,0,0,0.18) 45%, rgba(0,0,0,0.28) 50%, rgba(0,0,0,0.18) 55%, rgba(0,0,0,0) 100%)",
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Leaf({
  left,
  width,
  origin,
  anim,
  front,
  back,
}: {
  left: number;
  width: number;
  origin: "left" | "right";
  anim: string;
  front: React.ReactNode;
  back: React.ReactNode;
}) {
  return (
    <div
      className="absolute top-0 h-full"
      style={{
        left,
        width,
        transformStyle: "preserve-3d",
        transformOrigin: `${origin} center`,
        animation: `${anim} ${FLIP_MS}ms cubic-bezier(0.645, 0.045, 0.355, 1) forwards`,
        zIndex: 5,
      }}
    >
      <div
        className="absolute inset-0"
        style={{ backfaceVisibility: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}
      >
        {front}
      </div>
      <div
        className="absolute inset-0"
        style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
      >
        {back}
      </div>
    </div>
  );
}

function ToolbarButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent"
    >
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}
