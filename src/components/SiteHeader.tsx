import { Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/hooks/use-site-settings";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useT } from "@/lib/i18n";

const NAV_LINK =
  "relative py-1 text-brand-muted hover:text-brand-fg transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100";
const NAV_ACTIVE = "text-brand-fg after:scale-x-100";

export function SiteHeader() {
  const { name, headerBg } = useSiteSettings();
  const t = useT();
  return (
    <nav
      className="sticky top-0 z-50 bg-brand text-brand-fg border-b border-brand-line"
      style={headerBg ? { backgroundColor: headerBg } : undefined}
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-1.5 sm:py-0 sm:h-[60px] flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3">
        <Link
          to="/"
          className="order-1 h-11 sm:h-auto flex items-center font-editorial text-lg sm:text-xl font-semibold truncate min-w-0 text-brand-fg hover:text-gold transition-colors"
        >
          {name}
        </Link>
        {/* On phones the links get their own row, so name and links never squeeze each other. */}
        <div className="order-3 sm:order-2 w-full sm:w-auto sm:ml-auto flex gap-5 sm:gap-7 items-center text-[13.5px] sm:text-sm font-display overflow-x-auto whitespace-nowrap pb-1.5 sm:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            to="/"
            className={NAV_LINK}
            activeProps={{ className: NAV_ACTIVE }}
            activeOptions={{ exact: true }}
          >
            {t("nav.home")}
          </Link>
          <Link to="/archivio" className={NAV_LINK} activeProps={{ className: NAV_ACTIVE }}>
            {t("nav.archive")}
          </Link>
          <Link to="/about" className={NAV_LINK} activeProps={{ className: NAV_ACTIVE }}>
            {t("nav.aboutPage")}
          </Link>
        </div>
        <div className="order-2 sm:order-3 flex shrink-0 items-center gap-1.5 sm:gap-2 sm:ml-4">
          <LanguageToggle onBrand />
          <ThemeToggle onBrand />
        </div>
      </div>
    </nav>
  );
}
