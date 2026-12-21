begin;
create table public.messages (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 content text not null check (char_length(trim(content)) between 1 and 80),
 active boolean not null default true,
 display_date date,
 created_at timestamptz not null default now()
);
alter table public.messages enable row level security;
revoke all on public.messages from public, anon, authenticated;
grant select,insert,update,delete on public.messages to authenticated;
create policy own_notes on public.messages for all to authenticated
using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
commit;
