-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table
create table public.profiles (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  birthdate   date,
  avatar      text,
  created_at  timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users manage own profiles"
  on public.profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Notes table
create table public.notes (
  id          uuid primary key default uuid_generate_v4(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  text        text not null,
  category    text not null check (category in ('regulacao_emocional','atencao','linguagem','interacao_social','sono')),
  intensity   text not null check (intensity in ('leve','moderado','intenso')),
  created_at  timestamptz default now()
);

alter table public.notes enable row level security;

create policy "Users manage own notes"
  on public.notes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Insights table (one per profile, upserted)
create table public.insights (
  id           uuid primary key default uuid_generate_v4(),
  profile_id   uuid not null unique references public.profiles(id) on delete cascade,
  text         text not null,
  generated_at timestamptz default now()
);

alter table public.insights enable row level security;

create policy "Users manage own insights"
  on public.insights for all
  using (
    auth.uid() = (select user_id from public.profiles where id = profile_id)
  )
  with check (
    auth.uid() = (select user_id from public.profiles where id = profile_id)
  );

-- Indexes
create index notes_profile_id_created_at on public.notes(profile_id, created_at desc);
create index notes_profile_id_category  on public.notes(profile_id, category);
