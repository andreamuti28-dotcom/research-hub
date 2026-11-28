import { useState } from "react";
import { useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { PaperLanguage } from "@/data/papers";

export interface PaperFormValues {
  slug: string;
  title: string;
  abstract: string;
  content: string;
  tags: string[];
  pdfUrl: string;
  /** PDF per lingua: { it: url, en: url, ... }. Ha la precedenza su pdfUrl nel sito pubblico. */
  pdfUrls: Record<string, string>;
  /** Slug dei paper collegati, mostrati in fondo alla pagina pubblica. */
  relatedSlugs: string[];
  publishedDate: string;
  publishAt: string; // datetime-local value, may be ""
  isPublished: boolean;
  language: PaperLanguage;
}

export const emptyPaperForm: PaperFormValues = {
  slug: "",
  title: "",
  abstract: "",
  content: "",
  tags: [],
  pdfUrl: "",
  pdfUrls: {},
  relatedSlugs: [],
  publishedDate: new Date().toISOString().slice(0, 10),
  publishAt: "",
  isPublished: true,
  language: "it",
};

export const PDF_LANGS: Array<{ code: string; label: string }> = [
  { code: "it", label: "Italiano" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "fr", label: "Français" },
  { code: "es", label: "Español" },
  { code: "zh", label: "中文" },
  { code: "ru", label: "Русский" },
  { code: "ar", label: "العربية" },
  { code: "hi", label: "हिन्दी" },
];

export function PaperForm({
  initial,
  submitLabel,
  onSubmit,
  pending,
  error,
}: {
  initial: PaperFormValues;
  submitLabel: string;
  onSubmit: (values: PaperFormValues) => void;
  pending: boolean;
  error: string | null;
}) {
  const [values, setValues] = useState<PaperFormValues>(initial);
  const [tagsInput, setTagsInput] = useState(initial.tags.join(", "));
  const [relatedInput, setRelatedInput] = useState(initial.relatedSlugs.join(", "));
  const [uploading, setUploading] = useState(false);
  const [langUploading, setLangUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const navigate = useNavigate();

  const uploadPdf = async (file: File): Promise<string | null> => {
    if (file.type !== "application/pdf") {
      setUploadError("Solo file PDF sono accettati.");
      return null;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError("Il file supera i 25 MB.");
      return null;
    }
    setUploadError(null);
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80)}`;
    const { error: upErr } = await supabase.storage
      .from("papers")
      .upload(path, file, { contentType: "application/pdf", upsert: false });
    if (upErr) {
      setUploadError(upErr.message);
      return null;
    }
    return supabase.storage.from("papers").getPublicUrl(path).data.publicUrl;
  };

  const handleLangUpload = async (lang: string, file: File) => {
    setLangUploading(lang);
    const url = await uploadPdf(file);
    if (url) setValues((v) => ({ ...v, pdfUrls: { ...v.pdfUrls, [lang]: url } }));
    setLangUploading(null);
  };

  const setLangUrl = (lang: string, url: string) =>
    setValues((v) => {
      const next = { ...v.pdfUrls };
      if (url.trim()) next[lang] = url.trim();
      else delete next[lang];
      return { ...v, pdfUrls: next };
    });

  const handleFileUpload = async (file: File) => {
    if (file.type !== "application/pdf") {
      setUploadError("Solo file PDF sono accettati.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError("Il file supera i 25 MB.");
      return;
    }
    setUploadError(null);
    setUploading(true);
    const ext = "pdf";
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80)}`;
    const { error: upErr } = await supabase.storage
      .from("papers")
      .upload(path, file, { contentType: "application/pdf", upsert: false });
    if (upErr) {
      setUploadError(upErr.message);
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("papers").getPublicUrl(path);
    update("pdfUrl", data.publicUrl);
    setUploading(false);
    void ext;
  };

  const update = <K extends keyof PaperFormValues>(
    key: K,
    value: PaperFormValues[K],
  ) => setValues((v) => ({ ...v, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const relatedSlugs = relatedInput
      .split(/[,\s]+/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    onSubmit({ ...values, tags, relatedSlugs });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      <Field label="Titolo">
        <input
          required
          maxLength={300}
          value={values.title}
          onChange={(e) => {
            update("title", e.target.value);
            if (!values.slug) {
              update(
                "slug",
                e.target.value
                  .toLowerCase()
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-+|-+$/g, "")
                  .slice(0, 120),
              );
            }
          }}
          className={inputCls}
        />
      </Field>

      <div className="grid md:grid-cols-2 gap-6">
        <Field label="Slug (URL)">
          <input
            required
            pattern="[a-z0-9-]+"
            maxLength={120}
            value={values.slug}
            onChange={(e) => update("slug", e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label="Data di pubblicazione">
          <input
            type="date"
            required
            value={values.publishedDate}
            onChange={(e) => update("publishedDate", e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>

      <Field label="Abstract">
        <textarea
          required
          maxLength={1000}
          rows={3}
          value={values.abstract}
          onChange={(e) => update("abstract", e.target.value)}
          className={inputCls}
        />
      </Field>

      <Field label="Contenuto (separa i paragrafi con righe vuote)">
        <textarea
          rows={14}
          maxLength={100_000}
          value={values.content}
          onChange={(e) => update("content", e.target.value)}
          className={`${inputCls} font-serif text-base leading-relaxed`}
        />
      </Field>

      <div className="grid md:grid-cols-2 gap-6">
        <Field label="Tag (separati da virgola)">
          <input
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="AI, Etica, Infrastrutture"
            className={inputCls}
          />
        </Field>
        <Field label="PDF generico (opzionale, usato solo se manca il PDF per lingua)">
          <div className="space-y-2">
            <input
              type="file"
              accept="application/pdf"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleFileUpload(f);
                e.target.value = "";
              }}
              className="block w-full text-xs text-surface-dark-foreground/70 file:mr-3 file:px-3 file:py-2 file:border-0 file:bg-background file:text-foreground file:font-display file:text-[10px] file:font-bold file:uppercase file:tracking-wider file:cursor-pointer hover:file:bg-primary"
            />
            {uploading && (
              <p className="font-mono text-[10px] uppercase tracking-widest text-surface-dark-foreground/60">
                Caricamento in corso…
              </p>
            )}
            {uploadError && (
              <p className="font-mono text-[10px] text-destructive">{uploadError}</p>
            )}
            {values.pdfUrl && !uploading && (
              <div className="flex items-center gap-3 text-[10px] font-mono">
                <span className="text-primary truncate">📄 PDF caricato</span>
                <button
                  type="button"
                  onClick={() => update("pdfUrl", "")}
                  className="text-surface-dark-foreground/60 hover:text-destructive uppercase tracking-widest"
                >
                  Rimuovi
                </button>
              </div>
            )}
          </div>
        </Field>
      </div>


      <div className="border border-surface-dark-muted p-4 space-y-3">
        <span className="block font-mono text-[10px] uppercase tracking-widest text-surface-dark-foreground/60">
          PDF per lingua (il sito mostra il PDF nella lingua del visitatore, altrimenti inglese, poi italiano)
        </span>
        {PDF_LANGS.map(({ code, label }) => (
          <div key={code} className="grid grid-cols-[5.5rem_1fr_auto] gap-3 items-center">
            <span className="font-mono text-[11px] text-surface-dark-foreground/80">
              {code.toUpperCase()} · {label}
            </span>
            <input
              value={values.pdfUrls[code] ?? ""}
              onChange={(e) => setLangUrl(code, e.target.value)}
              placeholder={`/pdf/${values.slug || "slug"}/${code}.pdf oppure URL completo`}
              className={`${inputCls} py-1.5 text-xs`}
            />
            <div className="flex items-center gap-2">
              <label className="cursor-pointer font-display text-[10px] font-bold uppercase tracking-wider px-2 py-1.5 bg-background text-foreground hover:bg-primary">
                {langUploading === code ? "…" : "Carica"}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={langUploading !== null}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleLangUpload(code, f);
                    e.target.value = "";
                  }}
                />
              </label>
              {values.pdfUrls[code] && (
                <a
                  href={values.pdfUrls[code]}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[10px] uppercase tracking-widest text-primary"
                >
                  Apri
                </a>
              )}
            </div>
          </div>
        ))}
        {uploadError && <p className="font-mono text-[10px] text-destructive">{uploadError}</p>}
      </div>

      <Field label="Paper collegati (slug separati da virgola, compaiono in fondo alla pagina solo se già pubblicati)">
        <input
          value={relatedInput}
          onChange={(e) => setRelatedInput(e.target.value)}
          placeholder="quanto-option-pricing-hedging-inflattivo-cross-currencies, snb-tassi-negativi"
          className={inputCls}
        />
      </Field>

      <Field label="Lingua del paper">
        <select
          value={values.language}
          onChange={(e) => update("language", e.target.value as PaperLanguage)}
          className={inputCls}
        >
          <option value="it">Italiano</option>
          <option value="en">Inglese</option>
          <option value="both">Italiano + Inglese</option>
        </select>
      </Field>

      <label className="flex items-center gap-3 font-display text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={values.isPublished}
          onChange={(e) => update("isPublished", e.target.checked)}
          className="size-4 accent-primary"
        />
        Pubblicato (visibile sul sito pubblico)
      </label>

      {!values.isPublished && (
        <Field label="Pubblica automaticamente il (data e ora, opzionale)">
          <input
            type="datetime-local"
            value={values.publishAt}
            onChange={(e) => update("publishAt", e.target.value)}
            className={inputCls}
          />
          <span className="block mt-1 font-mono text-[10px] text-surface-dark-foreground/60 uppercase tracking-widest">
            Il paper diventerà pubblico automaticamente all'ora indicata (controllo ogni 5 minuti).
          </span>
        </Field>
      )}

      {error && (
        <div className="border border-destructive/40 bg-destructive/10 text-destructive px-4 py-3 text-sm font-display">
          {error}
        </div>
      )}

      <div className="flex gap-3 pt-4 border-t border-surface-dark-muted">
        <button
          type="submit"
          disabled={pending}
          className="px-5 py-2.5 bg-background text-foreground font-display text-[11px] font-bold uppercase tracking-wider hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
        >
          {pending ? "Salvataggio…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={() => navigate({ to: "/admin" })}
          className="px-5 py-2.5 border border-surface-dark-muted font-display text-[11px] font-bold uppercase tracking-wider hover:border-background hover:text-background transition-colors"
        >
          Annulla
        </button>
        <Link
          to="/admin"
          className="ml-auto font-mono text-[10px] uppercase tracking-widest text-surface-dark-foreground/60 hover:text-background self-center"
        >
          ← Dashboard
        </Link>
      </div>
    </form>
  );
}

const inputCls =
  "w-full bg-surface-dark border border-surface-dark-muted px-4 py-2.5 text-sm text-background font-display focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-surface-dark-foreground/40";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block font-mono text-[10px] uppercase tracking-widest text-surface-dark-foreground/60 mb-2">
        {label}
      </span>
      {children}
    </label>
  );
}
