begin;
create table if not exists public.difficulty_unknown_dances (
  voter_id uuid not null,
  dance_id uuid not null references public.difficulty_dances(id) on delete cascade,
  expires_at timestamptz not null default (now()+interval '24 hours'),
  primary key(voter_id,dance_id)
);
alter table public.difficulty_unknown_dances enable row level security;
revoke all on public.difficulty_unknown_dances from public,anon,authenticated;
grant select,insert,update,delete on public.difficulty_unknown_dances to service_role;
create index if not exists difficulty_unknown_dances_expiry_idx on public.difficulty_unknown_dances(expires_at);
create or replace function public.mark_difficulty_dance_unknown(p_voter uuid,p_dance uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if p_voter is null or p_dance is null or not exists(select 1 from public.difficulty_dances where id=p_dance and active) then return false; end if;
  delete from public.difficulty_unknown_dances where voter_id=p_voter and expires_at<=now();
  insert into public.difficulty_unknown_dances(voter_id,dance_id,expires_at) values(p_voter,p_dance,now()+interval '24 hours')
    on conflict(voter_id,dance_id) do update set expires_at=excluded.expires_at;
  return true;
end;
$$;
revoke all on function public.mark_difficulty_dance_unknown(uuid,uuid) from public,anon,authenticated;
grant execute on function public.mark_difficulty_dance_unknown(uuid,uuid) to service_role;
commit;
