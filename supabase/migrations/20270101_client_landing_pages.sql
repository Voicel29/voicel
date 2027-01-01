create table if not exists public.cell_landing_pages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  prospect_id uuid references public.cell_prospects(id) on delete set null,
  business_name text not null,
  niche text not null default '',
  slug text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  trigger_ai_zoe boolean not null default false,
  calendar_slug text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  page_config jsonb not null default '{}'::jsonb,
  views_count integer not null default 0,
  leads_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cell_landing_pages_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create unique index if not exists cell_landing_pages_slug_idx
  on public.cell_landing_pages(slug);
create index if not exists cell_landing_pages_workspace_idx
  on public.cell_landing_pages(workspace_id, status, created_at desc);
create index if not exists cell_landing_pages_prospect_idx
  on public.cell_landing_pages(prospect_id)
  where prospect_id is not null;

create table if not exists public.cell_landing_page_submissions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.living_cells(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  landing_page_id uuid not null references public.cell_landing_pages(id) on delete cascade,
  prospect_id uuid references public.cell_prospects(id) on delete set null,
  name text not null,
  phone text not null,
  phone_e164 text,
  email text not null default '',
  service_needed text not null default '',
  notes text not null default '',
  source_ip text not null default '',
  zoe_dispatched boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists cell_landing_page_submissions_page_idx
  on public.cell_landing_page_submissions(landing_page_id, created_at desc);
create index if not exists cell_landing_page_submissions_workspace_idx
  on public.cell_landing_page_submissions(workspace_id, created_at desc);
create index if not exists cell_landing_page_submissions_phone_idx
  on public.cell_landing_page_submissions(phone_e164)
  where phone_e164 is not null;

alter table public.cell_landing_pages enable row level security;
alter table public.cell_landing_page_submissions enable row level security;

drop policy if exists "Public published landing pages are readable" on public.cell_landing_pages;
create policy "Public published landing pages are readable"
  on public.cell_landing_pages
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Owners and members manage landing pages" on public.cell_landing_pages;
create policy "Owners and members manage landing pages"
  on public.cell_landing_pages
  for all
  to authenticated
  using (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_landing_pages.workspace_id
        and lc.owner_id = auth.uid()
    )
    or exists (
      select 1 from public.cell_members cm
      where cm.workspace_id = cell_landing_pages.workspace_id
        and cm.status = 'active'
        and (
          cm.member_user_id = auth.uid()
          or cm.member_email = lower(coalesce(auth.jwt()->>'email', ''))
        )
    )
  )
  with check (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_landing_pages.workspace_id
        and lc.owner_id = auth.uid()
    )
  );

drop policy if exists "Public can submit published landing forms" on public.cell_landing_page_submissions;
create policy "Public can submit published landing forms"
  on public.cell_landing_page_submissions
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.cell_landing_pages lp
      where lp.id = cell_landing_page_submissions.landing_page_id
        and lp.status = 'published'
    )
  );

drop policy if exists "Owners and members read landing submissions" on public.cell_landing_page_submissions;
create policy "Owners and members read landing submissions"
  on public.cell_landing_page_submissions
  for select
  to authenticated
  using (
    exists (
      select 1 from public.living_cells lc
      where lc.id = cell_landing_page_submissions.workspace_id
        and lc.owner_id = auth.uid()
    )
    or exists (
      select 1 from public.cell_members cm
      where cm.workspace_id = cell_landing_page_submissions.workspace_id
        and cm.status = 'active'
        and (
          cm.member_user_id = auth.uid()
          or cm.member_email = lower(coalesce(auth.jwt()->>'email', ''))
        )
    )
  );

grant select on public.cell_landing_pages to anon, authenticated;
grant select, insert, update, delete on public.cell_landing_pages to authenticated;
grant insert on public.cell_landing_page_submissions to anon, authenticated;
grant select on public.cell_landing_page_submissions to authenticated;
