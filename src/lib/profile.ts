import { HREFLANG, LANGUAGES, SITE_URL, type Lang } from "@/lib/locale";

// Who the site is about, as structured data. Search engines and AI assistants
// use it to tell this Andrea Muti apart from people with the same name.

export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const LINKEDIN_URL = "https://www.linkedin.com/in/andrea-muti-24416b2a1";
export const FORBES_AUTHOR_URL = "https://nextleaders.forbes.it/autori/andrea-muti";

const JOB_TITLE: Record<Lang, string> = {
  it: "Ricercatore indipendente in finanza",
  en: "Independent finance researcher",
  es: "Investigador independiente en finanzas",
  de: "Unabhängiger Finanzforscher",
  fr: "Chercheur indépendant en finance",
  zh: "独立金融研究者",
  ru: "Независимый исследователь в области финансов",
  ar: "باحث مستقل في التمويل",
  hi: "स्वतंत्र वित्त शोधकर्ता",
};

/** Remove tracking parameters from a profile link. */
export function cleanProfileUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    u.search = "";
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

export function personJsonLd(
  lang: Lang,
  opts: { image?: string | null; linkedin?: string | null },
) {
  const linkedin = cleanProfileUrl(opts.linkedin) ?? LINKEDIN_URL;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": PERSON_ID,
    name: "Andrea Muti",
    givenName: "Andrea",
    familyName: "Muti",
    url: `${SITE_URL}/about`,
    ...(opts.image ? { image: opts.image } : {}),
    jobTitle: JOB_TITLE[lang],
    nationality: { "@type": "Country", name: "Italy" },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Università degli Studi di Milano-Bicocca",
      url: "https://www.unimib.it",
    },
    affiliation: [
      {
        "@type": "CollegeOrUniversity",
        name: "Università degli Studi di Milano-Bicocca",
        url: "https://www.unimib.it",
      },
      {
        "@type": "CollegeOrUniversity",
        name: "Universidad de León",
        url: "https://www.unileon.es",
      },
    ],
    memberOf: { "@type": "Organization", name: "Starting Finance Club Bicocca" },
    knowsAbout: [
      "Risk management",
      "Derivatives pricing",
      "Asset-liability management",
      "Financial econometrics",
      "Quantitative finance",
      "Portfolio management",
      "Inflation-linked securities",
      "Foreign exchange risk",
    ],
    knowsLanguage: ["it", "en", "es", "de"],
    sameAs: [linkedin, FORBES_AUTHOR_URL],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: "Andrea Muti",
    url: `${SITE_URL}/`,
    inLanguage: LANGUAGES.map((l) => HREFLANG[l]),
    publisher: { "@id": PERSON_ID },
    author: { "@id": PERSON_ID },
  };
}
