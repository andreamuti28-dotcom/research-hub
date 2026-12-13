-- SEO clean-up (13/12/2026).
-- 1. The GARCH paper address had a typo ("grach"). The old address keeps
--    working with a 301 from the Worker (src/server.ts).
update public.papers
set slug = 'optimal-hedging-ratio-garch',
    pdf_urls = (
      select coalesce(jsonb_object_agg(key, replace(value #>> '{}', '/optimal-hedging-ratio-grach/', '/optimal-hedging-ratio-garch/')), '{}'::jsonb)
      from jsonb_each(pdf_urls)
    )
where slug = 'optimal-hedging-ratio-grach';

update public.papers
set related_slugs = array_replace(related_slugs, 'optimal-hedging-ratio-grach', 'optimal-hedging-ratio-garch')
where 'optimal-hedging-ratio-grach' = any(related_slugs);

-- 2. Profile links: LinkedIn without tracking parameters, and the Forbes
--    Italia Next Leaders author page (all articles) instead of a single article.
update public.site_settings
set linkedin_url = 'https://www.linkedin.com/in/andrea-muti-24416b2a1',
    forbes_url = 'https://nextleaders.forbes.it/autori/andrea-muti'
where singleton = true;
