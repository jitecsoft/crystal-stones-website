-- Versioned manufacturer catalogues for architectural surface brands.
-- Uploading a new PDF archives the previous catalogue and marks its items
-- discontinued; nothing is deleted, so historical items remain queryable.

create table if not exists public.brand_catalogues (
  id uuid primary key default gen_random_uuid(),
  brand_slug text not null,
  version_label text not null,
  notes text not null default '',
  pdf_path text not null,
  status text not null default 'active' check (status in ('active', 'archived')),
  published_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create unique index if not exists one_active_catalogue_per_brand
  on public.brand_catalogues (brand_slug) where status = 'active';

create table if not exists public.brand_catalogue_items (
  id uuid primary key default gen_random_uuid(),
  catalogue_id uuid not null references public.brand_catalogues(id) on delete cascade,
  brand_slug text not null,
  name text not null,
  slug text not null,
  collection text not null default '',
  details jsonb not null default '{}'::jsonb,
  status text not null default 'current' check (status in ('current', 'discontinued')),
  created_at timestamptz not null default now()
);

create index if not exists brand_catalogue_items_brand_status
  on public.brand_catalogue_items (brand_slug, status);

alter table public.brand_catalogues enable row level security;
alter table public.brand_catalogue_items enable row level security;

create policy "public reads brand catalogues" on public.brand_catalogues
  for select to anon, authenticated using (true);
create policy "editors manage brand catalogues" on public.brand_catalogues
  for all to authenticated
  using (private.has_media_role(array['administrator','content_editor']::public.media_team_role[]))
  with check (private.has_media_role(array['administrator','content_editor']::public.media_team_role[]));

create policy "public reads brand catalogue items" on public.brand_catalogue_items
  for select to anon, authenticated using (true);
create policy "editors manage brand catalogue items" on public.brand_catalogue_items
  for all to authenticated
  using (private.has_media_role(array['administrator','content_editor']::public.media_team_role[]))
  with check (private.has_media_role(array['administrator','content_editor']::public.media_team_role[]));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('brand-catalogues', 'brand-catalogues', true, 52428800, array['application/pdf'])
on conflict (id) do nothing;

create policy "public reads brand catalogue files" on storage.objects
  for select to anon, authenticated using (bucket_id = 'brand-catalogues');
create policy "editors upload brand catalogue files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'brand-catalogues' and private.has_media_role(array['administrator','content_editor']::public.media_team_role[]));
create policy "editors delete brand catalogue files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'brand-catalogues' and private.has_media_role(array['administrator','content_editor']::public.media_team_role[]));

create or replace function public.archive_brand_catalogue(p_brand_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.brand_catalogues set status = 'archived'
    where brand_slug = p_brand_slug and status = 'active';
  update public.brand_catalogue_items set status = 'discontinued'
    where brand_slug = p_brand_slug and status = 'current';
end;
$$;

grant execute on function public.archive_brand_catalogue(text) to authenticated;
