import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import {
  DEFAULT_LANG,
  isLocalizablePath,
  isTranslatedPath,
  localizePath,
  splitLangPath,
} from "./lib/locale";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m as { default?: ServerEntry }).default ?? (m as unknown as ServerEntry),
    );
  }
  return serverEntryPromise;
}

function brandedErrorResponse(): Response {
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isCatastrophicSsrErrorBody(body: string, responseStatus: number): boolean {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch {
    return false;
  }

  if (!payload || Array.isArray(payload) || typeof payload !== "object") {
    return false;
  }

  const fields = payload as Record<string, unknown>;
  const expectedKeys = new Set(["message", "status", "unhandled"]);
  if (!Object.keys(fields).every((key) => expectedKeys.has(key))) {
    return false;
  }

  return (
    fields.unhandled === true &&
    fields.message === "HTTPError" &&
    (fields.status === undefined || fields.status === responseStatus)
  );
}

// A client that navigates away / cancels an in-flight request aborts the
// connection. srvx surfaces that as an AbortError and h3 turns it into a 500,
// but it is not an application error: never log it or render the error page.
function isClientAbort(error: unknown): boolean {
  if (!error) return false;
  const err = error as { name?: unknown; message?: unknown; cause?: unknown };
  if (err.name === "AbortError") return true;
  if (typeof err.message === "string" && /\baborted\b/i.test(err.message)) return true;
  return err.cause ? isClientAbort(err.cause) : false;
}

const clientAbortResponse = () => new Response(null, { status: 499 });

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  response: Response,
  request: Request,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isCatastrophicSsrErrorBody(body, response.status)) {
    return response;
  }

  const captured = consumeLastCapturedError();
  if (request.signal.aborted || isClientAbort(captured)) {
    return clientAbortResponse();
  }

  console.error(captured ?? new Error(`h3 swallowed SSR error: ${body}`));
  return brandedErrorResponse();
}

const CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  // Inline hydration/theme bootstrap scripts require 'unsafe-inline'.
  // 'unsafe-eval' and the https: wildcard are removed: no third-party scripts.
  "script-src 'self' 'unsafe-inline'",
  "connect-src 'self' https: wss:",
  "worker-src 'self' blob:",
  "upgrade-insecure-requests",
].join("; ");

// Returns the explicit client-facing protocol when known.
// Behind proxies without x-forwarded-proto the inbound URL can be http even
// though the client spoke https, so "unknown" must NOT be treated as http.
function explicitProto(request: Request): "https" | "http" | null {
  const forwarded = request.headers.get("x-forwarded-proto");
  if (forwarded) {
    const value = forwarded.split(",")[0]?.trim().toLowerCase();
    if (value === "https" || value === "http") return value;
  }
  return null;
}

function isLocalHost(request: Request): boolean {
  const host = new URL(request.url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
}

function shouldSendHsts(request: Request): boolean {
  if (isLocalHost(request)) return false;
  return explicitProto(request) !== "http";
}

// HSTS preload requires plain HTTP to 301 to HTTPS and to NOT send an HSTS
// header over HTTP.
function httpToHttpsRedirect(request: Request): Response | null {
  if (explicitProto(request) !== "http" || isLocalHost(request)) return null;
  const url = new URL(request.url);
  url.protocol = "https:";
  url.port = "";
  return new Response(null, {
    status: 301,
    headers: { location: url.toString() },
  });
}

// Canonical host: every page, sitemap and og:url uses https://www.andreamuti.com,
// so the bare domain permanently redirects there (path and query preserved).
const APEX_HOST = "andreamuti.com";
const CANONICAL_HOST = "www.andreamuti.com";

function apexToWwwRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.hostname !== APEX_HOST) return null;
  url.hostname = CANONICAL_HOST;
  url.protocol = "https:";
  url.port = "";
  return new Response(null, { status: 301, headers: { location: url.toString() } });
}

// Language prefixes: /it/x is the Italian page at /x, /en is /en/, and pages
// that never carry a prefix (admin, API, files) lose it.
function languagePathRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  const { lang, pathname, prefixed } = splitLangPath(url.pathname);
  if (!prefixed) return null;
  let target: string | null = null;
  if (lang === DEFAULT_LANG) target = pathname;
  else if (url.pathname === `/${lang}`) target = `/${lang}/`;
  else if (!isLocalizablePath(pathname)) target = pathname;
  if (target === null) return null;
  url.pathname = target;
  return new Response(null, { status: 301, headers: { location: url.toString() } });
}

// Papers whose address changed: the old address keeps working with a
// permanent redirect, in every language.
const RENAMED_PAPER_SLUGS: Record<string, string> = {
  "optimal-hedging-ratio-grach": "optimal-hedging-ratio-garch",
};

function renamedPaperRedirect(request: Request): Response | null {
  const url = new URL(request.url);
  // PDFs moved with their paper (/pdf/<slug>/<lang>.pdf).
  const pdf = /^\/pdf\/([^/]+)\/(.+)$/.exec(url.pathname);
  const pdfTarget = pdf ? RENAMED_PAPER_SLUGS[pdf[1]] : undefined;
  if (pdf && pdfTarget) {
    url.pathname = `/pdf/${pdfTarget}/${pdf[2]}`;
    return new Response(null, { status: 301, headers: { location: url.toString() } });
  }
  const { lang, pathname } = splitLangPath(url.pathname);
  const m = /^\/paper\/([^/]+)\/?$/.exec(pathname);
  const next = m ? RENAMED_PAPER_SLUGS[m[1]] : undefined;
  if (!next) return null;
  url.pathname = localizePath(`/paper/${next}`, lang);
  return new Response(null, { status: 301, headers: { location: url.toString() } });
}

// Local development (vite dev) evaluates strings for HMR, so the strict CSP and
// framing rules are not applied there.
function isEditorPreview(request: Request): boolean {
  return isLocalHost(request);
}

function withSecurityHeaders(response: Response, request: Request): Response {
  const headers = new Headers(response.headers);
  const contentType = headers.get("content-type") ?? "";
  const isDocument = contentType.includes("text/html");
  const preview = isEditorPreview(request);

  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (preview) {
    headers.delete("X-Frame-Options");
    headers.delete("Content-Security-Policy");
  } else {
    headers.set("X-Frame-Options", "SAMEORIGIN");
  }
  if (shouldSendHsts(request)) {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  } else {
    headers.delete("Strict-Transport-Security");
  }
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isDocument) {
    const { lang, pathname } = splitLangPath(new URL(request.url).pathname);
    headers.set("Content-Language", isTranslatedPath(pathname) ? lang : DEFAULT_LANG);
  }
  if (isDocument && !preview) headers.set("Content-Security-Policy", CSP);

  // Belt-and-braces: admin surfaces must never be indexed.
  if (new URL(request.url).pathname.startsWith("/admin")) {
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    headers.set("Cache-Control", "no-store");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Visitor country (and region, e.g. CH-TI) from Cloudflare, set on <html data-visitor-geo>
// so the client can pick a default language. Nothing is stored.
declare const HTMLRewriter:
  | (new () => {
      on(
        selector: string,
        handler: { element(el: { setAttribute(name: string, value: string): void }): void },
      ): { transform(res: Response): Response };
    })
  | undefined;

function withVisitorGeo(response: Response, request: Request): Response {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html") || typeof HTMLRewriter === "undefined") return response;
  const cf = (request as Request & { cf?: { country?: string; regionCode?: string } }).cf;
  const country = (cf?.country ?? request.headers.get("cf-ipcountry") ?? "").replace(
    /[^A-Za-z0-9]/g,
    "",
  );
  const region = (cf?.regionCode ?? "").replace(/[^A-Za-z0-9]/g, "");
  if (!country) return response;
  const value = region ? `${country}-${region}` : country;
  return new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("data-visitor-geo", value);
      },
    })
    .transform(response);
}

type ScheduledCtx = { waitUntil(promise: Promise<unknown>): void };

export default {
  // Cron trigger (see wrangler.jsonc): every morning, after the report sync,
  // translate the new report into all site languages before anyone visits.
  async scheduled(_controller: unknown, _env: unknown, ctx: ScheduledCtx) {
    ctx.waitUntil(
      import("./lib/report-pretranslate.server")
        .then((m) => m.pretranslateCurrentReport())
        .then((status) => console.log("[report-pretranslate]", JSON.stringify(status)))
        .catch((err) => console.error("[report-pretranslate] failed", err)),
    );
  },

  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const redirect =
        httpToHttpsRedirect(request) ??
        apexToWwwRedirect(request) ??
        languagePathRedirect(request) ??
        renamedPaperRedirect(request);
      if (redirect) return redirect;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return withSecurityHeaders(
        withVisitorGeo(await normalizeCatastrophicSsrResponse(response, request), request),
        request,
      );
    } catch (error) {
      if (isClientAbort(error) || request.signal.aborted) {
        return clientAbortResponse();
      }
      console.error(error);
      return withSecurityHeaders(brandedErrorResponse(), request);
    }
  },
};
