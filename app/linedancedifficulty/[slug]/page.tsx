import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { danceFields, dancePath, danceIdFromPath, safeStepsheetUrl, technical, countsDisplay, wallsDisplay, type Dance, type Song } from "@/lib/dance-catalog";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string | string[] }> };

const loadDance = cache(async (slug:string):Promise<Dance|null>=>{
  const id=danceIdFromPath(slug);
  if(!id)return null;
  const {data,error}=await supabaseAdmin.from("difficulty_library_catalog").select(danceFields).eq("library_dance_id",id).maybeSingle();
  if(error)throw new Error("Unable to load dance profile.");
  return data as Dance|null;
});

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const d=await loadDance((await params).slug);
  if(!d)return {title:"Dance not found | Big Iron Country Swing"};
  return {title:d.name+" | Big Iron Line Dance Index",description:[d.name,d.choreographer?"Choreographed by "+d.choreographer:null,technical(d),"Stepsheet, difficulty ratings, original songs and song swaps."].filter(Boolean).join(" · "),alternates:{canonical:"https://bigironswing.com"+dancePath(d)}};
}

function SongList({title,songs}:{title:string;songs:Song[]}){
  return <section className="border border-white/15 bg-[#0d0d0d] p-5 sm:p-7"><h2 className="font-heading text-3xl uppercase">{title}</h2>
    {songs.length?<ul className="mt-5 divide-y divide-white/10">{songs.map(s=><li key={s.id} className="flex flex-wrap items-center justify-between gap-4 py-4"><div><p className="font-bold">{s.track_name}</p><p className="mt-1 text-sm text-white/55">{s.artist_name}</p></div>{/^[A-Za-z0-9]{22}$/.test(s.spotify_track_id)&&<a href={"https://open.spotify.com/track/"+s.spotify_track_id} target="_blank" rel="noopener noreferrer" className="border border-white/20 px-3 py-2 text-xs font-bold uppercase tracking-wider hover:border-[#c4202f]">Listen on Spotify ↗</a>}</li>)}</ul>:<p className="mt-4 text-sm text-white/55">None listed.</p>}
  </section>;
}

export default async function DanceProfile({params,searchParams}:Props){
  const {slug}=await params;
  const d=await loadDance(slug);
  if(!d)notFound();
  if(dancePath(d)!=="/linedancedifficulty/"+slug)redirect(dancePath(d));
  const tab=(await searchParams).tab==="votes"?"votes":"overview";
  const stepsheet=safeStepsheetUrl(d.stepsheet_url);
  const rated=d.seed_elo!==null;
  const stats=[["Counts",countsDisplay(d)],["Walls",wallsDisplay(d)],["Tags",d.tags],["Restarts",d.restarts]] as const;
  const original=d.songs.filter(s=>s.is_original_song===true);
  const swaps=d.songs.filter(s=>s.is_original_song===false);
  const other=d.songs.filter(s=>s.is_original_song==null);
  const voteResult=tab==="votes"?await supabaseAdmin.from("dance_request_vote_totals").select("total_votes,archived_votes,current_votes").eq("line_dance_id",d.library_dance_id).maybeSingle():null;
  const totals=voteResult&&!voteResult.error?voteResult.data:null;
  const tabStyle="border border-white/20 px-4 py-3 text-xs font-bold uppercase tracking-wider hover:border-[#c4202f]";
  return <main className="min-h-screen bg-black text-white">
    <header className="border-b border-[#c4202f]/50"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8"><Link href="/" className="text-sm font-black uppercase tracking-widest"><span className="mr-3 text-[#e04b59]">★</span>Big Iron Country Swing</Link><Link href="/linedancedifficulty?tab=rankings" className="text-xs font-bold uppercase tracking-widest text-white/65 hover:text-white">← All dances</Link></div></header>
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-xs font-black uppercase tracking-[.25em] text-[#e67d86]">The Big Iron dance index</p>
      <h1 className="font-heading mt-4 break-words text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[.9] tracking-tight">{d.name}</h1>
      <p className="mt-5 text-lg text-white/75">Choreographer: {d.choreographer||"Not listed"}</p>
      {d.also_known_as&&<p className="mt-1 text-sm text-white/55">Also known as: {d.also_known_as}</p>}
      <div className="mt-6 flex flex-wrap gap-3">{stepsheet?<a href={stepsheet} target="_blank" rel="noopener noreferrer" className="bg-[#c4202f] px-5 py-3 text-sm font-bold uppercase tracking-wider hover:bg-[#a71a27]">View Stepsheet ↗</a>:<span className="border border-white/15 px-5 py-3 text-sm text-white/55">Stepsheet not listed</span>}<Link href="/linedancedifficulty" className="border border-white/20 px-5 py-3 text-sm font-bold uppercase tracking-wider hover:border-[#c4202f]">Go to voting</Link></div>
      <nav className="mt-8 flex flex-wrap gap-3" aria-label="Dance profile sections"><Link href={dancePath(d)} aria-current={tab==="overview"?"page":undefined} className={tabStyle+(tab==="overview"?" bg-[#c4202f] border-[#c4202f]":"")}>Overview</Link><Link href={dancePath(d)+"?tab=votes"} aria-current={tab==="votes"?"page":undefined} className={tabStyle+(tab==="votes"?" bg-[#c4202f] border-[#c4202f]":"")}>Request votes</Link></nav>
      {tab==="overview"?<>
      <section className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Choreography statistics">{stats.map(([label,value])=><div key={label} className="border border-white/15 bg-[#0d0d0d] p-5"><p className="text-xs font-bold uppercase tracking-widest text-white/50">{label}</p><p className="mt-2 break-words text-xl font-bold tabular-nums sm:text-3xl">{value??"—"}</p>{value===null&&<p className="text-xs text-white/45">Not listed</p>}</div>)}</section>
      <section className="mt-8 border border-white/15 bg-[#0d0d0d] p-5 sm:p-7"><h2 className="font-heading text-3xl uppercase">Difficulty ratings</h2><div className="mt-6 grid gap-6 sm:grid-cols-3">
        <div><p className="text-xs font-bold uppercase tracking-wider text-white/50">Stepsheet difficulty</p><p className="mt-2 text-xl font-bold">{technical(d)}</p></div>
        <div><p className="text-xs font-bold uppercase tracking-wider text-white/50">Starting Elo</p><p className="mt-2 text-3xl font-bold tabular-nums">{d.seed_elo??"—"}</p></div>
        <div><p className="text-xs font-bold uppercase tracking-wider text-white/50">Current community Elo</p><p className="mt-2 text-3xl font-bold tabular-nums text-[#e67d86]">{rated?Math.round(d.rating):"—"}</p><p className="mt-1 text-xs text-white/55">{d.comparisons} comparisons{rated&&d.comparisons<10?" · provisional":""}</p></div>
      </div><p className="mt-5 text-sm text-white/60">{d.poll_enabled?"Eligible for public voting.":"Not currently eligible for public voting."} {rated?"Community votes adjust the starting rating.":"Awaiting stepsheet classification."}</p></section>
      <div className="mt-8 grid gap-4 md:grid-cols-2"><SongList title="Original songs" songs={original}/><SongList title="Song swaps" songs={swaps}/>{other.length>0&&<SongList title="Other connected songs" songs={other}/>}</div>
      </>:<section className="mt-8 border border-white/15 bg-[#0d0d0d] p-5 sm:p-7"><h2 className="font-heading text-3xl uppercase">Total song request votes</h2><p className="mt-2 text-sm text-white/60">Combined request votes for this choreography across original songs and song swaps, across all recorded events.</p>
        {totals?<><p className="mt-6 text-5xl font-black tabular-nums text-[#e67d86]">{Number(totals.total_votes).toLocaleString("en-US")}</p><p className="mt-1 text-sm text-white/60">Recorded request votes</p><div className="mt-6 grid grid-cols-2 gap-4"><div className="border border-white/15 p-4"><p className="text-xs font-bold uppercase tracking-wider text-white/50">Archived events</p><p className="mt-2 text-2xl font-bold tabular-nums">{Number(totals.archived_votes).toLocaleString("en-US")}</p></div><div className="border border-white/15 p-4"><p className="text-xs font-bold uppercase tracking-wider text-white/50">Unarchived requests</p><p className="mt-2 text-2xl font-bold tabular-nums">{Number(totals.current_votes).toLocaleString("en-US")}</p></div></div></>:<p role="status" className="mt-5 text-sm text-white/60">Request vote totals are temporarily unavailable.</p>}
        <p className="mt-5 text-xs leading-5 text-white/55">Older requests without a saved dance or Spotify ID are counted only when their song title and artist uniquely match a dance. Unmatched or ambiguous records are excluded. These votes are separate from difficulty comparisons and do not affect Elo.</p>
      </section>}
      <Link href="/linedancedifficulty?tab=rankings" className="mt-10 inline-block text-sm font-bold uppercase tracking-wider text-[#e67d86] hover:underline">← Browse the dance index</Link>
    </div>
  </main>;
}
