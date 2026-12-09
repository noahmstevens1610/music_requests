-- Use the existing choreography library as the only source of dance metadata.
-- Run after 20261208223800_line_dance_difficulty.sql.
begin;
alter table public.line_dances
  add column if not exists choreographer text,
  add column if not exists counts integer check (counts > 0),
  add column if not exists walls integer check (walls > 0),
  add column if not exists technical_level smallint check (technical_level between 1 and 5),
  add column if not exists technical_sublevel smallint check (technical_sublevel between 1 and 3);

-- Keep old vote IDs stable. Do not impose a foreign key that could block the
-- existing library's delete operation; missing library entries disappear from the public view.
alter table public.difficulty_dances
  add column if not exists library_dance_id text unique;
alter table public.difficulty_dances drop constraint if exists difficulty_dances_name_key;

-- Match only unambiguous existing starter rows with no votes. Leave other
-- historical rows untouched for manual review, rather than guessing identities.
update public.difficulty_dances d
set library_dance_id = l.id::text
from public.line_dances l
where d.library_dance_id is null and d.comparisons = 0
  and lower(trim(d.name)) = lower(trim(l.name))
  and (select count(*) from public.line_dances x where lower(trim(x.name))=lower(trim(l.name)))=1
  and (select count(*) from public.difficulty_dances x where lower(trim(x.name))=lower(trim(d.name)))=1
  and not exists (select 1 from public.difficulty_dances x where x.library_dance_id=l.id::text);

-- New library entries become eligible automatically. Ratings remain attached
-- to immutable library IDs when names or songs change.
create or replace function public.sync_difficulty_catalog()
returns void language sql security invoker set search_path = ''
as $$
  insert into public.difficulty_dances(name,library_dance_id)
  select left(trim(l.name),150), l.id::text from public.line_dances l
  where length(trim(l.name)) > 0
    and not exists(select 1 from public.difficulty_dances d where d.library_dance_id=l.id::text)
  on conflict(library_dance_id) do nothing;
$$;
revoke all on function public.sync_difficulty_catalog() from public, anon, authenticated;
grant execute on function public.sync_difficulty_catalog() to service_role;
select public.sync_difficulty_catalog();

create or replace view public.difficulty_catalog
with (security_invoker=true) as
select d.id, l.id::text as library_dance_id, l.name, l.also_known_as,
       l.choreographer, l.counts, l.walls, l.technical_level, l.technical_sublevel,
       d.stepsheet_url, d.rating, d.comparisons,
       coalesce(s.songs,'[]'::jsonb) as songs
from public.difficulty_dances d
join public.line_dances l on l.id::text=d.library_dance_id
left join lateral (
  select jsonb_agg(jsonb_build_object('id',s.id,'spotify_track_id',s.spotify_track_id,
    'track_name',s.track_name,'artist_name',s.artist_name,'is_original_song',s.is_original_song)
    order by s.is_original_song desc nulls last,s.track_name,s.id) as songs
  from public.line_dance_songs s where s.line_dance_id=l.id
) s on true
where d.active;
revoke all on public.difficulty_catalog from public, anon, authenticated;
grant select on public.difficulty_catalog to service_role;
commit;
