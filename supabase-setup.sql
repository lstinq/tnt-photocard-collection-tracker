begin;

create table if not exists public.photocard_catalog (
  id text primary key
);

insert into public.photocard_catalog (id)
values ('TIT-001'), ('TIT-002'), ('TIT-003')
on conflict (id) do nothing;

alter table public.photocard_catalog enable row level security;
revoke all on public.photocard_catalog from public, anon, authenticated;
grant select on public.photocard_catalog to anon, authenticated;
drop policy if exists "Anyone can read photocard IDs" on public.photocard_catalog;
create policy "Anyone can read photocard IDs" on public.photocard_catalog
  for select to anon, authenticated using (true);

create table if not exists public.wishlist_entries (
  user_id uuid not null references auth.users (id) on delete cascade,
  card_id text not null references public.photocard_catalog (id),
  created_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

alter table public.wishlist_entries enable row level security;
revoke all on public.wishlist_entries from public, anon, authenticated;
grant select, insert, delete on public.wishlist_entries to authenticated;

drop policy if exists "Users can read their own wishlist" on public.wishlist_entries;
create policy "Users can read their own wishlist" on public.wishlist_entries
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can add to their own wishlist" on public.wishlist_entries;
create policy "Users can add to their own wishlist" on public.wishlist_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove from their own wishlist" on public.wishlist_entries;
create policy "Users can remove from their own wishlist" on public.wishlist_entries
  for delete to authenticated using ((select auth.uid()) = user_id);

commit;
