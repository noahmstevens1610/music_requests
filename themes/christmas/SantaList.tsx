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
