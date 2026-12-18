-- Olfactory — schéma initial
-- Deux schémas : `catalog` (données publiques partagées) et `user_data` (données personnelles, RLS).

create extension if not exists pg_trgm with schema extensions;

create schema if not exists catalog;
create schema if not exists user_data;

-- ============================================================
-- CATALOGUE
-- ============================================================

create table catalog.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_norm text not null, -- calculé par l'application (lib/catalog/normalize.ts)
  country text,
  website text,
  created_at timestamptz not null default now(),
  unique (name_norm)
);

create table catalog.perfumers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_norm text not null, -- calculé par l'application (lib/catalog/normalize.ts)
  unique (name_norm)
);

create table catalog.notes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_norm text not null, -- calculé par l'application (lib/catalog/normalize.ts)
  unique (name_norm)
);

create table catalog.accords (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_norm text not null, -- calculé par l'application (lib/catalog/normalize.ts)
  unique (name_norm)
);

create table catalog.fragrances (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand_id uuid not null references catalog.brands(id),
  year smallint check (year between 1500 and 2100),
  concentration text,               -- EDT, EDP, Extrait, Cologne…
  gender text,                      -- tel que commercialisé : feminine, masculine, unisex
  family text,
  subfamily text,
  description text,
  image_url text,
  -- Qualité : 'verified' (source officielle), 'community', 'predicted' (valeur estimée par la source)
  data_confidence text not null default 'community' check (data_confidence in ('verified', 'community', 'predicted')),
  -- Clé de dédoublonnage : marque + nom + concentration normalisés
  dedupe_key text not null unique,
  search_text text not null, -- marque + nom normalisés, calculé par l'application
  fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index fragrances_search_trgm on catalog.fragrances using gin (search_text extensions.gin_trgm_ops);
create index fragrances_brand on catalog.fragrances(brand_id);

create table catalog.fragrance_perfumers (
  fragrance_id uuid references catalog.fragrances(id) on delete cascade,
  perfumer_id uuid references catalog.perfumers(id) on delete cascade,
  primary key (fragrance_id, perfumer_id)
);

create table catalog.fragrance_notes (
  fragrance_id uuid references catalog.fragrances(id) on delete cascade,
  note_id uuid references catalog.notes(id) on delete cascade,
  layer text not null check (layer in ('top', 'heart', 'base', 'flat')), -- 'flat' = pyramide non publiée
  position smallint not null default 0,
  primary key (fragrance_id, note_id, layer)
);
create index fragrance_notes_note on catalog.fragrance_notes(note_id);

create table catalog.fragrance_accords (
  fragrance_id uuid references catalog.fragrances(id) on delete cascade,
  accord_id uuid references catalog.accords(id) on delete cascade,
  strength real check (strength between 0 and 1),
  primary key (fragrance_id, accord_id)
);

-- Correspondance avec chaque fournisseur externe (permet d'en changer sans toucher aux données perso)
create table catalog.provider_refs (
  provider text not null,
  external_id text not null,
  fragrance_id uuid not null references catalog.fragrances(id) on delete cascade,
  raw jsonb,
  synced_at timestamptz not null default now(),
  primary key (provider, external_id)
);
create index provider_refs_fragrance on catalog.provider_refs(fragrance_id);

create table catalog.similar_fragrances (
  fragrance_id uuid references catalog.fragrances(id) on delete cascade,
  similar_id uuid references catalog.fragrances(id) on delete cascade,
  score real,
  reason text,
  provider text not null,
  primary key (fragrance_id, similar_id, provider)
);

-- Cache des recherches (évite de consommer le quota du fournisseur)
create table catalog.search_cache (
  provider text not null,
  query_norm text not null,
  results jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (provider, query_norm)
);

-- Lecture pour les utilisateurs connectés, écriture réservée au serveur (service_role)
do $$
declare t text;
begin
  foreach t in array array['brands','perfumers','notes','accords','fragrances','fragrance_perfumers','fragrance_notes','fragrance_accords','provider_refs','similar_fragrances','search_cache']
  loop
    execute format('alter table catalog.%I enable row level security', t);
    execute format('create policy "lecture connectée" on catalog.%I for select to authenticated using (true)', t);
  end loop;
end $$;

grant usage on schema catalog to authenticated, service_role;
grant select on all tables in schema catalog to authenticated;
grant all on all tables in schema catalog to service_role;

-- ============================================================
-- DONNÉES PERSONNELLES
-- ============================================================

create table user_data.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  currency text not null default 'EUR',
  created_at timestamptz not null default now()
);

-- Parfums absents du catalogue, saisis à la main (privés)
create table user_data.manual_fragrances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  brand text not null,
  year smallint,
  concentration text,
  notes text,
  created_at timestamptz not null default now()
);

-- Un élément perso pointe soit vers le catalogue, soit vers un parfum manuel
create table user_data.collection_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fragrance_id uuid references catalog.fragrances(id),
  manual_fragrance_id uuid references user_data.manual_fragrances(id) on delete cascade,
  size_ml numeric(6,1) check (size_ml > 0),
  concentration text,
  purchased_on date,
  price numeric(10,2) check (price >= 0),
  shop text,
  remaining_pct smallint check (remaining_pct between 0 and 100),
  comment text,
  status text not null default 'owned' check (status in ('owned', 'finished', 'sold')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((fragrance_id is null) <> (manual_fragrance_id is null))
);

create table user_data.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fragrance_id uuid references catalog.fragrances(id),
  manual_fragrance_id uuid references user_data.manual_fragrances(id) on delete cascade,
  indicative_price numeric(10,2),
  target_price numeric(10,2),
  priority smallint not null default 2 check (priority between 1 and 3), -- 1 = haute
  comment text,
  purchased_at timestamptz,
  collection_item_id uuid references user_data.collection_items(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((fragrance_id is null) <> (manual_fragrance_id is null))
);

create table user_data.walks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  walked_on date not null default current_date,
  city text,
  notes text,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table user_data.walk_shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  walk_id uuid not null references user_data.walks(id) on delete cascade,
  name text not null,
  position smallint not null default 0
);

create table user_data.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  fragrance_id uuid references catalog.fragrances(id),
  manual_fragrance_id uuid references user_data.manual_fragrances(id) on delete cascade,
  walk_id uuid references user_data.walks(id) on delete set null,
  tested_on date not null default current_date,
  place text,
  observed_price numeric(10,2),
  medium text check (medium in ('skin', 'strip')),
  season text check (season in ('spring', 'summer', 'autumn', 'winter')),
  occasion text,
  overall_rating numeric(3,1) check (overall_rating between 0 and 10), -- saisie libre, pas une moyenne
  comment text,
  to_revisit boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((fragrance_id is null) <> (manual_fragrance_id is null))
);
create index journal_entries_user_date on user_data.journal_entries(user_id, tested_on desc);

-- Critères facultatifs : une ligne par critère renseigné
create table user_data.journal_ratings (
  entry_id uuid not null references user_data.journal_entries(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criterion text not null check (criterion in ('opening','evolution','sillage','longevity','complexity','originality','elegance','versatility','value')),
  value numeric(3,1) not null check (value between 0 and 10),
  primary key (entry_id, criterion)
);

-- Impressions dans le temps (historique conservé)
create table user_data.journal_impressions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references user_data.journal_entries(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  moment text not null check (moment in ('first', 'after_30_60', 'after_hours')),
  text text,
  rating numeric(3,1) check (rating between 0 and 10),
  created_at timestamptz not null default now()
);

create table user_data.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  unique (user_id, name)
);

create table user_data.entry_tags (
  entry_id uuid not null references user_data.journal_entries(id) on delete cascade,
  tag_id uuid not null references user_data.tags(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (entry_id, tag_id)
);

create table user_data.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_path text not null,
  entry_id uuid references user_data.journal_entries(id) on delete cascade,
  walk_id uuid references user_data.walks(id) on delete cascade,
  collection_item_id uuid references user_data.collection_items(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table user_data.wear_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  collection_item_id uuid not null references user_data.collection_items(id) on delete cascade,
  worn_on date not null default current_date
);

-- RLS : chaque utilisateur ne voit et ne modifie que ses lignes
do $$
declare t text;
begin
  foreach t in array array['manual_fragrances','collection_items','wishlist_items','walks','walk_shops','journal_entries','journal_ratings','journal_impressions','tags','entry_tags','photos','wear_logs']
  loop
    execute format('alter table user_data.%I enable row level security', t);
    execute format('create policy "propriétaire" on user_data.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

alter table user_data.profiles enable row level security;
create policy "propriétaire" on user_data.profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant usage on schema user_data to authenticated;
grant select, insert, update, delete on all tables in schema user_data to authenticated;

-- Profil créé automatiquement à l'inscription
create or replace function user_data.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into user_data.profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function user_data.handle_new_user();

-- Stockage : bucket privé, un dossier par utilisateur (<user_id>/...)
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict do nothing;

create policy "photos : propriétaire" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
