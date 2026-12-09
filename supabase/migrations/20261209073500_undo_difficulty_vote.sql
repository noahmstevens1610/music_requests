begin;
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
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_voter::text, 92741));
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


create or replace function public.undo_last_difficulty_vote(p_voter uuid,p_expected_id bigint)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  v public.difficulty_votes%rowtype;
  delta double precision;
begin
  if p_voter is null or p_expected_id is null then return null; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_voter::text,92741));
  select * into v from public.difficulty_votes where voter_id=p_voter order by id desc limit 1;
  if not found or v.id<>p_expected_id then return null; end if;
  -- Match the recording function's ordered dance row locks.
  perform 1 from public.difficulty_dances where id=v.dance_low for update;
  perform 1 from public.difficulty_dances where id=v.dance_high for update;
  delete from public.difficulty_votes where id=v.id and voter_id=p_voter;
  if not found then return null; end if;
  delta:=32*((v.outcome+1)/2.0-1.0/(1.0+power(10.0::double precision,(v.high_rating_before-v.low_rating_before)/400.0)));
  update public.difficulty_dances set rating=rating-delta,comparisons=comparisons-1 where id=v.dance_low;
  update public.difficulty_dances set rating=rating+delta,comparisons=comparisons-1 where id=v.dance_high;
  return jsonb_build_object('matchup',jsonb_build_array(v.dance_low,v.dance_high));
end;
$$;
revoke all on function public.undo_last_difficulty_vote(uuid,bigint) from public,anon,authenticated;
grant execute on function public.undo_last_difficulty_vote(uuid,bigint) to service_role;
create index if not exists difficulty_votes_voter_latest_idx on public.difficulty_votes(voter_id,id desc);
commit;
