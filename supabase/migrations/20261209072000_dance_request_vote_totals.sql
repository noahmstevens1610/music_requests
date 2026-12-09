begin;
alter table public.request_history add column if not exists spotify_track_id text, add column if not exists selected_line_dance_id uuid;

-- Keep identifiers when the existing archive RPC copies a request, before it deletes the live row.
-- Preserve explicitly provided identifiers if a history row is inserted without a corresponding live request.
create or replace function public.capture_request_history_identifiers()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if exists(select 1 from public.requests r where r.id=new.request_id) then
    select coalesce(new.spotify_track_id,r.spotify_track_id),coalesce(new.selected_line_dance_id,r.selected_line_dance_id)
    into new.spotify_track_id,new.selected_line_dance_id
    from public.requests r where r.id=new.request_id;
  end if;
  return new;
end;
$$;
revoke all on function public.capture_request_history_identifiers() from public,anon,authenticated;
grant execute on function public.capture_request_history_identifiers() to service_role;
create trigger request_history_capture_identifiers before insert on public.request_history for each row execute function public.capture_request_history_identifiers();

create or replace view public.dance_request_vote_totals with (security_invoker=true) as
with by_track as (
  select spotify_track_id, min(line_dance_id::text)::uuid as dance_id from public.line_dance_songs
  where spotify_track_id is not null and spotify_track_id<>'' group by spotify_track_id having count(distinct line_dance_id)=1
), by_name as (
  select lower(trim(track_name)) as track_key,lower(trim(artist_name)) as artist_key,min(line_dance_id::text)::uuid as dance_id
  from public.line_dance_songs where trim(track_name)<>'' and trim(artist_name)<>'' group by 1,2 having count(distinct line_dance_id)=1
), requests_combined as (
  select r.id as request_id,r.selected_line_dance_id,r.spotify_track_id,r.track_name,r.artist_name,r.votes,false as archived
  from public.requests r where r.request_type='line_dance' and not exists(select 1 from public.request_history h where h.request_id=r.id)
  union all
  select h.request_id,h.selected_line_dance_id,h.spotify_track_id,h.track_name,h.artist_name,h.votes,true
  from public.request_history h where h.request_type='line_dance'
), attributed as (
  select coalesce(r.selected_line_dance_id,t.dance_id,n.dance_id) as dance_id,r.votes,r.archived
  from requests_combined r
  left join by_track t on r.spotify_track_id=t.spotify_track_id
  left join by_name n on nullif(r.spotify_track_id,'') is null and lower(trim(r.track_name))=n.track_key and lower(trim(r.artist_name))=n.artist_key
)
select l.id as line_dance_id,
  coalesce(sum(a.votes),0)::bigint as total_votes,
  coalesce(sum(a.votes) filter(where a.archived),0)::bigint as archived_votes,
  coalesce(sum(a.votes) filter(where not a.archived),0)::bigint as current_votes
from public.line_dances l left join attributed a on a.dance_id=l.id group by l.id;
revoke all on public.dance_request_vote_totals from public,anon,authenticated;
grant select on public.dance_request_vote_totals to service_role;
commit;
