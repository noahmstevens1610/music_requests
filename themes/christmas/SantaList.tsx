"use client";
import { useEffect, useState } from "react";
import { Pinyon_Script } from "next/font/google";
const santaScript = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--font-santa-script" });
import IllustratedSantaList from "./IllustratedSantaList";
import "./painted-santa.css";
type Props = Parameters<typeof IllustratedSantaList>[0];
const rowPositions = [{x:38,y:55.6,w:34},{x:36.7,y:62.9,w:34.5},{x:35.4,y:70,w:34.5},{x:34.1,y:77.2,w:34.5}];
export default function SantaList(props:Props) {
 const {current,upcoming,loading,error,retry}=props;
 const [status,setStatus]=useState<"loading"|"ready"|"missing">("loading");
 const [motion,setMotion]=useState<"auto"|"on"|"off">("auto");
 useEffect(()=>{try{const saved=localStorage.getItem("big-iron-santa-motion");if(saved==="on"||saved==="off")setMotion(saved);}catch{}},[]);
 function toggleMotion(){const enabled=motion==="on"||(motion==="auto"&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches);const next=enabled?"off":"on";setMotion(next);try{localStorage.setItem("big-iron-santa-motion",next);}catch{}}
 const category=(t:NonNullable<Props["current"]>)=> t.requestType==="line_dance"?"Line":"Swing";
 return <>
 {status !== "ready" && <IllustratedSantaList {...props}/>}
 {status !== "missing" && <main className={`painted-santa ${santaScript.variable}`} data-motion={motion} style={{visibility:status==="ready"?"visible":"hidden",position:status==="ready"?"relative":"fixed",inset:0}}>
  <div className="painted-frame">
   <div className="painted-motion">
    <img className="painted-art" src="/santa-list.webp" alt="Vintage painting of Santa holding his list beside a fireplace" onLoad={()=>setStatus("ready")} onError={()=>setStatus("missing")} />
    <div className="painted-fire" aria-hidden="true"/>
    <div className="painted-snow" aria-hidden="true">{Array.from({length:14},(_,i)=><i key={i} style={{left:(i*43)%100+"%",top:(i*31)%100+"%",animationDelay:-(i%9)+"s",animationDuration:(7+i%5)+"s"}}/>)}</div>
    <div className="painted-grip painted-grip-left" aria-hidden="true"/>
    <div className="painted-grip painted-grip-right" aria-hidden="true"/>
    <svg className="painted-list-heading" viewBox="0 0 1672 941" preserveAspectRatio="none" role="img" aria-label="Big Iron's Christmas List">
     <defs>
      <filter id="painted-heading-feather" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
      <mask id="painted-heading-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941"><path d="M596 129 Q665 93 750 85 Q940 49 1127 65 Q1230 77 1270 101 L1390 132 L1383 236 Q1170 230 989 207 Q770 221 602 237 Z" fill="white" filter="url(#painted-heading-feather)"/></mask>
     </defs>
     <g mask="url(#painted-heading-mask)">
      <image href="/santa-list.webp" x="-223" y="-518" width="2257" height="1728" preserveAspectRatio="none"/>
     </g>
     <text x="992" y="169" textAnchor="middle" fontSize="93" fill="#842c20" textLength="720" lengthAdjust="spacingAndGlyphs">Big Iron’s Christmas List</text>
     <path d="M755 204 Q990 163 1266 208 Q1000 181 755 204" fill="#9d3828" opacity=".9"/>
    </svg>
    <section className="painted-current" aria-label="Now playing">
     {current ? <><div className="painted-title-line"><strong title={current.trackName}>{current.trackName}</strong><span className="painted-category">{category(current)}</span></div><span className="painted-artist">{current.artistName}</span>{current.lineDance && <span className="painted-choreography" title={current.lineDance.name}>{current.lineDance.name}</span>}</> : <strong>{loading?"Checking the list…":"Waiting for a song"}</strong>}
    </section>
    <section aria-label="Up next">
     {rowPositions.map((row,i)=>{const t=upcoming[i];return <div className="painted-row" key={i} style={{left:row.x+"%",top:row.y+"%",width:row.w+"%"}}>
      {t?<><div className="painted-title-line"><strong title={t.trackName}>{t.trackName}</strong><span className="painted-category">{category(t)}</span></div><div className="painted-details"><span className="painted-artist">{t.artistName}</span>{t.lineDance && <span className="painted-choreography" title={t.lineDance.name}>{t.lineDance.name}</span>}</div></>:<span className="painted-empty">—</span>}
     </div>})}
    </section>
   </div>
   <aside className="painted-qr"><img src="/REQUEST_A_SONG.png" alt="Scan to request a song"/><strong>Request a song</strong></aside>
   <button type="button" className="painted-motion-toggle" onClick={toggleMotion} aria-label="Toggle Santa animation"><span className="painted-motion-running">Pause animation</span><span className="painted-motion-paused">Enable animation</span></button>
   {error && <div className="painted-error" role="alert">Playback unavailable. <button type="button" onClick={retry}>Retry</button></div>}
  </div>
 </main>}
 </>;
}
