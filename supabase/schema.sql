-- Vantanime: tabel akun, bookmark, riwayat, dan komentar.
-- Tempel semuanya di Supabase > SQL Editor > Run. Aman dijalankan ulang.

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_.]{3,24}$'),
  avatar text not null default ''
    check (avatar = '' or avatar ~ '^https://(cdn\.discordapp\.com|[a-z0-9]+\.supabase\.co)/'),
  "autoSkip" boolean not null default true,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create unique index if not exists users_username on public.users (lower(username));

create table if not exists public.watched (
  id uuid primary key default gen_random_uuid(),
  "user" uuid not null default auth.uid() references public.users (id) on delete cascade,
  "episodeId" text,
  "episodeNumber" integer not null,
  current double precision not null default 0,
  "timestamp" double precision not null default 0,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index if not exists watched_user on public.watched ("user");

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  "user" uuid not null default auth.uid() references public.users (id) on delete cascade,
  "animeId" text not null,
  "animeTitle" text not null,
  thumbnail text not null default '',
  status text not null check (status in
    ('watching', 'completed', 'dropped', 'on hold', 'on_hold', 'plan to watch', 'plan_to_watch')),
  "watchHistory" uuid[] not null default '{}',
  created timestamptz not null default now(),
  updated timestamptz not null default now(),
  unique ("user", "animeId")
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  "user" uuid not null default auth.uid() references public.users (id) on delete cascade,
  "animeId" text not null,
  "animeTitle" text not null,
  "episodeNumber" integer not null,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  spoil boolean not null default false,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create index if not exists comments_episode on public.comments ("animeId", "episodeNumber", created desc);
create index if not exists comments_recent on public.comments (created desc);

-- waktu "updated" otomatis
create or replace function public.touch_updated() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['users', 'watched', 'bookmarks', 'comments'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated()', t);
  end loop;
end $$;

-- profil dibuat otomatis saat akun baru daftar
create or replace function public.new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  base text;
  name text;
  pic text := coalesce(meta ->> 'avatar_url', '');
begin
  base := regexp_replace(
    coalesce(meta ->> 'username', meta #>> '{custom_claims,global_name}', meta ->> 'full_name', meta ->> 'name', ''),
    '[^A-Za-z0-9_.]', '', 'g');
  if char_length(base) < 3 then base := 'user' || base; end if;
  name := left(base, 24);
  while exists (select 1 from public.users u where lower(u.username) = lower(name)) loop
    name := left(base, 18) || '_' || substr(md5(random()::text), 1, 5);
  end loop;
  if pic !~ '^https://cdn\.discordapp\.com/' then pic := ''; end if;
  insert into public.users (id, username, avatar) values (new.id, name, pic);
  return new;
end $$;
drop trigger if exists vantanime_new_user on auth.users;
create trigger vantanime_new_user after insert on auth.users
  for each row execute function public.new_user();

-- tambah satu episode ke riwayat sebuah bookmark
create or replace function public.add_watch(bookmark_id uuid, watched_id uuid) returns void
language sql security invoker set search_path = '' as $$
  update public.bookmarks set "watchHistory" = array_append("watchHistory", watched_id)
  where id = bookmark_id and "user" = auth.uid() and not (watched_id = any ("watchHistory"));
$$;

-- hak akses: semua orang boleh melihat, hanya pemilik yang boleh mengubah
revoke all on public.users, public.watched, public.bookmarks, public.comments from anon, authenticated;
grant usage on schema public to anon, authenticated;
grant select on public.users, public.watched, public.bookmarks, public.comments to anon, authenticated;
grant update (username, avatar, "autoSkip") on public.users to authenticated;
grant insert, update, delete on public.watched, public.bookmarks, public.comments to authenticated;
revoke execute on function public.new_user(), public.touch_updated() from public, anon, authenticated;
revoke execute on function public.add_watch(uuid, uuid) from public, anon;
grant execute on function public.add_watch(uuid, uuid) to authenticated;

alter table public.users enable row level security;
alter table public.watched enable row level security;
alter table public.bookmarks enable row level security;
alter table public.comments enable row level security;

drop policy if exists "lihat" on public.users;
create policy "lihat" on public.users for select using (true);
drop policy if exists "ubah sendiri" on public.users;
create policy "ubah sendiri" on public.users for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['watched', 'bookmarks', 'comments'] loop
    execute format('drop policy if exists "lihat" on public.%I', t);
    execute format('create policy "lihat" on public.%I for select using (true)', t);
    execute format('drop policy if exists "tambah sendiri" on public.%I', t);
    execute format('create policy "tambah sendiri" on public.%I for insert to authenticated with check ("user" = (select auth.uid()))', t);
    execute format('drop policy if exists "ubah sendiri" on public.%I', t);
    execute format('create policy "ubah sendiri" on public.%I for update to authenticated using ("user" = (select auth.uid())) with check ("user" = (select auth.uid()))', t);
    execute format('drop policy if exists "hapus sendiri" on public.%I', t);
    execute format('create policy "hapus sendiri" on public.%I for delete to authenticated using ("user" = (select auth.uid()))', t);
  end loop;
end $$;

-- foto profil
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "vantanime avatar" on storage.objects;
create policy "vantanime avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
