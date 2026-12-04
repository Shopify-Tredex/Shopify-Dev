create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  partner_code text not null unique,
  services text,
  skills text,
  personal_email text,
  experience_years integer check (experience_years is null or experience_years >= 0),
  stores_handled integer check (stores_handled is null or stores_handled >= 0),
  website text,
  status text not null default 'active' check (status in ('active','pending','inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.partners
  add column if not exists skills text,
  add column if not exists personal_email text,
  add column if not exists experience_years integer check (experience_years is null or experience_years >= 0),
  add column if not exists stores_handled integer check (stores_handled is null or stores_handled >= 0);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_partners_updated_at on public.partners;
create trigger set_partners_updated_at
before update on public.partners
for each row execute function public.set_updated_at();

alter table public.partners enable row level security;

drop policy if exists "Public can verify active partners" on public.partners;

drop policy if exists "Admins can read all partners" on public.partners;
create policy "Admins can read all partners"
  on public.partners for select
  to authenticated
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');

drop policy if exists "Admins can insert partners" on public.partners;
create policy "Admins can insert partners"
  on public.partners for insert
  to authenticated
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');

drop policy if exists "Admins can update partners" on public.partners;
create policy "Admins can update partners"
  on public.partners for update
  to authenticated
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin')
  with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');

drop policy if exists "Admins can delete partners" on public.partners;
create policy "Admins can delete partners"
  on public.partners for delete
  to authenticated
  using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');

revoke all on table public.partners from public, anon;
grant select, insert, update, delete on table public.partners to authenticated;

create or replace function public.verify_partner(p_partner_id text)
returns table (
  name text,
  partner_code text,
  skills text,
  services text,
  personal_email text,
  experience_years integer,
  stores_handled integer,
  website text,
  status text
)
language sql
security definer
set search_path = ''
as $$
  select
    p.name,
    p.partner_code,
    p.skills,
    p.services,
    p.personal_email,
    p.experience_years,
    p.stores_handled,
    p.website,
    p.status
  from public.partners as p
  where p.partner_code = p_partner_id
    and p.status = 'active'
  limit 1;
$$;

revoke all on function public.verify_partner(text) from public;
grant execute on function public.verify_partner(text) to anon, authenticated;

insert into public.partners (name, partner_code, services, website, status)
values ('Masive Digitals', '4933475', 'Shopify Premier Partner - Email Marketing - Store Development', 'https://shopify.com', 'active')
ON CONFLICT (partner_code) do nothing;
