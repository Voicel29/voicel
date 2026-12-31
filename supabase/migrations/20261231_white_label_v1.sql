-- Level 1 White-Label Step 1 & Step 2 foundation

create table if not exists public.agency_white_labels (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique,
  slug text not null unique,
  brand_name text not null,
  logo_url text,
  accent_hex text not null default '#2DD4BF',
  support_email text,
  custom_domain text unique,
  hide_voicel_branding boolean not null default true,
  allow_client_wallet_topup boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$ begin
  alter table public.agency_white_labels
    add constraint agency_white_labels_slug_format
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
exception when duplicate_object then null;
end $$;

alter table public.agency_white_labels enable row level security;

drop policy if exists "Agency owners manage their white label" on public.agency_white_labels;
create policy "Agency owners manage their white label"
  on public.agency_white_labels
  for all
  to authenticated
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create table if not exists public.cell_members (
  id uuid primary key default gen_random_uuid(),
  agency_owner_id uuid not null,
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  member_user_id uuid,
  member_email text not null,
  member_name text,
  role text not null check (role in ('agency_team', 'client_viewer')),
  invite_token text unique,
  status text not null default 'active'
    check (status in ('invited', 'active', 'revoked')),
  permissions jsonb not null default
    '{"allowOutbound": false, "allowWalletTopup": false}'::jsonb,
  created_at timestamptz not null default now(),
  constraint cell_members_workspace_email_unique unique (workspace_id, member_email)
);

alter table public.cell_members enable row level security;

drop policy if exists "Agency owners manage cell members" on public.cell_members;
create policy "Agency owners manage cell members"
  on public.cell_members
  for all
  to authenticated
  using (auth.uid() = agency_owner_id)
  with check (auth.uid() = agency_owner_id);

drop policy if exists "Members read their own membership" on public.cell_members;
create policy "Members read their own membership"
  on public.cell_members
  for select
  to authenticated
  using (auth.uid() = member_user_id);

create index if not exists agency_white_labels_custom_domain_idx
  on public.agency_white_labels(custom_domain);
create index if not exists cell_members_member_email_idx
  on public.cell_members(member_email);
create index if not exists cell_members_member_user_id_idx
  on public.cell_members(member_user_id);
create index if not exists cell_members_agency_owner_id_idx
  on public.cell_members(agency_owner_id);
