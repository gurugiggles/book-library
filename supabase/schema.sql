-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- All access goes through the website's server code (service role).
-- RLS is on with NO policies, so the public API cannot read or write these tables.

create table if not exists libraries (
  id text primary key,
  name text not null,
  phrase_hash text not null,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- If you already ran this file before, this adds the new column (safe to run again).
alter table libraries add column if not exists updated_at timestamptz not null default now();

create table if not exists books (
  id uuid primary key default gen_random_uuid(),
  library_id text not null references libraries(id) on delete cascade,
  work_key text not null,
  title text not null,
  author text not null,
  cover_url text,
  position int not null default 0,
  created_at timestamptz not null default now(),
  unique (library_id, work_key)
);

create index if not exists books_library_position_idx on books (library_id, position);

alter table libraries enable row level security;
alter table books enable row level security;

grant all on table libraries to service_role;
grant all on table books to service_role;
