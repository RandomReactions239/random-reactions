-- Random Reactions database
-- Paste this whole file into the Neon SQL Editor and click Run. Safe to run more than once.

create table if not exists titles (
  id          serial primary key,
  kind        text not null check (kind in ('movie', 'show')),
  slug        text not null unique,
  name        text not null,
  year        text,
  description text not null default '',
  poster_url  text,
  sort_order  integer not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists videos (
  id           serial primary key,
  title_id     integer not null references titles(id) on delete cascade,
  label        text not null,
  season       integer,
  episode      integer,
  description  text not null default '',
  vimeo_id     text not null,
  vimeo_hash   text,
  duration_min integer,
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

create index if not exists videos_title_id_idx on videos (title_id);

create table if not exists users (
  patreon_id        text primary key,
  name              text not null default '',
  image_url         text,
  is_patron         boolean not null default false,
  checked_at        timestamptz not null default now(),
  access_token_enc  text,
  refresh_token_enc text,
  token_expires_at  timestamptz,
  created_at        timestamptz not null default now()
);

-- Your four TV show collections. Edit or add more later from /admin.
insert into titles (kind, slug, name, sort_order) values
  ('show', 'true-detective',  'True Detective',  1),
  ('show', 'game-of-thrones', 'Game of Thrones', 2),
  ('show', 'the-boys',        'The Boys',        3),
  ('show', 'chernobyl',       'Chernobyl',       4)
on conflict (slug) do nothing;
