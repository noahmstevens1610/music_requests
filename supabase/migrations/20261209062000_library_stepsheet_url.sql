begin;
alter table public.line_dances add column if not exists stepsheet_url text;
update public.line_dances l set stepsheet_url=d.stepsheet_url from public.difficulty_dances d where d.library_dance_id=l.id::text and l.stepsheet_url is null and d.stepsheet_url ~* '^https?://[^[:space:]]+$';
create or replace view public.difficulty_library_catalog
with (security_invoker=true) as
select d.id, l.id::text as library_dance_id, l.name, l.also_known_as,
       l.choreographer, l.counts, l.walls, l.technical_level, l.technical_sublevel,
       l.stepsheet_url, d.rating, d.comparisons,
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


create or replace view public.difficulty_catalog
with (security_invoker=true) as
select d.id, l.id::text as library_dance_id, l.name, l.also_known_as,
       l.choreographer, l.counts, l.walls, l.technical_level, l.technical_sublevel,
       l.stepsheet_url, d.rating, d.comparisons,
       coalesce(s.songs,'[]'::jsonb) as songs, l.tags, l.restarts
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
