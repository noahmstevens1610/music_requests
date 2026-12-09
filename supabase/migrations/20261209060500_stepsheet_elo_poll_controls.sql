begin;
alter table public.line_dances add column if not exists poll_enabled boolean not null default false;
alter table public.line_dances add constraint line_dances_poll_requires_stepsheet check (not poll_enabled or (technical_level is not null and technical_sublevel is not null));
alter table public.difficulty_dances add column if not exists seed_elo integer;
alter table public.difficulty_dances alter column active set default false;

-- Fifteen equal steps, centered on Medium Improver = 1000.
create or replace function public.stepsheet_seed(p_level integer,p_sublevel integer)
returns integer language sql immutable strict security invoker set search_path='' as $$
  select 300+100*((p_level-1)*3+p_sublevel-1);
$$;
revoke all on function public.stepsheet_seed(integer,integer) from public,anon,authenticated;
grant execute on function public.stepsheet_seed(integer,integer) to service_role;

-- Initial seed plus accumulated community adjustment; never erase vote history.
create or replace function public.sync_difficulty_catalog()
returns void language sql security invoker set search_path='' as $$
  insert into public.difficulty_dances(name,library_dance_id,seed_elo,rating,active)
  select left(trim(l.name),150), l.id::text, public.stepsheet_seed(l.technical_level,l.technical_sublevel),
    coalesce(public.stepsheet_seed(l.technical_level,l.technical_sublevel),1000),
    l.poll_enabled and l.technical_level is not null and l.technical_sublevel is not null
  from public.line_dances l where length(trim(l.name))>0
    and not exists(select 1 from public.difficulty_dances d where d.library_dance_id=l.id::text)
  on conflict(library_dance_id) do nothing;
$$;

create or replace function public.update_difficulty_from_library()
returns trigger language plpgsql security invoker set search_path='' as $$
declare seed integer := public.stepsheet_seed(new.technical_level,new.technical_sublevel);
begin
  insert into public.difficulty_dances(name,library_dance_id,seed_elo,rating,active)
  values(left(trim(new.name),150),new.id::text,seed,coalesce(seed,1000),
         new.poll_enabled and seed is not null)
  on conflict(library_dance_id) do update
  set rating=public.difficulty_dances.rating+coalesce(excluded.seed_elo,1000)-coalesce(public.difficulty_dances.seed_elo,1000),
      seed_elo=excluded.seed_elo,active=excluded.active;
  return new;
end;
$$;
revoke all on function public.update_difficulty_from_library() from public,anon,authenticated;
grant execute on function public.update_difficulty_from_library() to service_role;
create trigger line_dances_sync_difficulty after insert or update of technical_level,technical_sublevel,poll_enabled on public.line_dances for each row execute function public.update_difficulty_from_library();
select public.sync_difficulty_catalog();
update public.difficulty_dances d
set rating=d.rating+coalesce(public.stepsheet_seed(l.technical_level,l.technical_sublevel),1000)-coalesce(d.seed_elo,1000),
    seed_elo=public.stepsheet_seed(l.technical_level,l.technical_sublevel),
    active=l.poll_enabled and l.technical_level is not null and l.technical_sublevel is not null
from public.line_dances l where d.library_dance_id=l.id::text;

create or replace view public.difficulty_library_catalog
with (security_invoker=true) as
select d.id, l.id::text as library_dance_id, l.name, l.also_known_as,
       l.choreographer, l.counts, l.walls, l.technical_level, l.technical_sublevel,
       d.stepsheet_url, d.rating, d.comparisons,
       coalesce(s.songs,'[]'::jsonb) as songs, l.tags, l.restarts, d.active as poll_enabled, d.seed_elo
from public.difficulty_dances d
join public.line_dances l on l.id::text=d.library_dance_id
left join lateral (
  select jsonb_agg(jsonb_build_object('id',s.id,'spotify_track_id',s.spotify_track_id,
    'track_name',s.track_name,'artist_name',s.artist_name,'is_original_song',s.is_original_song)
    order by s.is_original_song desc nulls last,s.track_name,s.id) as songs
  from public.line_dance_songs s where s.line_dance_id=l.id
) s on true
;
revoke all on public.difficulty_library_catalog from public, anon, authenticated;
grant select on public.difficulty_library_catalog to service_role;

commit;
