"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Song = { id: string; spotify_track_id: string; track_name: string; artist_name: string; is_original_song: boolean | null };
type Dance = { id: string; library_dance_id: string; name: string; also_known_as: string | null; counts: number | null; walls: number | null; tags: number | null; restarts: number | null; songs: Song[]; choreographer: string | null; stepsheet_url: string | null; technical_level: number | null; technical_sublevel: number | null; rating: number; comparisons: number; poll_enabled: boolean; seed_elo: number | null };
type Poll = { dances: Dance[]; matchup: string[] | null; votesCast: number };
const levels = ["Absolute Beginner","Beginner","Improver","Intermediate","Advanced"];
const sublevels = ["Low","Medium","High"];
function technical(d: Dance) {
  return d.technical_level ? [d.technical_sublevel ? sublevels[d.technical_sublevel-1] : "", levels[d.technical_level-1]].filter(Boolean).join(" ") : "Unclassified";
}
function structure(d: Dance) { return [d.counts ? `${d.counts} counts` : null, d.walls ? `${d.walls} walls` : null].filter(Boolean).join(" · "); }
function safeStepsheetUrl(value: string | null) {
  if(!value)return null;
  try { const url=new URL(value); return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.href:null; } catch { return null; }
}
function DanceDetails({dance:d}:{dance:Dance}) {
  const stepsheet=safeStepsheetUrl(d.stepsheet_url);
  const original=d.songs.filter(s=>s.is_original_song===true);
  const swaps=d.songs.filter(s=>s.is_original_song===false);
  const unspecified=d.songs.filter(s=>s.is_original_song==null);
  return <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 text-sm text-white/65 sm:grid-cols-2">
    <dl className="space-y-2"><div><dt className="text-xs uppercase tracking-wider text-white/45">Choreographer</dt><dd>{d.choreographer||"Not listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Counts / walls</dt><dd>{d.counts??"Not listed"} / {d.walls??"Not listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Tags / restarts</dt><dd>{d.tags??"Not listed"} / {d.restarts??"Not listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Also known as</dt><dd>{d.also_known_as||"None listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Stepsheet</dt><dd>{stepsheet?<a className="underline decoration-white/30 underline-offset-2 hover:text-white" href={stepsheet} target="_blank" rel="noopener noreferrer">View stepsheet ↗</a>:"Not listed"}</dd></div></dl>
    <div className="space-y-3">{[{title:"Original song",songs:original},{title:"Song swaps",songs:swaps},{title:"Other connected songs",songs:unspecified}].filter(g=>g.title!=="Other connected songs"||g.songs.length).map(g=><div key={g.title}><h4 className="text-xs font-bold uppercase tracking-wider text-white/45">{g.title}</h4>{g.songs.length?<ul className="mt-1 space-y-1">{g.songs.map(s=><li key={s.id}>{/^[A-Za-z0-9]{22}$/.test(s.spotify_track_id)?<a className="underline decoration-white/30 underline-offset-2 hover:text-white" href={"https://open.spotify.com/track/"+s.spotify_track_id} target="_blank" rel="noreferrer">{s.track_name} — {s.artist_name}</a>:<span>{s.track_name} — {s.artist_name}</span>}</li>)}</ul>:<p>None listed</p>}</div>)}</div>
  </div>;
}
const button = "border border-white/20 px-5 py-3 text-xs font-black uppercase tracking-wider transition hover:border-[#c4202f] hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed";
export default function DifficultyPoll() {
  const [data,setData]=useState<Poll|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [query,setQuery]=useState("");
  const [skipped,setSkipped]=useState<string[]>([]);
  const [notice,setNotice]=useState("");
  const [tab,setTab]=useState<"poll"|"rankings">("poll");
  const load=useCallback(async()=>{
    const response=await fetch("/api/line-dance-difficulty",{cache:"no-store"});
    const result=await response.json();
    if(!response.ok) throw new Error(result.error || "Could not load polls.");
    setData(result);
    setSkipped([]);
  },[]);
  useEffect(()=>{load().catch(e=>setError(e.message));},[load]);
  const a=data?.dances.find(d=>d.id===data.matchup?.[0]);
  const b=data?.dances.find(d=>d.id===data.matchup?.[1]);
  async function vote(choice:number) {
    if(!a||!b||busy)return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/line-dance-difficulty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({a:a.id,b:b.id,choice})});
      const result=await response.json();
      if(!response.ok) throw new Error(result.error || "Vote failed.");
      setNotice("Vote recorded. Thanks for helping the community!");
      await load();
    } catch(e) { setError(e instanceof Error?e.message:"Vote failed."); }
    finally{setBusy(false);}
  }
  async function skip(){
    if(busy||!a||!b)return;
    setBusy(true);setError("");setNotice("");
    const key=[a.id,b.id].sort().join(":");
    const next=[...skipped,key];
    try {
      const response=await fetch("/api/line-dance-difficulty?skip="+encodeURIComponent(next.join(",")),{cache:"no-store"});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not load a new comparison.");
      setData(result);setSkipped(next);
    }catch(e){setError(e instanceof Error?e.message:"Could not skip.");}finally{setBusy(false);}
  }
  const ranked=(data?.dances||[]).filter(d=>d.seed_elo!=null).sort((x,y)=>y.rating-x.rating||x.name.localeCompare(y.name));
  const eligibleCount=(data?.dances||[]).filter(d=>d.poll_enabled).length;
  const visible=(data?.dances||[]).filter(d=>[d.name,d.choreographer,d.also_known_as,...d.songs.flatMap(s=>[s.track_name,s.artist_name])].some(v=>v?.toLowerCase().includes(query.trim().toLowerCase())));
  return <main className="min-h-screen bg-black text-white">
    <header className="border-b border-[#c4202f]/50"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link href="/" className="text-sm font-black uppercase tracking-widest"><span className="mr-3 text-[#e04b59]">★</span>Big Iron Country Swing</Link>
      <Link href="/" className="text-xs font-bold uppercase tracking-widest text-white/60 hover:text-white">← Back home</Link>
    </div></header>
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-20">
      <p className="text-xs font-black uppercase tracking-[.25em] text-[#e67d86]">The Big Iron dance index</p>
      <h1 className="font-heading mt-4 text-[clamp(3.5rem,9vw,7rem)] font-black uppercase leading-[.85] tracking-tight">Line dance <span className="block text-[#c4202f]">difficulty.</span></h1>
      <p className="mt-6 max-w-2xl text-base leading-7 text-white/65">Help build a community-driven difficulty ranking. Compare dances you know, and see how the dance floor rates them.</p>
      <div className="mt-8 flex flex-wrap gap-6 border-y border-white/15 py-5 text-sm text-white/60"><span><strong className="text-white">{data?.dances.length??"—"}</strong> dances</span><span><strong className="text-white">{eligibleCount}</strong> in poll</span><span><strong className="text-white">{data?.votesCast??"—"}</strong> your votes</span></div>
      <nav aria-label="Difficulty sections" className="mt-8 flex gap-3">
        <button type="button" aria-pressed={tab==="poll"} onClick={()=>setTab("poll")} className={button+(tab==="poll"?" bg-[#c4202f] border-[#c4202f]":"")}>Vote</button>
        <button type="button" aria-pressed={tab==="rankings"} onClick={()=>setTab("rankings")} className={button+(tab==="rankings"?" bg-[#c4202f] border-[#c4202f]":"")}>Rankings</button>
      </nav>
      {error&&<div role="alert" className="mt-5 border border-[#c4202f] p-4 text-sm"><p>{error}</p><button className="mt-3 underline" onClick={()=>{setError("");load().catch(e=>setError(e.message));}}>Retry</button></div>}
      {notice&&<p role="status" className="mt-5 text-sm text-white/75">{notice}</p>}
      {tab==="poll"&&<section className="mt-8 border border-white/15 bg-[#0d0d0d] p-5 sm:p-9">
        <h2 className="font-heading text-4xl uppercase">Which dance is harder?</h2>
        <p className="mt-2 text-sm text-white/55">Consider footwork, timing, turns, coordination and how difficult it is to learn and perform correctly.</p>
        {!data&&!error&&<p className="mt-8 text-white/60">Loading comparisons…</p>}
        {a&&b?<><div className="mt-7 grid gap-3 sm:grid-cols-2">
          {[a,b].map((d,i)=><button type="button" key={d.id} disabled={busy} onClick={()=>vote(i===0?1:-1)} className="min-h-40 self-stretch border border-white/20 bg-black p-6 text-left align-top transition hover:border-[#c4202f] hover:bg-[#c4202f]/10 focus-visible:outline-2 focus-visible:outline-[#e67d86] disabled:opacity-40">
            <span className="block text-xs font-black uppercase tracking-widest text-[#e67d86]">Dance {i+1}</span><span className="font-heading mt-3 block text-4xl uppercase">{d.name}</span><span className="mt-4 block text-sm text-white/75"><span className="text-white/50">Choreographer: </span>{d.choreographer||"Not listed"}</span>
            <span className="mt-3 grid grid-cols-2 gap-2 text-sm text-white/80">{[["Counts",d.counts],["Walls",d.walls],["Tags",d.tags],["Restarts",d.restarts]].map(([label,value])=><span key={label} className="border border-white/10 px-3 py-2"><span className="block text-xs text-white/50">{label}</span>{value??"Not listed"}</span>)}</span>
            {d.also_known_as&&<span className="mt-3 block text-xs text-white/60">AKA: {d.also_known_as}</span>}
            <span className="mt-4 block text-xs font-bold uppercase tracking-wider text-[#e67d86]">Song Swaps</span>
            <span className="mt-2 block space-y-1 text-sm text-white/70">{d.songs.some(s=>s.is_original_song===false)?d.songs.filter(s=>s.is_original_song===false).map(s=><span className="block" key={s.id}>{s.track_name} — {s.artist_name}</span>):"None listed"}</span>
          </button>)}
        </div><div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={()=>vote(0)} className={button}>About equal</button><button type="button" disabled={busy} onClick={skip} className={button}>I don't know both / skip</button></div></>:data&&<div className="mt-6 text-white/65"><p>{eligibleCount<2?"The poll is waiting for more dances to be classified and published.":skipped.length?"No more unskipped comparisons.":"No new comparisons available for you right now."}</p>{skipped.length>0&&<button className={button+" mt-4"} onClick={()=>load().catch(e=>setError(e.message))}>Reset skipped pairs</button>}<button className={button+" mt-4 ml-2"} onClick={()=>setTab("rankings")}>See rankings</button></div>}
      </section>}
      {tab==="rankings"&&<section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-5"><div><h2 className="font-heading text-4xl uppercase">Community rankings</h2><p className="mt-2 text-sm text-white/60">Hardest to easiest · higher Elo means greater perceived difficulty.</p></div><label className="w-full sm:w-auto"><span className="sr-only">Search dances</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Dance, AKA, choreographer or song" className="w-full border border-white/20 bg-[#111] px-4 py-3 text-sm text-white"/></label></div>
        <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
          {visible.sort((x,y)=>Number(y.seed_elo!=null)-Number(x.seed_elo!=null)||y.rating-x.rating||x.name.localeCompare(y.name)).map(d=><article key={d.id} className="py-5"><div className="grid grid-cols-[1fr_auto] items-center gap-4 sm:grid-cols-[3rem_1fr_10rem_6rem]">
            <span className="hidden text-sm text-white/40 sm:block">{d.seed_elo!=null?ranked.findIndex(r=>r.id===d.id)+1:"—"}</span>
            <div><h3 className="text-lg font-bold">{d.name}</h3>{d.choreographer&&<p className="text-xs text-white/60">{d.choreographer}</p>}{structure(d)&&<p className="mt-1 text-xs text-white/60">{structure(d)}</p>}<p className="mt-1 text-xs text-white/60 sm:hidden">{technical(d)}</p></div>
            <span className="hidden text-sm text-white/60 sm:block">{technical(d)}</span>
            <div className="text-right"><strong className="text-xl tabular-nums">{d.seed_elo!=null?Math.round(d.rating):"—"}</strong><p className="text-xs text-white/50">{d.comparisons} votes{d.seed_elo!=null&&d.comparisons<10?" · provisional":""}</p><p className="text-xs text-white/50">{d.poll_enabled?"In poll":"Withheld"}</p></div>
          </div><details className="mt-3 sm:ml-16"><summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-[#e67d86]">Dance details &amp; songs</summary><DanceDetails dance={d}/></details></article>)}
          {data&&visible.length===0&&<p className="py-6 text-sm text-white/60">No matching dances.</p>}
        </div>
      </section>}
      <section className="mt-12 border-t border-white/15 pt-8"><h2 className="font-heading text-3xl uppercase">How ratings work</h2><div className="mt-4 grid gap-5 text-sm leading-6 text-white/60 sm:grid-cols-2"><div><strong className="text-white">Community difficulty (Elo)</strong><p>Each classified dance receives a standardized starting Elo from 300 to 1,700. Medium Improver starts at 1,000. Each comparison adjusts both ratings, with larger changes for unexpected results. Ratings with fewer than ten comparisons are provisional. A browser may vote once per pair.</p></div><div><strong className="text-white">Stepsheet Difficulty</strong><p>Five stepsheet difficulty categories—Absolute Beginner, Beginner, Improver, Intermediate and Advanced—with Low, Medium and High subdivisions. These set the starting Elo. Community votes adjust that rating independently; only classified dances explicitly published by an administrator enter the poll.</p></div></div></section>
    </div>
  </main>;
}
