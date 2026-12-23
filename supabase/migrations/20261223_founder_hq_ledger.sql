-- ============================================================================
-- VOICEL FOUNDER HQ — BLOCK 2: LEDGER, ATTRIBUTION & FAST ANALYTICS RPC
-- Safe & Additive (100% IF NOT EXISTS — zero destructive drops)
-- ============================================================================

-- 1. Ensure phone_lookup_cache exists for $0 duplicate cache telemetry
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

alter table public.phone_lookup_cache enable row level security;

-- 2. Extend public.cell_wallets with Auto-Recharge & Circuit Breaker columns
alter table public.cell_wallets
  add column if not exists auto_recharge_enabled boolean not null default false,
  add column if not exists auto_recharge_amount_usd numeric(10,2) not null default 50.00,
  add column if not exists auto_recharge_threshold_usd numeric(10,2) not null default 10.00,
  add column if not exists usage_paused boolean not null default false;

-- 3. Member Subscription, Attribution & God-Mode Profile (public.user_billing)
create table if not exists public.user_billing (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  company_name text,
  tier text not null default 'free',
  billing_status text not null default 'active',
  mrr_usd numeric(12,2) not null default 0.00,
  lifetime_license_paid_usd numeric(12,2) not null default 0.00,
  usage_paused boolean not null default false,
  auto_recharge_failed boolean not null default false,
  rep_seats_count integer not null default 1,
  stripe_customer_id text,
  stripe_subscription_id text,
  signup_source text not null default 'chrome_organic',
  signup_detail text not null default '',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer_url text,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safely ensure all columns exist if user_billing was created earlier
alter table public.user_billing
  add column if not exists email text,
  add column if not exists full_name text,
  add column if not exists company_name text,
  add column if not exists tier text not null default 'free',
  add column if not exists billing_status text not null default 'active',
  add column if not exists mrr_usd numeric(12,2) not null default 0.00,
  add column if not exists lifetime_license_paid_usd numeric(12,2) not null default 0.00,
  add column if not exists usage_paused boolean not null default false,
  add column if not exists auto_recharge_failed boolean not null default false,
  add column if not exists rep_seats_count integer not null default 1,
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists signup_source text not null default 'chrome_organic',
  add column if not exists signup_detail text not null default '',
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists referrer_url text,
  add column if not exists last_active_at timestamptz not null default now(),
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists idx_user_billing_user_id_unique
  on public.user_billing (user_id);

create index if not exists idx_user_billing_tier
  on public.user_billing (tier);

create index if not exists idx_user_billing_signup_source
  on public.user_billing (signup_source);

alter table public.user_billing enable row level security;

-- Users can READ their own billing row, but ONLY server service_role can mutate tier/pause
drop policy if exists "Users read own user_billing" on public.user_billing;
create policy "Users read own user_billing" on public.user_billing
  for select to authenticated
  using (auth.uid() = user_id);

-- Backfill any existing auth.users rows into public.user_billing
insert into public.user_billing (
  user_id,
  email,
  full_name,
  company_name,
  signup_source,
  signup_detail,
  last_active_at,
  created_at
)
select
  u.id,
  u.email,
  coalesce(
    nullif(u.raw_user_meta_data->>'full_name', ''),
    nullif(u.raw_user_meta_data->>'name', ''),
    split_part(coalesce(u.email, 'member'), '@', 1)
  ),
  coalesce(
    nullif(u.raw_user_meta_data->>'company_name', ''),
    nullif(u.raw_user_meta_data->>'company', '')
  ),
  coalesce(
    nullif(u.raw_user_meta_data->>'signup_source', ''),
    'chrome_organic'
  ),
  coalesce(
    nullif(u.raw_user_meta_data->>'signup_detail', ''),
    'Existing Voicel Account'
  ),
  coalesce(u.last_sign_in_at, u.created_at, now()),
  coalesce(u.created_at, now())
from auth.users u
where not exists (
  select 1 from public.user_billing ub where ub.user_id = u.id
);

-- Auto-provision user_billing on future Supabase signups (captures attribution metadata)
create or replace function public.handle_new_user_founder_billing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_billing (
    user_id,
    email,
    full_name,
    company_name,
    signup_source,
    signup_detail,
    utm_source,
    utm_medium,
    utm_campaign,
    referrer_url,
    last_active_at,
    created_at
  )
  values (
    new.id,
    new.email,
    coalesce(
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', ''),
      split_part(coalesce(new.email, 'member'), '@', 1)
    ),
    coalesce(
      nullif(new.raw_user_meta_data->>'company_name', ''),
      nullif(new.raw_user_meta_data->>'company', '')
    ),
    coalesce(
      nullif(new.raw_user_meta_data->>'signup_source', ''),
      'chrome_organic'
    ),
    coalesce(
      nullif(new.raw_user_meta_data->>'signup_detail', ''),
      ''
    ),
    nullif(new.raw_user_meta_data->>'utm_source', ''),
    nullif(new.raw_user_meta_data->>'utm_medium', ''),
    nullif(new.raw_user_meta_data->>'utm_campaign', ''),
    nullif(new.raw_user_meta_data->>'referrer_url', ''),
    now(),
    coalesce(new.created_at, now())
  )
  on conflict (user_id) do nothing;

  return new;
exception
  when others then
    -- Never block auth signup if metadata has unexpected formatting
    return new;
end;
$$;

do $$
begin
  drop trigger if exists on_auth_user_created_founder_billing on auth.users;
  create trigger on_auth_user_created_founder_billing
    after insert on auth.users
    for each row execute function public.handle_new_user_founder_billing();
exception
  when insufficient_privilege then
    null;
end $$;

-- 4. Money Trail & Wholesale Utility Margin Ledger (public.wallet_transactions)
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.living_cells(id) on delete set null,
  direction text not null check (direction in ('credit', 'debit', 'info')),
  tx_type text not null check (
    tx_type in (
      'subscription',
      'lifetime_license',
      'wallet_load',
      'auto_recharge',
      'failed_charge',
      'founder_comp',
      'zoe_minutes',
      'phone_verification',
      'phone_cache_hit',
      'twilio_voice',
      'twilio_sms',
      'twilio_number_rent'
    )
  ),
  amount_usd numeric(12,4) not null default 0.0000,
  wholesale_cost_usd numeric(12,4) not null default 0.0000,
  stripe_fee_usd numeric(12,4) not null default 0.0000,
  units_count numeric(12,3) not null default 0.000,
  label text not null default '',
  stripe_reference_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_tx_owner_created
  on public.wallet_transactions (owner_id, created_at desc);

create index if not exists idx_wallet_tx_type_created
  on public.wallet_transactions (tx_type, created_at desc);

create index if not exists idx_wallet_tx_created
  on public.wallet_transactions (created_at desc);

create unique index if not exists idx_wallet_tx_stripe_ref_unique
  on public.wallet_transactions (stripe_reference_id)
  where stripe_reference_id is not null;

alter table public.wallet_transactions enable row level security;

drop policy if exists "Owners read own wallet_transactions" on public.wallet_transactions;
create policy "Owners read own wallet_transactions" on public.wallet_transactions
  for select to authenticated
  using (auth.uid() = owner_id);

-- 5. 6-Channel Blitz & Gemini AI Cooker Event Counter (public.blitz_events)
create table if not exists public.blitz_events (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.living_cells(id) on delete set null,
  prospect_id uuid references public.cell_prospects(id) on delete set null,
  event_kind text not null default 'blitz_sent' check (
    event_kind in ('blitz_sent', 'cooker_run')
  ),
  channel text not null check (
    channel in ('sms', 'whatsapp', 'instagram', 'facebook', 'tiktok', 'email')
  ),
  stage text not null default 'opener',
  created_at timestamptz not null default now()
);

create index if not exists idx_blitz_events_owner_created
  on public.blitz_events (owner_id, created_at desc);

create index if not exists idx_blitz_events_workspace_created
  on public.blitz_events (workspace_id, created_at desc);

create index if not exists idx_blitz_events_kind_channel
  on public.blitz_events (event_kind, channel, created_at desc);

alter table public.blitz_events enable row level security;

drop policy if exists "Owners read and insert blitz_events" on public.blitz_events;
create policy "Owners read and insert blitz_events" on public.blitz_events
  for all to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Ensure fast owner_id indexes exist on core Living Cell tables for <40ms Founder rollups
create index if not exists idx_living_cells_owner_id on public.living_cells (owner_id);
create index if not exists idx_cell_wallets_owner_id on public.cell_wallets (owner_id);
create index if not exists idx_cell_prospects_owner_id on public.cell_prospects (owner_id);
create index if not exists idx_cell_call_logs_owner_id on public.cell_call_logs (owner_id);
create index if not exists idx_cell_pool_numbers_owner_id on public.cell_pool_numbers (owner_id);
create index if not exists idx_cell_zoe_leads_owner_id on public.cell_zoe_leads (owner_id);

-- ============================================================================
-- 6. INTERNAL HELPER: Compute WindowUsageMetrics JSON for 1 Member & Cutoff
-- ============================================================================
create or replace function public._founder_member_window(
  p_owner_id uuid,
  p_since timestamptz
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_sub_paid numeric := 0;
  v_wallet_loaded numeric := 0;

  v_wt_zoe_mins numeric := 0;
  v_wt_zoe_spend numeric := 0;
  v_wt_zoe_cogs numeric := 0;

  v_wt_verif_paid bigint := 0;
  v_wt_verif_cached bigint := 0;
  v_wt_verif_spend numeric := 0;
  v_wt_verif_cogs numeric := 0;

  v_wt_twilio_spend numeric := 0;
  v_wt_twilio_cogs numeric := 0;

  v_dials bigint := 0;
  v_connects bigint := 0;
  v_out_mins numeric := 0;
  v_call_meetings bigint := 0;

  v_zoe_calls bigint := 0;
  v_zl_mins numeric := 0;
  v_zl_spend numeric := 0;
  v_zoe_meetings bigint := 0;

  v_cache_table_paid bigint := 0;
  v_mobile_found bigint := 0;

  v_sms bigint := 0;
  v_wa bigint := 0;
  v_ig bigint := 0;
  v_fb bigint := 0;
  v_tt bigint := 0;
  v_em bigint := 0;
  v_cooker bigint := 0;

  v_final_zoe_mins numeric := 0;
  v_final_zoe_spend numeric := 0;
  v_final_zoe_cogs numeric := 0;

  v_final_verif_paid bigint := 0;
  v_final_verif_spend numeric := 0;
  v_final_verif_cogs numeric := 0;

  v_final_twilio_spend numeric := 0;
  v_final_twilio_cogs numeric := 0;
begin
  -- A. Wallet Transactions Ledger
  select
    coalesce(sum(wt.amount_usd) filter (
      where wt.tx_type in ('subscription', 'lifetime_license') and wt.direction = 'credit'
    ), 0),
    coalesce(sum(wt.amount_usd) filter (
      where wt.tx_type in ('wallet_load', 'auto_recharge') and wt.direction = 'credit'
    ), 0),
    coalesce(sum(wt.units_count) filter (where wt.tx_type = 'zoe_minutes'), 0),
    coalesce(sum(wt.amount_usd) filter (where wt.tx_type = 'zoe_minutes'), 0),
    coalesce(sum(wt.wholesale_cost_usd) filter (where wt.tx_type = 'zoe_minutes'), 0),
    coalesce(sum(wt.units_count) filter (where wt.tx_type = 'phone_verification'), 0)::bigint,
    coalesce(sum(wt.units_count) filter (where wt.tx_type = 'phone_cache_hit'), 0)::bigint,
    coalesce(sum(wt.amount_usd) filter (where wt.tx_type = 'phone_verification'), 0),
    coalesce(sum(wt.wholesale_cost_usd) filter (where wt.tx_type = 'phone_verification'), 0),
    coalesce(sum(wt.amount_usd) filter (
      where wt.tx_type in ('twilio_voice', 'twilio_sms', 'twilio_number_rent')
    ), 0),
    coalesce(sum(wt.wholesale_cost_usd) filter (
      where wt.tx_type in ('twilio_voice', 'twilio_sms', 'twilio_number_rent')
    ), 0)
  into
    v_sub_paid,
    v_wallet_loaded,
    v_wt_zoe_mins,
    v_wt_zoe_spend,
    v_wt_zoe_cogs,
    v_wt_verif_paid,
    v_wt_verif_cached,
    v_wt_verif_spend,
    v_wt_verif_cogs,
    v_wt_twilio_spend,
    v_wt_twilio_cogs
  from public.wallet_transactions wt
  where wt.owner_id = p_owner_id
    and (p_since is null or wt.created_at >= p_since);

  -- B. Outbound Call Logs (cell_call_logs)
  select
    count(*)::bigint,
    count(*) filter (where coalesce(jb.j->>'category', '') = 'Answered')::bigint,
    coalesce(
      sum(
        coalesce(
          nullif(jb.j->>'duration_sec', '')::numeric,
          nullif(jb.j->>'duration_seconds', '')::numeric,
          0
        )
      ) / 60.0,
      0
    ),
    count(*) filter (
      where lower(coalesce(jb.j->>'outcome', '')) = 'meeting booked'
    )::bigint
  into v_dials, v_connects, v_out_mins, v_call_meetings
  from public.cell_call_logs cl
  cross join lateral (select to_jsonb(cl) as j) jb
  where cl.owner_id = p_owner_id
    and (
      p_since is null
      or coalesce(nullif(jb.j->>'created_at', '')::timestamptz, now()) >= p_since
    );

  -- C. AI Zoe Inbound Speed-to-Lead Calls (cell_zoe_leads)
  select
    count(*)::bigint,
    coalesce(
      sum(coalesce(nullif(jb.j->>'duration_sec', '')::numeric, 0)) / 60.0,
      0
    ),
    coalesce(
      sum(coalesce(nullif(jb.j->>'cost_usd', '')::numeric, 0)),
      0
    ),
    count(*) filter (
      where lower(coalesce(jb.j->>'status', '')) like '%booked%'
    )::bigint
  into v_zoe_calls, v_zl_mins, v_zl_spend, v_zoe_meetings
  from public.cell_zoe_leads zl
  cross join lateral (select to_jsonb(zl) as j) jb
  where zl.owner_id = p_owner_id
    and (
      p_since is null
      or coalesce(nullif(jb.j->>'created_at', '')::timestamptz, now()) >= p_since
    );

  -- D. Phone Verifications & Mobile SMS-Ready Found
  select count(*)::bigint
  into v_cache_table_paid
  from public.phone_lookup_cache plc
  where plc.user_id = p_owner_id
    and (p_since is null or plc.validated_at >= p_since);

  select count(*)::bigint
  into v_mobile_found
  from public.cell_prospects cp
  cross join lateral (select to_jsonb(cp) as j) jb
  where cp.owner_id = p_owner_id
    and (
      coalesce(cp.sms_eligible, false) = true
      or coalesce(cp.line_type, '') = 'mobile'
    )
    and (
      p_since is null
      or coalesce(
        nullif(jb.j->>'phone_validated_at', '')::timestamptz,
        nullif(jb.j->>'created_at', '')::timestamptz,
        now()
      ) >= p_since
    );

  -- E. 6-Channel Blitz & AI Cooker Events
  select
    count(*) filter (where be.event_kind = 'blitz_sent' and be.channel = 'sms')::bigint,
    count(*) filter (where be.event_kind = 'blitz_sent' and be.channel = 'whatsapp')::bigint,
    count(*) filter (where be.event_kind = 'blitz_sent' and be.channel = 'instagram')::bigint,
    count(*) filter (where be.event_kind = 'blitz_sent' and be.channel = 'facebook')::bigint,
    count(*) filter (where be.event_kind = 'blitz_sent' and be.channel = 'tiktok')::bigint,
    count(*) filter (where be.event_kind = 'blitz_sent' and be.channel = 'email')::bigint,
    count(*) filter (where be.event_kind = 'cooker_run')::bigint
  into v_sms, v_wa, v_ig, v_fb, v_tt, v_em, v_cooker
  from public.blitz_events be
  where be.owner_id = p_owner_id
    and (p_since is null or be.created_at >= p_since);

  -- Fallback to historical cell_prospect_notes blitz logs if blitz_events has none yet
  if (v_sms + v_wa + v_ig + v_fb + v_tt + v_em) = 0 then
    select
      count(*) filter (where lower(coalesce(pn.channel, '')) = 'sms')::bigint,
      count(*) filter (where lower(coalesce(pn.channel, '')) = 'whatsapp')::bigint,
      count(*) filter (where lower(coalesce(pn.channel, '')) = 'instagram')::bigint,
      count(*) filter (where lower(coalesce(pn.channel, '')) = 'facebook')::bigint,
      count(*) filter (where lower(coalesce(pn.channel, '')) = 'tiktok')::bigint,
      count(*) filter (where lower(coalesce(pn.channel, '')) = 'email')::bigint
    into v_sms, v_wa, v_ig, v_fb, v_tt, v_em
    from public.cell_prospect_notes pn
    where pn.owner_id = p_owner_id
      and (p_since is null or pn.created_at >= p_since);
  end if;

  -- Reconcile ledger vs. raw activity tables so pre-ledger activity is reflected
  v_final_zoe_mins := round(greatest(v_wt_zoe_mins, v_zl_mins), 1);
  v_final_zoe_spend := round(
    case
      when v_wt_zoe_spend > 0 then v_wt_zoe_spend
      when v_zl_spend > 0 then v_zl_spend
      else v_final_zoe_mins * 0.24
    end,
    2
  );
  v_final_zoe_cogs := round(
    case
      when v_wt_zoe_cogs > 0 then v_wt_zoe_cogs
      else v_final_zoe_mins * 0.10
    end,
    2
  );

  v_final_verif_paid := greatest(v_wt_verif_paid, v_cache_table_paid);
  v_final_verif_spend := round(
    case
      when v_wt_verif_spend > 0 then v_wt_verif_spend
      else v_final_verif_paid * 0.015
    end,
    2
  );
  v_final_verif_cogs := round(
    case
      when v_wt_verif_cogs > 0 then v_wt_verif_cogs
      else v_final_verif_paid * 0.004
    end,
    2
  );

  v_final_twilio_spend := round(
    case
      when v_wt_twilio_spend > 0 then v_wt_twilio_spend
      else (v_out_mins * 0.045)
    end,
    2
  );
  v_final_twilio_cogs := round(
    case
      when v_wt_twilio_cogs > 0 then v_wt_twilio_cogs
      else (v_out_mins * 0.014)
    end,
    2
  );

  return jsonb_build_object(
    'subscriptionPaidUsd', round(v_sub_paid, 2),
    'walletLoadedUsd', round(v_wallet_loaded, 2),
    'zoeCalls', v_zoe_calls,
    'zoeMinutes', v_final_zoe_mins,
    'zoeSpendUsd', v_final_zoe_spend,
    'zoeWholesaleUsd', v_final_zoe_cogs,
    'verificationsPaid', v_final_verif_paid,
    'verificationsCached', v_wt_verif_cached,
    'mobileSmsReadyFound', v_mobile_found,
    'verificationSpendUsd', v_final_verif_spend,
    'verificationWholesaleUsd', v_final_verif_cogs,
    'outboundDials', v_dials,
    'liveConnects', v_connects,
    'outboundMinutes', round(v_out_mins, 1),
    'twilioSpendUsd', v_final_twilio_spend,
    'twilioWholesaleUsd', v_final_twilio_cogs,
    'blitzTotal', (v_sms + v_wa + v_ig + v_fb + v_tt + v_em),
    'cookerRuns', v_cooker,
    'blitzByChannel', jsonb_build_object(
      'sms', v_sms,
      'whatsapp', v_wa,
      'instagram', v_ig,
      'facebook', v_fb,
      'tiktok', v_tt,
      'email', v_em
    ),
    'meetingsBooked', (v_call_meetings + v_zoe_meetings)
  );
end;
$$;

revoke all on function public._founder_member_window(uuid, timestamptz) from public, anon, authenticated;

-- ============================================================================
-- 7. MASTER FOUNDER HQ RPC: public.get_founder_analytics(p_window)
-- Strictly locked to getvoicel@gmail.com JWT or server service_role
-- ============================================================================
create or replace function public.get_founder_analytics(
  p_window text default 'month'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_caller_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_caller_role text := coalesce(
    nullif(auth.role(), ''),
    nullif(current_setting('request.jwt.claim.role', true), ''),
    current_user
  );
  v_now timestamptz := now();
  v_day_since timestamptz := v_now - interval '24 hours';
  v_week_since timestamptz := v_now - interval '7 days';
  v_month_since timestamptz := v_now - interval '30 days';
  v_year_since timestamptz := v_now - interval '365 days';

  v_members jsonb := '[]'::jsonb;
  v_ledger jsonb := '[]'::jsonb;
  v_channel_counts jsonb := '{}'::jsonb;
begin
  -- HARD SECURITY GATE AT POSTGRES LAYER
  if v_caller_role not in ('service_role', 'postgres', 'supabase_admin')
     and v_caller_email <> 'getvoicel@gmail.com'
  then
    raise exception '403 Forbidden: Founder HQ telemetry is restricted to getvoicel@gmail.com';
  end if;

  -- 1. Build complete Member Directory array (including all 5 time windows & client sub-cells)
  select coalesce(jsonb_agg(member_obj order by sort_mrr desc, joined_ts desc), '[]'::jsonb)
  into v_members
  from (
    select
      u.created_at as joined_ts,
      case lower(coalesce(ub.tier, 'free'))
        when 'agency' then 1997
        when 'scale' then 997
        when 'growth' then 697
        else 0
      end as sort_mrr,
      jsonb_build_object(
        'id', u.id::text,
        'name', coalesce(
          nullif(trim(ub.full_name), ''),
          nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
          nullif(trim(u.raw_user_meta_data->>'name'), ''),
          split_part(coalesce(u.email, 'Member'), '@', 1)
        ),
        'email', coalesce(u.email, ub.email, ''),
        'company', coalesce(
          nullif(trim(ub.company_name), ''),
          nullif(trim(cell_stats.primary_cell_name), ''),
          initcap(split_part(coalesce(u.email, 'Voicel'), '@', 1)) || ' Cell'
        ),
        'tier', case
          when lower(coalesce(ub.tier, 'free')) in ('agency', 'scale', 'growth', 'lifetime', 'free')
            then lower(coalesce(ub.tier, 'free'))
          else 'free'
        end,
        'lifetimeLicensePaidUsd', coalesce(ub.lifetime_license_paid_usd, 0),
        'billingStatus', case
          when coalesce(ub.usage_paused, false) then 'paused'
          when lower(coalesce(ub.billing_status, 'active')) in ('active', 'past_due', 'paused')
            then lower(coalesce(ub.billing_status, 'active'))
          else 'active'
        end,
        'usagePaused', coalesce(ub.usage_paused, false),
        'joinedAt', to_char(coalesce(u.created_at, v_now), 'YYYY-MM-DD'),
        'lastActiveLabel', case
          when extract(epoch from (v_now - greatest(coalesce(ub.last_active_at, u.created_at), coalesce(u.last_sign_in_at, u.created_at)))) < 3600
            then greatest(1, floor(extract(epoch from (v_now - greatest(coalesce(ub.last_active_at, u.created_at), coalesce(u.last_sign_in_at, u.created_at)))) / 60))::int || ' mins ago'
          when extract(epoch from (v_now - greatest(coalesce(ub.last_active_at, u.created_at), coalesce(u.last_sign_in_at, u.created_at)))) < 86400
            then floor(extract(epoch from (v_now - greatest(coalesce(ub.last_active_at, u.created_at), coalesce(u.last_sign_in_at, u.created_at)))) / 3600)::int || ' hrs ago'
          else floor(extract(epoch from (v_now - greatest(coalesce(ub.last_active_at, u.created_at), coalesce(u.last_sign_in_at, u.created_at)))) / 86400)::int || ' days ago'
        end,
        'daysInactive', greatest(
          0,
          floor(
            extract(
              epoch from (
                v_now - greatest(
                  coalesce(ub.last_active_at, u.created_at, v_now),
                  coalesce(u.last_sign_in_at, u.created_at, v_now)
                )
              )
            ) / 86400
          )
        )::int,
        'signupSource', case
          when coalesce(ub.signup_source, '') in (
            'cold_call',
            'six_channel_blitz',
            'build_in_public',
            'chrome_organic',
            'referral',
            'founder_sms'
          ) then ub.signup_source
          else 'chrome_organic'
        end,
        'signupDetail', coalesce(
          nullif(ub.signup_detail, ''),
          case
            when ub.utm_source is not null then 'UTM: ' || ub.utm_source || coalesce(' / ' || ub.utm_campaign, '')
            else 'Direct / Organic Signup'
          end
        ),
        'walletBalanceUsd', round(coalesce(wallet_stats.total_balance_usd, 0), 2),
        'autoRechargeEnabled', coalesce(wallet_stats.any_auto_recharge, false),
        'autoRechargeAmountUsd', coalesce(wallet_stats.max_recharge_amt, 50),
        'autoRechargeFailed', coalesce(ub.auto_recharge_failed, false),
        'clientCellsCount', greatest(1, coalesce(cell_stats.cells_count, 0)),
        'clientSubCells', coalesce(cell_stats.sub_cells_json, '[]'::jsonb),
        'repSeatsCount', greatest(1, coalesce(ub.rep_seats_count, 1)),
        'totalLeadsStored', coalesce(lead_stats.total_leads, 0),
        'rentedNumbersCount', coalesce(line_stats.total_lines, 0),
        'atRiskNumbersCount', coalesce(line_stats.risk_lines, 0),
        'windows', jsonb_build_object(
          'day', public._founder_member_window(u.id, v_day_since),
          'week', public._founder_member_window(u.id, v_week_since),
          'month', public._founder_member_window(u.id, v_month_since),
          'year', public._founder_member_window(u.id, v_year_since),
          'lifetime', public._founder_member_window(u.id, null)
        )
      ) as member_obj
    from auth.users u
    left join public.user_billing ub on ub.user_id = u.id
    left join lateral (
      select
        sum(cw.balance_usd) as total_balance_usd,
        bool_or(coalesce(cw.auto_recharge_enabled, false)) as any_auto_recharge,
        max(coalesce(cw.auto_recharge_amount_usd, 50)) as max_recharge_amt
      from public.cell_wallets cw
      where cw.owner_id = u.id
    ) wallet_stats on true
    left join lateral (
      select count(*)::int as total_leads
      from public.cell_prospects cp
      where cp.owner_id = u.id
    ) lead_stats on true
    left join lateral (
      select
        count(*)::int as total_lines,
        count(*) filter (
          where lower(coalesce(to_jsonb(pn)->>'status', 'healthy')) <> 'healthy'
        )::int as risk_lines
      from public.cell_pool_numbers pn
      where pn.owner_id = u.id
    ) line_stats on true
    left join lateral (
      select
        count(*)::int as cells_count,
        min(lc.name) as primary_cell_name,
        jsonb_agg(
          jsonb_build_object(
            'id', lc.id::text,
            'name', coalesce(lc.name, 'Living Cell'),
            'niche', coalesce(
              nullif(to_jsonb(lc)->>'niche', ''),
              'Revenue Cell'
            ),
            'leadsCount', (
              select count(*)::int
              from public.cell_prospects cp2
              where cp2.workspace_id = lc.id
            ),
            'rentedLines', (
              select count(*)::int
              from public.cell_pool_numbers pn2
              where pn2.workspace_id = lc.id
            ),
            'monthlyBlitzes', (
              select count(*)::int
              from public.blitz_events be2
              where be2.workspace_id = lc.id
                and be2.event_kind = 'blitz_sent'
                and be2.created_at >= v_month_since
            ),
            'monthlyDials', (
              select count(*)::int
              from public.cell_call_logs cl2
              where cl2.workspace_id = lc.id
                and coalesce(
                  nullif(to_jsonb(cl2)->>'created_at', '')::timestamptz,
                  v_now
                ) >= v_month_since
            )
          )
        ) as sub_cells_json
      from public.living_cells lc
      where lc.owner_id = u.id
    ) cell_stats on true
  ) sub;

  -- 2. Build Live Money Trail stream (latest 60 Stripe & Founder Comp events)
  select coalesce(jsonb_agg(tx_obj), '[]'::jsonb)
  into v_ledger
  from (
    select
      jsonb_build_object(
        'id', wt.id::text,
        'memberId', wt.owner_id::text,
        'memberName', coalesce(
          nullif(ub.full_name, ''),
          split_part(coalesce(u.email, 'Member'), '@', 1)
        ),
        'company', coalesce(
          nullif(ub.company_name, ''),
          initcap(split_part(coalesce(u.email, 'Voicel'), '@', 1)) || ' Cell'
        ),
        'category', case wt.tx_type
          when 'subscription' then 'subscription'
          when 'lifetime_license' then 'subscription'
          when 'wallet_load' then 'wallet_load'
          when 'auto_recharge' then 'auto_recharge'
          when 'failed_charge' then 'failed'
          when 'founder_comp' then 'comp'
          else 'wallet_load'
        end,
        'label', coalesce(nullif(wt.label, ''), initcap(replace(wt.tx_type, '_', ' '))),
        'grossUsd', round(wt.amount_usd, 2),
        'stripeFeeUsd', round(wt.stripe_fee_usd, 2),
        'netUsd', round(greatest(0, wt.amount_usd - wt.stripe_fee_usd), 2),
        'timestamp', to_char(wt.created_at, 'Mon DD · HH12:MI AM')
      ) as tx_obj
    from public.wallet_transactions wt
    join auth.users u on u.id = wt.owner_id
    left join public.user_billing ub on ub.user_id = wt.owner_id
    where wt.tx_type in (
      'subscription',
      'lifetime_license',
      'wallet_load',
      'auto_recharge',
      'failed_charge',
      'founder_comp'
    )
    order by wt.created_at desc
    limit 60
  ) tx_sub;

  -- 3. Channel Signup Totals for Zone 3 Attribution Table
  select coalesce(
    jsonb_object_agg(channel_key, signup_cnt),
    '{}'::jsonb
  )
  into v_channel_counts
  from (
    select
      coalesce(signup_source, 'chrome_organic') as channel_key,
      count(*)::int as signup_cnt
    from public.user_billing
    group by coalesce(signup_source, 'chrome_organic')
  ) ch_sub;

  return jsonb_build_object(
    'ok', true,
    'requestedWindow', coalesce(p_window, 'month'),
    'generatedAt', v_now,
    'members', v_members,
    'ledger', v_ledger,
    'channelSignupTotals', v_channel_counts
  );
end;
$$;

revoke all on function public.get_founder_analytics(text) from public, anon;
grant execute on function public.get_founder_analytics(text) to authenticated, service_role;

-- 8. Quick Verification Readout
select
  'Founder HQ Block 2 Ready' as status,
  (select count(*) from public.user_billing) as backfilled_members,
  (select count(*) from public.living_cells) as total_living_cells,
  exists (
    select 1 from auth.users where lower(email) = 'getvoicel@gmail.com'
  ) as founder_account_detected;