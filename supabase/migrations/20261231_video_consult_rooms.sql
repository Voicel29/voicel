create table if not exists public.video_consult_rooms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  workspace_id uuid not null,
  prospect_id uuid,
  prospect_name text,
  prospect_phone text,
  daily_room_name text not null,
  daily_room_url text not null,
  quote_title text,
  quote_amount_usd numeric,
  quote_link_url text,
  duration_sec integer not null default 0,
  billed_amount_usd numeric not null default 0,
  recording_url text,
  status text not null default 'waiting',
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.video_consult_rooms enable row level security;

drop policy if exists "Owners manage video consult rooms" on public.video_consult_rooms;
create policy "Owners manage video consult rooms"
  on public.video_consult_rooms
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.living_cells lc
      where lc.id = video_consult_rooms.workspace_id
        and lc.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.living_cells lc
      where lc.id = video_consult_rooms.workspace_id
        and lc.owner_id = auth.uid()
    )
  );

create index if not exists video_consult_rooms_workspace_idx
  on public.video_consult_rooms(workspace_id);
create index if not exists video_consult_rooms_prospect_idx
  on public.video_consult_rooms(prospect_id);
create index if not exists video_consult_rooms_daily_room_name_idx
  on public.video_consult_rooms(daily_room_name);
