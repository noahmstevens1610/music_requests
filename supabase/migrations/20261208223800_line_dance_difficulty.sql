-- Independent line dance difficulty catalog and community Elo poll.
begin;
create table if not exists public.difficulty_dances (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) between 1 and 150),
  choreographer text,
  stepsheet_url text,
  technical_level smallint check (technical_level between 1 and 5),
  technical_sublevel smallint check (technical_sublevel between 1 and 3),
  rating double precision not null default 1000,
  comparisons integer not null default 0 check (comparisons >= 0),
  active boolean not null default true,
  check (technical_sublevel is null or technical_level is not null)
);
create table if not exists public.difficulty_votes (
  id bigint generated always as identity primary key,
  voter_id uuid not null,
  dance_low uuid not null references public.difficulty_dances(id),
  dance_high uuid not null references public.difficulty_dances(id),
  outcome smallint not null check (outcome in (-1,0,1)),
  low_rating_before double precision not null,
  high_rating_before double precision not null,
  created_at timestamptz not null default now(),
  check (dance_low < dance_high),
  unique(voter_id, dance_low, dance_high)
);
alter table public.difficulty_dances enable row level security;
alter table public.difficulty_votes enable row level security;
revoke all on public.difficulty_dances, public.difficulty_votes from anon, authenticated;
grant select, insert, update, delete on public.difficulty_dances, public.difficulty_votes to service_role;
grant usage, select on sequence public.difficulty_votes_id_seq to service_role;

-- p_choice: 1 means A is harder, -1 means B is harder, 0 means equal.
-- Sorted locks prevent concurrent updates from losing ratings.
create or replace function public.record_difficulty_vote(
  p_voter uuid, p_a uuid, p_b uuid, p_choice integer
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
  lo uuid := least(p_a,p_b);
  hi uuid := greatest(p_a,p_b);
  rlo double precision;
  rhi double precision;
  delta double precision;
  result_for_low integer;
  inserted_id bigint;
begin
  if p_voter is null or p_a is null or p_b is null or p_a = p_b or
     p_choice is null or p_choice not in (-1,0,1) then
    raise exception 'Invalid comparison' using errcode = '22023';
  end if;
  select rating into rlo from public.difficulty_dances where id=lo and active for update;
  if not found then raise exception 'Dance unavailable' using errcode='22023'; end if;
  select rating into rhi from public.difficulty_dances where id=hi and active for update;
  if not found then raise exception 'Dance unavailable' using errcode='22023'; end if;
  result_for_low := case when p_a=lo then p_choice else -p_choice end;
  insert into public.difficulty_votes(voter_id,dance_low,dance_high,outcome,low_rating_before,high_rating_before)
    values(p_voter,lo,hi,result_for_low,rlo,rhi)
    on conflict(voter_id,dance_low,dance_high) do nothing returning id into inserted_id;
  if inserted_id is null then return false; end if;
  delta := 32 * ((result_for_low + 1) / 2.0 - 1.0 / (1.0 + power(10.0::double precision,(rhi-rlo)/400.0)));
  update public.difficulty_dances set rating = rating + delta, comparisons = comparisons + 1 where id=lo;
  update public.difficulty_dances set rating = rating - delta, comparisons = comparisons + 1 where id=hi;
  return true;
end;
$$;
revoke all on function public.record_difficulty_vote(uuid,uuid,uuid,integer) from public, anon, authenticated;
grant execute on function public.record_difficulty_vote(uuid,uuid,uuid,integer) to service_role;

-- Starter catalog only; no fabricated technical levels or historical votes.
insert into public.difficulty_dances(name) values
 ('Esther'), ('Shivers'), ('Bumper to Bumper'), ('Copperhead Road'),
 ('Stuck Like Glue'), ('Electric Slide'), ('Cotton Eye Joe')
on conflict(name) do nothing;
commit;
