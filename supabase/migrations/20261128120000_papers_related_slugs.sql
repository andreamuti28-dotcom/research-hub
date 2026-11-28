-- Related papers, edited from the admin and shown at the bottom of each paper page.
alter table public.papers add column if not exists related_slugs text[] not null default '{}';
