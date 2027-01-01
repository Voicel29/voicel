alter table public.cell_landing_pages
  add column if not exists custom_domain text;

create unique index if not exists cell_landing_pages_custom_domain_idx
  on public.cell_landing_pages(custom_domain)
  where custom_domain is not null;
