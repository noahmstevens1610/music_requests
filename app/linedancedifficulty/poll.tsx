"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { dancePath, technical, structure, countsDisplay, wallsDisplay, safeStepsheetUrl, type Dance } from "@/lib/dance-catalog";
type Poll = { dances: Dance[]; matchup: string[] | null; votesCast: number; lastVoteId: string | null; hiddenCount: number };
function DanceDetails({dance:d}:{dance:Dance}) {
  const stepsheet=safeStepsheetUrl(d.stepsheet_url);
  return <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 text-sm text-white/65 sm:grid-cols-2">
    <dl className="space-y-2"><div><dt className="text-xs uppercase tracking-wider text-white/45">Choreographer</dt><dd>{d.choreographer||"Not listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Counts / walls</dt><dd>{countsDisplay(d)??"Not listed"} / {wallsDisplay(d)??"Not listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Tags / restarts</dt><dd>{d.tags??"Not listed"} / {d.restarts??"Not listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Also known as</dt><dd>{d.also_known_as||"None listed"}</dd></div><div><dt className="text-xs uppercase tracking-wider text-white/45">Stepsheet</dt><dd>{stepsheet?<a className="underline decoration-white/30 underline-offset-2 hover:text-white" href={stepsheet} target="_blank" rel="noopener noreferrer">View stepsheet ↗</a>:"Not listed"}</dd></div></dl>
  </div>;
}
const button = "border border-white/20 px-5 py-3 text-xs font-black uppercase tracking-wider transition hover:border-[#c4202f] hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed";
export default function DifficultyPoll({initialTab="poll"}:{initialTab?:"poll"|"rankings"}) {
  const [data,setData]=useState<Poll|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [query,setQuery]=useState("");
  const [skipped,setSkipped]=useState<string[]>([]);
  const [notice,setNotice]=useState("");
  const [tab,setTab]=useState<"poll"|"rankings">(initialTab);
  const load=useCallback(async(restore?:string[])=>{
    const response=await fetch("/api/line-dance-difficulty"+(restore?"?restore="+encodeURIComponent(restore.join(",")):""),{cache:"no-store"});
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
  async function undo(){
    if(busy||!data?.lastVoteId)return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/line-dance-difficulty",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({voteId:data.lastVoteId})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not undo vote.");
      setData(null);
      setNotice("Last vote undone.");
      await load(result.matchup);
    }catch(e){setError(e instanceof Error?e.message:"Could not undo vote.");}finally{setBusy(false);}
  }
  async function unknownDance(d:Dance){
    if(busy||!a||!b)return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/line-dance-difficulty",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({danceId:d.id})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not hide this dance.");
      setData(null);
      setNotice(d.name+" is hidden from your comparisons for 24 hours.");
      const next=await fetch("/api/line-dance-difficulty?skip="+encodeURIComponent(skipped.join(",")),{cache:"no-store"});
      const nextData=await next.json();
      if(!next.ok)throw new Error(nextData.error||"Could not load a new comparison.");
      setData(nextData);
    }catch(e){setError(e instanceof Error?e.message:"Could not hide this dance.");}finally{setBusy(false);}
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
        <button type="button" aria-pressed={tab==="rankings"} onClick={()=>setTab("rankings")} className={button+(tab==="rankings"?" bg-[#c4202f] border-[#c4202f]":"")}>Rankings &amp; Dance Library</button>
      </nav>
      {error&&<div role="alert" className="mt-5 border border-[#c4202f] p-4 text-sm"><p>{error}</p><button className="mt-3 underline" onClick={()=>{setError("");load().catch(e=>setError(e.message));}}>Retry</button></div>}
      {notice&&<p role="status" className="mt-5 text-sm text-white/75">{notice}</p>}
      {tab==="poll"&&<section className="mt-8 border border-white/15 bg-[#0d0d0d] p-2 sm:p-9">
        <h2 className="font-heading text-4xl uppercase">Which dance is harder?</h2>
        <p className="mt-2 text-sm text-white/55">Compare dances of similar difficulty. Consider footwork, timing, turns, coordination and how difficult each is to learn and perform correctly.</p>
        {!data&&!error&&<p className="mt-8 text-white/60">Loading comparisons…</p>}
        {a&&b?<><div className="mt-7 grid grid-cols-2 gap-2 sm:gap-3">
          {[a,b].map((d,i)=><div key={d.id} className="flex min-w-0 flex-col gap-2"><button type="button" disabled={busy} onClick={()=>vote(i===0?1:-1)} className="flex min-h-40 min-w-0 flex-1 flex-col self-stretch break-words border border-white/20 bg-black p-2.5 text-left sm:p-6 transition hover:border-[#c4202f] hover:bg-[#c4202f]/10 focus-visible:outline-2 focus-visible:outline-[#e67d86] disabled:opacity-40">
            <span className="block text-xs font-black uppercase tracking-widest text-[#e67d86]">Dance {i+1}</span><span className="font-heading mt-2 block w-full text-xl leading-tight uppercase sm:mt-3 sm:text-4xl">{d.name}</span>{d.also_known_as&&<span className="mt-1 block w-full text-sm font-bold leading-snug text-white/90 sm:text-xl">AKA: {d.also_known_as}</span>}<span className="mt-3 block w-full text-xs text-white/75 sm:mt-4 sm:text-sm"><span className="text-white/50">Choreographer: </span>{d.choreographer||"Not listed"}</span>
            <span className="mt-3 grid w-full grid-cols-2 gap-1 text-xs text-white/80 sm:gap-2 sm:text-sm">{[["Counts",countsDisplay(d)],["Walls",wallsDisplay(d)],["Tags",d.tags],["Restarts",d.restarts]].map(([label,value])=><span key={label} className="min-w-0 border border-white/10 px-1 py-1.5 sm:px-3 sm:py-2"><span className="block text-[10px] text-white/50 sm:text-xs">{label}</span>{value??"Not listed"}</span>)}</span>
          </button><button type="button" disabled={busy} onClick={()=>unknownDance(d)} aria-label={"I don’t know "+d.name} className="min-h-11 border border-white/20 px-2 py-2 text-center text-xs font-bold leading-snug text-white/80 transition hover:border-[#c4202f] hover:text-white disabled:opacity-40">I don&apos;t know this dance</button><Link href={dancePath(d)} className="border border-white/20 px-1 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-[#e67d86] hover:border-[#c4202f] sm:px-4 sm:text-xs" aria-label={"View "+d.name+" profile"}>View profile →</Link></div>)}
        </div><div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={()=>vote(0)} className={button}>About equal</button><button type="button" disabled={busy} onClick={skip} className={button}>Skip comparison</button></div></>:data&&<div className="mt-6 text-white/65"><p>{eligibleCount<2?"The poll is waiting for more dances to be classified and published.":skipped.length?"No more unskipped comparisons between similarly rated dances.":"No new comparisons between similarly rated dances are available for you right now."}</p>{skipped.length>0&&<button className={button+" mt-4"} onClick={()=>load().catch(e=>setError(e.message))}>Reset skipped pairs</button>}<button className={button+" mt-4 ml-2"} onClick={()=>setTab("rankings")}>See rankings</button></div>}
        {!!data?.hiddenCount&&<p className="mt-4 text-xs text-white/55">{data.hiddenCount} {data.hiddenCount===1?"dance":"dances"} temporarily hidden from your comparisons. They become eligible again 24 hours after being marked unknown.</p>}
        {data&&<div className="mt-4"><button type="button" disabled={busy||!data.lastVoteId} onClick={undo} className={button}>↶ Undo last vote</button></div>}
      </section>}
      {tab==="rankings"&&<section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-5"><div><h2 className="font-heading text-4xl uppercase">Community rankings</h2><p className="mt-2 text-sm text-white/60">Hardest to easiest · higher Elo means greater perceived difficulty.</p></div><label className="w-full sm:w-auto"><span className="sr-only">Search dances</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Dance, AKA, choreographer or song" className="w-full border border-white/20 bg-[#111] px-4 py-3 text-sm text-white"/></label></div>
        <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
          {visible.sort((x,y)=>Number(y.seed_elo!=null)-Number(x.seed_elo!=null)||y.rating-x.rating||x.name.localeCompare(y.name)).map(d=><article key={d.id} className="py-5"><div className="grid grid-cols-[1fr_auto] items-center gap-4 sm:grid-cols-[3rem_1fr_10rem_6rem]">
            <span className="hidden text-sm text-white/40 sm:block">{d.seed_elo!=null?ranked.findIndex(r=>r.id===d.id)+1:"—"}</span>
            <div><h3 className="text-lg font-bold"><Link href={dancePath(d)} className="hover:text-[#e67d86] hover:underline">{d.name}</Link></h3>{d.choreographer&&<p className="text-xs text-white/60">{d.choreographer}</p>}{structure(d)&&<p className="mt-1 text-xs text-white/60">{structure(d)}</p>}<p className="mt-1 text-xs text-white/60 sm:hidden">{technical(d)}</p></div>
            <span className="hidden text-sm text-white/60 sm:block">{technical(d)}</span>
            <div className="text-right"><strong className="text-xl tabular-nums">{d.seed_elo!=null?Math.round(d.rating):"—"}</strong><p className="text-xs text-white/50">{d.comparisons} comparisons{d.seed_elo!=null&&d.comparisons<10?" · provisional":""}</p><p className="text-xs text-white/50">{d.poll_enabled?"In poll":"Withheld"}</p></div>
          </div><Link href={dancePath(d)} className="mt-3 inline-block text-xs font-bold uppercase tracking-wider text-[#e67d86] hover:underline sm:ml-16">View full dance profile →</Link><details className="mt-3 sm:ml-16"><summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-[#e67d86]">Dance details</summary><DanceDetails dance={d}/></details></article>)}
          {data&&visible.length===0&&<p className="py-6 text-sm text-white/60">No matching dances.</p>}
        </div>
      </section>}
      <section className="mt-12 border-t border-white/15 pt-8"><h2 className="font-heading text-3xl uppercase">How ratings work</h2><div className="mt-4 grid gap-5 text-sm leading-6 text-white/60 sm:grid-cols-2"><div><strong className="text-white">Community difficulty (Elo)</strong><p>Each classified dance receives a standardized starting Elo from 300 to 1,700. Medium Improver starts at 1,000. Each comparison adjusts both ratings, with larger changes for unexpected results. Ratings with fewer than ten comparisons are provisional. A browser may vote once per pair.</p></div><div><strong className="text-white">Stepsheet Difficulty</strong><p>Five stepsheet difficulty categories—Absolute Beginner, Beginner, Improver, Intermediate and Advanced—with Low, Medium and High subdivisions. These set the starting Elo. Community votes adjust that rating independently; only classified dances explicitly published by an administrator enter the poll.</p></div></div></section>
    </div>
  </main>;
}
