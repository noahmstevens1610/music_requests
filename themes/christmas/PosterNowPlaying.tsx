"use client";

import { useEffect, useState } from "react";
import { Lilita_One } from "next/font/google";
import type SantaList from "./SantaList";

const displayFont = Lilita_One({ subsets: ["latin"], weight: "400" });
type Props = Parameters<typeof SantaList>[0];
type Track = NonNullable<Props["current"]>;

const flakes = Array.from({ length: 48 }, (_, i) => ({
  left: ((i * 37 + 3) % 101) + "%",
  top: ((i * 61 + 9) % 101) + "%",
  size: 2 + (i * 7) % 6,
  delay: -(i % 13) + "s",
  duration: 9 + i % 7 + "s",
}));

function DanceType({ track }: { track: Track }) {
  return <span className="poster-tag">{track.requestType === "line_dance" ? "Line dance" : "Swing song"}</span>;
}

function Artwork({ track }: { track: Track | null }) {
  return track?.albumImage
    ? <img className="poster-artwork" src={track.albumImage} alt="" />
    : <div className="poster-artwork poster-artwork-empty" aria-hidden="true">♪</div>;
}

export default function PosterNowPlaying({ current, upcoming, loading, error, retry }: Props) {
  const [motion, setMotion] = useState<"auto" | "on" | "off">("auto");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("big-iron-santa-motion");
      if (saved === "on" || saved === "off") setMotion(saved);
    } catch {}
  }, []);
  function toggleMotion() {
    const enabled = motion === "on" || (motion === "auto" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const next = enabled ? "off" : "on";
    setMotion(next);
    try { localStorage.setItem("big-iron-santa-motion", next); } catch {}
  }

  return (
    <main className={`poster-playing ${displayFont.className}`} data-motion={motion}>
      <div className="poster-snow" aria-hidden="true">
        {flakes.map((f, i) => <i key={i} style={{ left: f.left, top: f.top, width: f.size, height: f.size, animationDelay: f.delay, animationDuration: f.duration }} />)}
      </div>
      <header className="poster-header">
        <p>Big Iron Country Swing presents</p>
        <h1><span>’Twas the Big Iron before</span> <strong>X-MAS</strong></h1>
        <p className="poster-subtitle">A holly jolly Christmas theme night</p>
      </header>
      <div className="poster-grid">
        <section className="poster-current" aria-label="Now playing">
          <h2>Now Playing</h2>
          <div className="poster-current-body">
            <Artwork track={current} />
            <div className="poster-track">
              {current ? <>
                <DanceType track={current} />
                <h3 title={current.trackName}>{current.trackName}</h3>
                <p className="poster-artist">{current.artistName}</p>
                {current.lineDance && <div className="poster-dance"><small>Choreography</small><strong>{current.lineDance.name}</strong>{current.lineDance.alsoKnownAs && <span>Also known as {current.lineDance.alsoKnownAs}</span>}</div>}
              </> : <h3>{loading ? "Loading playback…" : "Waiting for a song"}</h3>}
            </div>
          </div>
        </section>
        <section className="poster-queue" aria-label="Up next">
          <h2>Up Next</h2>
          <div className="poster-rows">
            {Array.from({ length: 4 }, (_, i) => {
              const track = upcoming[i];
              return <article key={i} className="poster-row">
                <span className="poster-number">{i + 1}</span>
                {track ? <>
                  <Artwork track={track} />
                  <div className="poster-row-track">
                    <h3 title={track.trackName}>{track.trackName}</h3>
                    <p>{track.artistName}</p>
                  </div>
                  <div className="poster-row-category">
                    <DanceType track={track} />
                    {track.lineDance && <span title={track.lineDance.name}>{track.lineDance.name}</span>}
                  </div>
                </> : <p className="poster-empty">—</p>}
              </article>;
            })}
          </div>
        </section>
      </div>
      <footer className="poster-footer">
        <div className="poster-wordmark">BIG IRON<span>Country Swing</span></div>
        <aside className="poster-qr">
          <div><strong>Request a song</strong><span>Scan to join the dance floor</span></div>
          <img src="/REQUEST_A_SONG.png" alt="QR code to request a song" />
        </aside>
        <button className="poster-motion" type="button" onClick={toggleMotion} aria-label="Toggle snow animation"><span className="poster-pause">Pause snow</span><span className="poster-resume">Enable snow</span></button>
      </footer>
      {error && <div className="poster-error" role="alert">Playback unavailable. <button type="button" onClick={retry}>Retry</button></div>}
      <style jsx global>{`
        .poster-playing { --green:#498432; --cream:#f6eeea; --red:#c64b36; --ink:#26491c; position:relative; isolation:isolate; box-sizing:border-box; width:100%; min-height:100dvh; height:100dvh; display:grid; grid-template-rows:auto minmax(0,1fr) auto; gap:clamp(10px,1.65vh,22px); padding:clamp(14px,2.4vh,30px) clamp(18px,3vw,52px); background:var(--green); color:var(--cream); border:clamp(5px,.65vw,10px) solid var(--cream); overflow:hidden; text-transform:uppercase; }
        .poster-playing * { box-sizing:border-box; }
        .poster-snow { position:absolute; inset:0; pointer-events:none; z-index:-1; overflow:hidden; }
        .poster-snow i { position:absolute; border-radius:50%; background:var(--cream); opacity:.88; animation:poster-drift linear infinite alternate; }
        @keyframes poster-drift { from { transform:translate(0,-8px); } to { transform:translate(12px,20px); } }
        .poster-playing[data-motion="off"] .poster-snow i { animation-play-state:paused; }
        .poster-resume { display:none; }
        .poster-playing[data-motion="off"] .poster-pause { display:none; }
        .poster-playing[data-motion="off"] .poster-resume { display:inline; }
        @media(prefers-reduced-motion:reduce) {
          .poster-playing[data-motion="auto"] .poster-snow i { animation:none; }
          .poster-playing[data-motion="auto"] .poster-pause { display:none; }
          .poster-playing[data-motion="auto"] .poster-resume { display:inline; }
        }
        .poster-header { text-align:center; line-height:1; }
        .poster-header p { margin:0; font-size:clamp(10px,1.25vw,20px); letter-spacing:.045em; }
        .poster-header h1 { display:flex; align-items:baseline; justify-content:center; flex-wrap:wrap; gap:0 .18em; margin:.38vh auto .65vh; padding:.55vh 0 .9vh; border-top:4px solid var(--cream); border-bottom:4px solid var(--cream); box-shadow:0 3px 0 var(--red); font-size:clamp(27px,4.25vw,78px); letter-spacing:-.025em; text-shadow:.055em .055em 0 var(--red); }
        .poster-header h1 strong { font-size:1.17em; font-weight:400; }
        .poster-subtitle { padding-top:.5vh; text-shadow:1.5px 1.5px var(--red); }
        .poster-grid { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.1fr); gap:clamp(15px,2.5vw,40px); min-height:0; }
        .poster-current,.poster-queue { min-width:0; min-height:0; display:grid; grid-template-rows:auto minmax(0,1fr); gap:clamp(8px,1.35vh,18px); }
        .poster-grid h2 { margin:0; padding:0 0 .12em; border-bottom:3px solid var(--cream); box-shadow:0 3px 0 var(--red); font-size:clamp(26px,3.3vw,56px); text-shadow:.05em .06em var(--red); line-height:1; letter-spacing:.02em; }
        .poster-current-body { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:clamp(8px,1.3vh,18px); min-height:0; text-align:center; }
        .poster-artwork { display:block; width:100%; aspect-ratio:1; object-fit:cover; border:3px solid var(--cream); box-shadow:4px 4px var(--red); background:var(--ink); }
        .poster-current-body > .poster-artwork { width:auto; height:clamp(75px,24vh,310px); max-width:90%; object-fit:contain; }
        .poster-artwork-empty { display:grid; place-items:center; font-size:clamp(20px,5vw,80px); }
        .poster-track { width:100%; min-width:0; }
        .poster-track h3 { margin:.3em 0 .1em; font-size:clamp(24px,3.6vw,61px); line-height:.98; overflow-wrap:anywhere; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; text-shadow:.045em .055em var(--red); }
        .poster-artist { margin:0; font-size:clamp(13px,1.7vw,28px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .poster-tag { display:inline-block; background:var(--cream); color:var(--ink); border-bottom:3px solid var(--red); padding:.22em .5em; font-size:clamp(10px,1.05vw,17px); line-height:1.15; white-space:nowrap; }
        .poster-dance { display:grid; justify-items:center; gap:1px; margin:.45vh auto 0; max-width:95%; }
        .poster-dance small { font-size:clamp(9px,.8vw,14px); letter-spacing:.07em; }
        .poster-dance strong { font-size:clamp(15px,1.7vw,27px); font-weight:400; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%; }
        .poster-dance > span { font-size:clamp(9px,.95vw,15px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:100%; }
        .poster-rows { display:grid; grid-template-rows:repeat(4,minmax(0,1fr)); min-height:0; gap:clamp(6px,.95vh,12px); }
        .poster-row { min-width:0; min-height:0; display:grid; grid-template-columns:clamp(22px,3vw,48px) clamp(34px,4.7vw,80px) minmax(0,1fr) minmax(0,auto); align-items:center; gap:clamp(5px,.9vw,14px); padding:clamp(5px,.75vh,10px); border-bottom:2px solid var(--cream); background:rgba(38,73,28,.32); }
        .poster-row .poster-artwork { max-height:100%; width:100%; object-fit:contain; border-width:2px; box-shadow:2px 2px var(--red); }
        .poster-row .poster-artwork-empty { font-size:clamp(14px,2.5vw,32px); }
        .poster-number { color:var(--cream); font-size:clamp(24px,3.2vw,56px); text-shadow:.055em .055em var(--red); text-align:center; }
        .poster-row-track,.poster-row-category { min-width:0; }
        .poster-row-track h3,.poster-row-track p { margin:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
        .poster-row-track h3 { font-size:clamp(13px,1.75vw,30px); line-height:1.1; }
        .poster-row-track p { margin-top:.2em; font-size:clamp(10px,1.05vw,18px); }
        .poster-row-category { display:grid; gap:.25em; justify-items:end; max-width:clamp(70px,12vw,180px); }
        .poster-row-category > span:not(.poster-tag) { width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:right; font-size:clamp(10px,1vw,17px); }
        .poster-empty { font-size:clamp(18px,2vw,36px); }
        .poster-footer { display:flex; position:relative; align-items:center; justify-content:space-between; gap:12px; padding-top:clamp(5px,.85vh,12px); border-top:3px solid var(--cream); box-shadow:0 -3px var(--red); }
        .poster-wordmark { font-size:clamp(25px,3vw,51px); line-height:.9; text-shadow:.055em .055em var(--red); transform:rotate(-2deg); }
        .poster-wordmark span { display:block; margin-top:.3em; font-size:.33em; letter-spacing:.18em; text-align:center; }
        .poster-qr { display:flex; align-items:center; gap:clamp(8px,1vw,18px); text-align:right; line-height:1; }
        .poster-qr strong { display:block; font-size:clamp(15px,2vw,34px); font-weight:400; text-shadow:.055em .055em var(--red); }
        .poster-qr span { display:block; margin-top:.3em; font-size:clamp(9px,.9vw,15px); }
        .poster-qr img { display:block; width:clamp(65px,11vh,140px); aspect-ratio:1; object-fit:contain; background:white; padding:4px; border:2px solid var(--cream); box-shadow:3px 3px var(--red); }
        .poster-motion { cursor:pointer; position:absolute; bottom:0; left:50%; transform:translateX(-50%); font:inherit; color:var(--cream); font-size:clamp(9px,.7vw,12px); background:var(--ink); border:1px solid var(--cream); padding:4px 8px; }
        .poster-error { position:absolute; z-index:2; bottom:22%; left:50%; transform:translateX(-50%); background:var(--ink); border:3px solid var(--cream); padding:12px; text-align:center; }
        .poster-error button { font:inherit; cursor:pointer; background:var(--cream); color:var(--ink); padding:5px 10px; }
        @media(max-width:800px) and (orientation:portrait) {
          .poster-playing { height:auto; min-height:100dvh; overflow:visible; }
          .poster-grid { grid-template-columns:1fr; }
          .poster-current-body { padding:12px 0; }
          .poster-rows { grid-template-rows:repeat(4,minmax(56px,auto)); }
          .poster-motion { position:static; transform:none; }
          .poster-footer { flex-wrap:wrap; }
        }
        @media(max-height:540px) and (orientation:landscape) {
          .poster-playing { padding:6px 15px; gap:6px; }
          .poster-header h1 { font-size:clamp(22px,3.4vw,46px); }
          .poster-grid h2 { font-size:clamp(18px,2.5vw,35px); }
          .poster-current-body > .poster-artwork { height:19vh; }
          .poster-track h3 { font-size:clamp(17px,2.5vw,35px); }
          .poster-row { grid-template-columns:22px minmax(20px,6vh) minmax(0,1fr) minmax(0,auto); }
          .poster-qr img { width:clamp(42px,10vh,65px); }
        }
      `}</style>
    </main>
  );
}
