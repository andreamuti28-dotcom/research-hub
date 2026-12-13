// The groups of Italian texts each page translates. Components pass them to
// useTranslated and the route loaders read the same groups ahead of time
// (primeTranslations), so both ask for exactly the same translation queries.

import type { SiteSettings } from "@/lib/site-settings.functions";
import { dashboardPath } from "@/lib/dashboard-registry";

type PaperLike = { title: string; abstract: string };
type DashboardLike = {
  id: string;
  component_key: string;
  title: string;
  description: string | null;
};

export const paperRowTexts = (p: PaperLike | undefined | null): string[] => [
  p?.title ?? "",
  p?.abstract ?? "",
];

export const homeHeroTexts = (s: SiteSettings): string[] => [
  s.homeMarketDisclaimer,
  s.heroKicker,
  s.heroTitle,
  s.heroIntro,
];

export const dashboardLabelTexts = (items: Array<Pick<DashboardLike, "title" | "description">>) =>
  items.flatMap((d) => [d.title, d.description ?? ""]);

/** Dashboards that have a page, in the home order: featured first. */
export function routableDashboards<T extends DashboardLike>(dashboards: T[]): T[] {
  return dashboards.filter((d) => dashboardPath(d.component_key));
}

/** The three dashboards listed beside the compound-interest widget in the home. */
export function pickHomeDashboards<T extends DashboardLike>(dashboards: T[], s: SiteSettings): T[] {
  const routable = routableDashboards(dashboards);
  const featured = s.featuredDashboardIds
    .map((id) => routable.find((d) => d.id === id))
    .filter((d): d is T => Boolean(d));
  return [...featured, ...routable.filter((d) => !featured.includes(d))]
    .filter((d) => d.component_key !== "interesse-composto")
    .slice(0, 3);
}

export function aboutBaseLabels(s: SiteSettings): string[] {
  return [
    s.aboutBio,
    s.aboutRole,
    s.aboutKicker,
    s.aboutEducationLabel,
    s.aboutLanguagesLabel,
    s.aboutCertificationsLabel,
  ];
}

export function aboutTexts(s: SiteSettings): string[] {
  const panelFlat = [
    ...s.aboutEducation.flatMap((e) => [e.name, e.detail ?? "", e.description ?? ""]),
    ...s.aboutLanguages.flatMap((l) => [l.name, "", l.description ?? ""]),
    ...s.aboutCertifications.flatMap((c) => [c.name, "", c.description ?? ""]),
  ];
  return [...aboutBaseLabels(s), ...panelFlat];
}
