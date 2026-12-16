-- ============================================================================
-- VOICEL LIVING CELL OS — SAFE MULTI-TENANT UPGRADE + RLS + LEAD FILE VAULT
-- Safely upgrades any existing mylockr tables while preserving phone_lookup_cache
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. LIVING CELLS TABLE (public.living_cells)
-- Uses a dedicated table name so legacy mylockr public.workspaces (text id)
-- never conflicts with UUID foreign keys!
-- ----------------------------------------------------------------------------
create table if not exists public.living_cells (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text,
  name text not null,
  industry text not null default 'General Outbound',
  is_house boolean not null default false,
  status text not null default 'active' check (status in ('active', 'onboarding', 'paused')),
  plan_tier text not null default 'growth' check (plan_tier in ('starter', 'growth', 'scale', 'agency', 'ownership')),
  nucleus jsonb not null default '{
    "offerName": "Living Cell Revenue OS",
    "icp": "Growth-focused B2B & local service operators",
    "painPoint": "slow inbound speed-to-lead and fragmented outbound follow-up",
    "valueProp": "sub-15s AI Zoe speed-to-lead + 6-channel AI Blitz outreach from one Cell",
    "proofPoint": "3.4x more booked walkthroughs without extra reps",
    "tone": "Direct, sharp, peer-to-peer",
    "bookingUrl": "https://cal.com/voicel/15min",
    "repName": "Arnold"
  }'::jsonb,
  zoe_config jsonb not null default '{
    "enabled": true,
    "voicePersona": "Zoe · Warm Executive Closer",
    "ringTargetSeconds": 12,
    "smsFallbackEnabled": true,
    "qualifyingQuestions": [
      "What monthly volume or ad spend are you currently running?",
      "How quickly are new form leads getting called back right now?",
      "Would Thursday or Friday work better for a 15-minute walkthrough?"
    ]
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_living_cells_owner_id on public.living_cells(owner_id);

create unique index if not exists idx_living_cells_one_house_per_owner
  on public.living_cells(owner_id)
  where is_house = true;

-- ----------------------------------------------------------------------------
-- 2. USAGE WALLETS (Minutes, Rented Local Cells & Auto-Recharge)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_wallets (
  workspace_id uuid primary key references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  balance_usd numeric(12, 4) not null default 50.0000,
  auto_recharge_enabled boolean not null default false,
  recharge_threshold_usd numeric(10, 2) not null default 25.00,
  recharge_amount_usd numeric(10, 2) not null default 50.00,
  per_minute_rate_usd numeric(8, 4) not null default 0.2400,
  rented_line_monthly_usd numeric(8, 2) not null default 4.50,
  stripe_customer_id text,
  stripe_default_payment_method text,
  minutes_used_month numeric(12, 2) not null default 0,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. PROSPECTS (Auto-Segmented Leads + Social Handles + Carrier Cache Fields)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  client_ref_id text,
  name text not null default '(no name)',
  company text not null default 'Local Business',
  phone text not null default '',
  phone_e164 text,
  line_type text not null default 'unverified' check (
    line_type in ('unverified', 'mobile', 'landline', 'voip', 'toll_free', 'invalid', 'unknown')
  ),
  sms_eligible boolean not null default false,
  carrier text not null default '',
  phone_validated_at timestamptz,
  email text not null default '',
  website text not null default '',
  address text not null default '',
  rating text not null default '4.8',
  review_count integer not null default 0,
  socials jsonb not null default '{
    "instagram": "",
    "facebook": "",
    "tiktok": "",
    "whatsapp": ""
  }'::jsonb,
  status text not null default 'New',
  campaign text not null default 'Not added',
  list_name text not null default 'Default List',
  next_step text not null default 'Initial outreach',
  rep_owner text not null default 'Arnold',
  last_call_at text not null default '-',
  last_call_outcome text not null default 'No dials yet',
  dials integer not null default 0,
  notes text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, client_ref_id)
);

create index if not exists idx_cell_prospects_workspace_id on public.cell_prospects(workspace_id);
create index if not exists idx_cell_prospects_owner_phone_e164
  on public.cell_prospects(owner_id, phone_e164)
  where phone_e164 is not null;
create index if not exists idx_cell_prospects_list_name on public.cell_prospects(workspace_id, list_name);

-- ----------------------------------------------------------------------------
-- 4. PROSPECT NOTES (Timestamped Lead Card Touch History & Pinned Notes)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_prospect_notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  prospect_id uuid not null references public.cell_prospects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  author text not null default 'Arnold',
  channel text not null default 'note',
  body text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_cell_prospect_notes_prospect_id on public.cell_prospect_notes(prospect_id);

-- ----------------------------------------------------------------------------
-- 5. PROSPECT FILES (Cloud Storage Metadata for Slide-Over Lead Card Vault)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_prospect_files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  prospect_id uuid not null references public.cell_prospects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  storage_path text not null,
  public_or_signed_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_cell_prospect_files_prospect_id on public.cell_prospect_files(prospect_id);

-- ----------------------------------------------------------------------------
-- 6. CALL LOGS (Power Dialer + Answer-Only Dual Recordings)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_call_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  prospect_id uuid references public.cell_prospects(id) on delete set null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  twilio_call_sid text,
  lead_name text not null default '',
  company text not null default '',
  to_phone text not null,
  from_phone text not null default '',
  direction text not null default 'outbound' check (direction in ('outbound', 'inbound')),
  outcome text not null default 'Completed',
  duration_seconds integer not null default 0,
  recording_url text,
  transcript text,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_cell_call_logs_workspace_id on public.cell_call_logs(workspace_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 7. POOL NUMBERS (Rented Local-Presence Twilio Lines & Daily Membrane Caps)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_pool_numbers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  twilio_sid text,
  phone_number text not null,
  friendly_label text not null default 'Local Presence Cell',
  area_code text not null default '',
  daily_cap integer not null default 35,
  calls_today integer not null default 0,
  sms_today integer not null default 0,
  status text not null default 'healthy' check (status in ('healthy', 'resting', 'flagged')),
  monthly_cost_usd numeric(8, 2) not null default 4.50,
  created_at timestamptz not null default now(),
  unique (workspace_id, phone_number)
);

create index if not exists idx_cell_pool_numbers_workspace_id on public.cell_pool_numbers(workspace_id);

-- ----------------------------------------------------------------------------
-- 8. ZOE INBOUND LEADS (<15s Speed-to-Lead Queue + Vapi Call Telemetry)
-- ----------------------------------------------------------------------------
create table if not exists public.cell_zoe_leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  prospect_id uuid references public.cell_prospects(id) on delete set null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  vapi_call_id text,
  source text not null default 'Webhook',
  lead_name text not null,
  phone text not null,
  email text not null default '',
  company text not null default '',
  inquiry_summary text not null default '',
  status text not null default 'Dialing Live' check (
    status in ('Queued', 'Dialing Live', 'Booked', 'Qualified Callback', 'Voicemail + SMS Sent', 'Unanswered', 'Failed')
  ),
  ring_seconds integer not null default 11,
  duration_seconds integer not null default 0,
  cost_usd numeric(10, 4) not null default 0,
  booked_slot text,
  recording_url text,
  transcript text,
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cell_zoe_leads_workspace_id on public.cell_zoe_leads(workspace_id, created_at desc);
create index if not exists idx_cell_zoe_leads_vapi_call_id on public.cell_zoe_leads(vapi_call_id) where vapi_call_id is not null;

-- ----------------------------------------------------------------------------
-- 9. PRESERVE EXISTING $0-DUPLICATE PHONE LOOKUP CACHE
-- ----------------------------------------------------------------------------
create table if not exists public.phone_lookup_cache (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  phone_e164 text not null,
  phone_line_type text not null,
  sms_eligible boolean not null default false,
  phone_carrier text not null,
  raw_payload jsonb,
  validated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, phone_e164)
);

-- ----------------------------------------------------------------------------
-- 10. UPDATED_AT TRIGGER HELPER
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_living_cells_updated_at on public.living_cells;
create trigger trg_living_cells_updated_at
  before update on public.living_cells
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_cell_prospects_updated_at on public.cell_prospects;
create trigger trg_cell_prospects_updated_at
  before update on public.cell_prospects
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_cell_zoe_leads_updated_at on public.cell_zoe_leads;
create trigger trg_cell_zoe_leads_updated_at
  before update on public.cell_zoe_leads
  for each row execute function public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 11. ROW-LEVEL SECURITY (Biological Cell Isolation by owner_id)
-- ----------------------------------------------------------------------------
alter table public.living_cells enable row level security;
alter table public.cell_wallets enable row level security;
alter table public.cell_prospects enable row level security;
alter table public.cell_prospect_notes enable row level security;
alter table public.cell_prospect_files enable row level security;
alter table public.cell_call_logs enable row level security;
alter table public.cell_pool_numbers enable row level security;
alter table public.cell_zoe_leads enable row level security;
alter table public.phone_lookup_cache enable row level security;

drop policy if exists "Owners manage living_cells" on public.living_cells;
create policy "Owners manage living_cells" on public.living_cells
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_wallets" on public.cell_wallets;
create policy "Owners manage cell_wallets" on public.cell_wallets
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_prospects" on public.cell_prospects;
create policy "Owners manage cell_prospects" on public.cell_prospects
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_prospect_notes" on public.cell_prospect_notes;
create policy "Owners manage cell_prospect_notes" on public.cell_prospect_notes
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_prospect_files" on public.cell_prospect_files;
create policy "Owners manage cell_prospect_files" on public.cell_prospect_files
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_call_logs" on public.cell_call_logs;
create policy "Owners manage cell_call_logs" on public.cell_call_logs
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_pool_numbers" on public.cell_pool_numbers;
create policy "Owners manage cell_pool_numbers" on public.cell_pool_numbers
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage cell_zoe_leads" on public.cell_zoe_leads;
create policy "Owners manage cell_zoe_leads" on public.cell_zoe_leads
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Owners manage phone_lookup_cache" on public.phone_lookup_cache;
create policy "Owners manage phone_lookup_cache" on public.phone_lookup_cache
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 12. SUPABASE STORAGE BUCKET: lead-files (Private Vault, 25 MB Limit)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('lead-files', 'lead-files', false, 26214400)
on conflict (id) do update
  set file_size_limit = excluded.file_size_limit;

drop policy if exists "Authenticated users upload own lead files" on storage.objects;
create policy "Authenticated users upload own lead files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lead-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users read own lead files" on storage.objects;
create policy "Authenticated users read own lead files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'lead-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users delete own lead files" on storage.objects;
create policy "Authenticated users delete own lead files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'lead-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );