-- Team-managed architectural surface brands.
--
-- The brands that shipped with the website stay in code. A row here adds a new
-- brand (its own page, menu entry and catalogue slot) or corrects a built-in
-- one, so the team can publish a brand without a redeploy.

create table if not exists public.catalogue_brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  producer text not null default '',
  group_slug text not null default 'porcelain'
    check (group_slug in ('sintered-stone', 'porcelain', 'quartz')),
  category text not null default '',
  summary text not null default '',
  applications text[] not null default '{}'::text[],
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 100,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists catalogue_brands_status_order
  on public.catalogue_brands (status, sort_order);

alter table public.catalogue_brands enable row level security;

create policy "public reads published brands" on public.catalogue_brands
  for select to anon, authenticated using (status = 'published');

create policy "editors manage brands" on public.catalogue_brands
  for all to authenticated
  using (private.has_media_role(array['administrator', 'content_editor']::public.media_team_role[]))
  with check (private.has_media_role(array['administrator', 'content_editor']::public.media_team_role[]));
