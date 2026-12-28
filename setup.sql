begin;
create table if not exists public.cleaning (
 id int primary key check(id=1),
 owner uuid not null references auth.users(id),
 rev bigint not null default 0,
 data jsonb
);
alter table public.cleaning enable row level security;
revoke all on public.cleaning from public, anon, authenticated;
grant select,update(rev,data) on public.cleaning to authenticated;
drop policy if exists only_owner on public.cleaning;
create policy only_owner on public.cleaning for all to authenticated
using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
do $$
begin
 if (select count(*) from auth.users)<>1 then
 raise exception 'Pontosan egy felhasználó szükséges.';
 end if;
 insert into public.cleaning(id,owner) select 1,id from auth.users on conflict do nothing;
end $$;
commit;
