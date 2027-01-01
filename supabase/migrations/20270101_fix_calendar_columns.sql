alter table public.cell_appointments
  add column if not exists source text not null default 'manual',
  add column if not exists duration_min integer not null default 15,
  add column if not exists timezone text not null default 'America/Chicago',
  add column if not exists meeting_url text,
  add column if not exists prospect_id uuid,
  add column if not exists confirmation_sent_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

