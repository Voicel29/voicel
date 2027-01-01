create table if not exists public.cell_calendar_profiles (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null default '15-Minute Voicel Consultation',
  subtitle text not null default 'A focused walkthrough of Voicel for your team.',
  host_name text not null default 'Arnold',
  duration_min integer not null default 15 check (duration_min in (15,30,45,60)),
  timezone text not null default 'America/Chicago',
  availability_json jsonb not null default '{
    "mon":{"enabled":true,"start":"09:00","end":"18:00"},
    "tue":{"enabled":true,"start":"09:00","end":"18:00"},
    "wed":{"enabled":true,"start":"09:00","end":"18:00"},
    "thu":{"enabled":true,"start":"09:00","end":"18:00"},
    "fri":{"enabled":true,"start":"09:00","end":"18:00"},
    "sat":{"enabled":false,"start":"10:00","end":"14:00"},
    "sun":{"enabled":false,"start":"10:00","end":"14:00"}
  }'::jsonb,
  buffer_min integer not null default 15,
  auto_create_video_room boolean not null default true,
  is_founder_demo boolean not null default false,
  booking_link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cell_appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  calendar_profile_id uuid references public.cell_calendar_profiles(id) on delete set null,
  prospect_id uuid references public.cell_prospects(id) on delete set null,
  video_room_id uuid references public.video_consult_rooms(id) on delete set null,
  guest_name text not null,
  guest_email text not null default '',
  guest_phone text not null default '',
  guest_notes text not null default '',
  title text not null default 'Voicel Consultation',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  duration_min integer not null default 15,
  timezone text not null default 'America/Chicago',
  status text not null default 'confirmed' check (status in ('confirmed','cancelled','completed','rescheduled')),
  source text not null default 'guest' check (source in ('guest','host')),
  guest_telegram_token text unique,
  guest_telegram_chat_id text,
  video_join_url text,
  host_video_join_url text,
  reminded_24h_at timestamptz,
  reminded_1h_at timestamptz,
  reminded_30m_at timestamptz,
  confirmation_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists cell_calendar_profiles_workspace_idx
  on public.cell_calendar_profiles(workspace_id);
create unique index if not exists cell_calendar_profiles_slug_idx
  on public.cell_calendar_profiles(slug);
create index if not exists cell_appointments_workspace_starts_idx
  on public.cell_appointments(workspace_id, starts_at);
create index if not exists cell_appointments_owner_starts_idx
  on public.cell_appointments(owner_id, starts_at);
create index if not exists cell_appointments_status_starts_idx
  on public.cell_appointments(status, starts_at);
create unique index if not exists cell_appointments_guest_token_idx
  on public.cell_appointments(guest_telegram_token)
  where guest_telegram_token is not null;

alter table public.cell_calendar_profiles enable row level security;
alter table public.cell_appointments enable row level security;

drop policy if exists "Public calendar profiles are readable" on public.cell_calendar_profiles;
create policy "Public calendar profiles are readable"
  on public.cell_calendar_profiles
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Owners manage their calendar profile" on public.cell_calendar_profiles;
create policy "Owners manage their calendar profile"
  on public.cell_calendar_profiles
  for all
  to authenticated
  using (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_calendar_profiles.workspace_id
        and lc.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_calendar_profiles.workspace_id
        and lc.owner_id = auth.uid()
    )
  );

drop policy if exists "Owners manage their appointments" on public.cell_appointments;
create policy "Owners manage their appointments"
  on public.cell_appointments
  for all
  to authenticated
  using (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_appointments.workspace_id
        and lc.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_appointments.workspace_id
        and lc.owner_id = auth.uid()
    )
  );

grant select on public.cell_calendar_profiles to anon, authenticated;
grant select, insert, update, delete on public.cell_appointments to authenticated;
grant select, insert, update, delete on public.cell_calendar_profiles to authenticated;
