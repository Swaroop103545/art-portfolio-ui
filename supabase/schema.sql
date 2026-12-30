-- =============================================================================
-- The Graphite Atelier — Supabase Database & Storage Setup
-- Paste this entire file into: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- =============================================================================

-- 1. Artworks table
create table if not exists public.artworks (
  id bigint generated always as identity primary key,
  ch integer not null unique,
  plate text not null default '01',
  title text not null,
  category text not null default 'Sketch',
  medium text not null default 'Graphite pencil on sketch paper',
  date text not null default '',
  image_url text not null,
  storage_path text,
  story text not null default '',
  scatter_x double precision not null default 4,
  scatter_y double precision not null default 5,
  scatter_rot double precision not null default 0,
  scatter_z integer not null default 1,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists artworks_sort_order_idx
  on public.artworks (sort_order asc, created_at desc);

-- 2. Enable Row Level Security (RLS)
alter table public.artworks enable row level security;

-- Anyone (visitors) can read artworks
drop policy if exists "Public can view artworks" on public.artworks;
create policy "Public can view artworks"
  on public.artworks
  for select
  using (true);

-- Only logged-in admin users can insert/update/delete artworks
drop policy if exists "Authenticated can insert artworks" on public.artworks;
create policy "Authenticated can insert artworks"
  on public.artworks
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated can update artworks" on public.artworks;
create policy "Authenticated can update artworks"
  on public.artworks
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated can delete artworks" on public.artworks;
create policy "Authenticated can delete artworks"
  on public.artworks
  for delete
  to authenticated
  using (true);

-- 3. Public Storage bucket for artwork images
insert into storage.buckets (id, name, public)
values ('artworks', 'artworks', true)
on conflict (id) do update set public = true;

-- Anyone can view artwork images
drop policy if exists "Public can view artwork files" on storage.objects;
create policy "Public can view artwork files"
  on storage.objects
  for select
  using (bucket_id = 'artworks');

-- Only logged-in admin users can upload/update/delete images
drop policy if exists "Authenticated can upload artwork files" on storage.objects;
create policy "Authenticated can upload artwork files"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'artworks');

drop policy if exists "Authenticated can update artwork files" on storage.objects;
create policy "Authenticated can update artwork files"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'artworks')
  with check (bucket_id = 'artworks');

drop policy if exists "Authenticated can delete artwork files" on storage.objects;
create policy "Authenticated can delete artwork files"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'artworks');
