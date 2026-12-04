"use client";
import "./santa-list.css";

type Track = {
  spotifyTrackId: string;
  trackName: string;
  artistName: string;
  albumImage: string | null;
  requestType: "swing" | "line_dance";
  lineDance: {name: string; alsoKnownAs: string | null} | null;
};
function Entry({ track, current = false, number }: { track: Track; current?: boolean; number?: number }) {
  return <div className={current ? "santa-entry santa-current" : "santa-entry"}>
    <span className="santa-check" aria-hidden="true">{current ? "✓" : String(number).padStart(2,"0")}</span>
    {current && track.albumImage && <img className="santa-album" src={track.albumImage} alt="" />}
    <div className="santa-song">
      <strong title={track.trackName}>{track.trackName}</strong>
      <span title={track.artistName}>{track.artistName}</span>
      {track.lineDance && <small title={track.lineDance.name}>{track.lineDance.name}{track.lineDance.alsoKnownAs ? " · " + track.lineDance.alsoKnownAs : ""}</small>}
    </div>
    <span className="santa-kind">{track.requestType === "line_dance" ? "Line dance" : "Swing"}</span>
  </div>;
}
export default function SantaList({ current, upcoming, loading, error, retry }: {
 current: Track | null; upcoming: Track[]; loading: boolean; error: string; retry: () => void;
}) {
 return <main className="santa-scene">
   <svg className="santa-room" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
     <defs>
       <radialGradient id="santaRoomGlow"><stop stopColor="#65472d"/><stop offset="1" stopColor="#100c0a"/></radialGradient>
       <linearGradient id="santaWood" x2="0" y2="1"><stop stopColor="#815135"/><stop offset="1" stopColor="#2e180f"/></linearGradient>
       <linearGradient id="santaCoat" x1="0" y1="0" x2="1" y2=".6"><stop stopColor="#48121a"/><stop offset=".45" stopColor="#a62c32"/><stop offset="1" stopColor="#591119"/></linearGradient>
       <linearGradient id="santaFur"><stop stopColor="#9d9781"/><stop offset=".35" stopColor="#f4eedb"/><stop offset=".75" stopColor="#ddd2b4"/><stop offset="1" stopColor="#8c806a"/></linearGradient>
       <radialGradient id="santaFire"><stop stopColor="#fff0a0"/><stop offset=".25" stopColor="#eab14f"/><stop offset=".6" stopColor="#ad4e22"/><stop offset="1" stopColor="#a53a13" stopOpacity="0"/></radialGradient>
       <pattern id="santaBoards" width="170" height="900" patternUnits="userSpaceOnUse"><rect width="170" height="900" fill="none"/><path d="M0 0V900 M6 0V900" stroke="#1d100b" strokeWidth="3" opacity=".55"/><path d="M37 0Q20 220 40 430T38 900 M104 0Q125 250 100 500T107 900" fill="none" stroke="#b08451" strokeOpacity=".13" strokeWidth="2"/></pattern>
       <filter id="santaGrain"><feTurbulence type="fractalNoise" baseFrequency=".63" numOctaves="3" stitchTiles="stitch"/></filter>
     </defs>
     <rect width="1600" height="900" fill="url(#santaRoomGlow)"/>
     <rect width="1600" height="900" fill="url(#santaBoards)"/>
     <g transform="translate(1120 45)">
       <rect x="0" y="0" width="410" height="370" rx="5" fill="#372016" stroke="#8a5836" strokeWidth="14"/>
       <rect x="42" y="70" width="325" height="255" rx="80" fill="#100b09"/>
       <ellipse className="santa-fire" cx="205" cy="260" rx="185" ry="155" fill="url(#santaFire)"/>
       <path d="M115 315Q73 250 144 213Q140 250 186 254Q132 180 216 128Q206 206 262 230Q290 174 312 220Q350 285 285 315Z" fill="#eaa14b" opacity=".85" className="santa-fire"/>
       <path d="M170 317Q137 280 206 225Q197 270 237 251Q267 285 245 317Z" fill="#fff0b0" className="santa-fire"/>
       <rect x="-20" y="15" width="450" height="24" rx="5" fill="#94603a"/>
       <path d="M-10 37Q100 105 205 38Q310 105 420 37" stroke="#29482f" strokeWidth="20" fill="none"/>
       {[25,90,155,220,285,350,405].map((x,i)=><circle key={x} cx={x} cy={48+(i%3)*12} r="6" fill={i%2?"#f4d073":"#c95043"}/>)}
     </g>
     <g transform="translate(80 55)"><rect width="315" height="285" rx="10" fill="#151f28" stroke="#9c7548" strokeWidth="15"/><path d="M157 0V285M0 142H315" stroke="#96704a" strokeWidth="10"/><circle cx="240" cy="65" r="30" fill="#e9e0be"/>{Array.from({length:32},(_,i)=><circle key={i} cx={12+(i*73)%290} cy={8+(i*47)%268} r={2+i%3} fill="#e6eef3" opacity=".65" className="santa-window-snow" style={{animationDelay:-(i%7)+"s"}}/>)}</g>
     <path d="M0 430Q800 360 1600 430V900H0Z" fill="url(#santaWood)"/>
     <path d="M0 430Q800 360 1600 430V900H0Z" fill="url(#santaBoards)" opacity=".7"/>
     <g className="santa-shoulder"><path d="M0 900V390Q38 262 167 260Q275 252 345 405L500 900Z" fill="url(#santaCoat)"/><path d="M0 313Q50 170 164 169Q261 184 290 320Q191 285 133 370L70 445Z" fill="#75202a"/><path d="M0 328Q130 267 269 329L294 379Q170 322 55 415L0 427Z" fill="url(#santaFur)"/><path d="M0 450Q92 388 167 405Q220 480 207 550Q136 523 91 570L0 600Z" fill="url(#santaFur)" opacity=".95"/></g>
     <rect width="1600" height="900" filter="url(#santaGrain)" opacity=".045" style={{mixBlendMode:"soft-light"}}/>
   </svg>
   <div className="santa-list-wrap">
     <div className="santa-paper">
       <div className="santa-letterhead"><span>✦ &nbsp; NORTH POLE RECORDS &nbsp; ✦</span><h1>Santa’s Naughty &amp; Nice List</h1><p>Big Iron Country Swing · Christmas on the Dance Floor</p></div>
       <div className="santa-list-section"><h2><span>✓</span> Now playing</h2>
       {current ? <Entry track={current} current /> : <p className="santa-empty">{loading ? "Checking the list…" : "Waiting for the next song…"}</p>}</div>
       <div className="santa-list-section santa-upcoming"><h2><span>✦</span> Next on Santa’s list</h2>
       {upcoming.length ? upcoming.map((track,i)=><Entry key={track.spotifyTrackId+"-"+i} track={track} number={i+1}/>) : <p className="santa-empty">No songs on the list yet.</p>}</div>
       {error && <div className="santa-error" role="alert">Playback unavailable. <button type="button" onClick={retry}>Retry</button></div>}
       <footer className="santa-signoff"><span>Checked twice.<br/><em>Santa Claus</em></span><span className="santa-stamp">NORTH<br/>POLE<br/>★</span></footer>
     </div>
     <svg className="santa-hands" viewBox="0 0 1000 900" preserveAspectRatio="none" aria-hidden="true">
       <defs><linearGradient id="santaGlove"><stop stopColor="#6c6558"/><stop offset=".4" stopColor="#e9dfc7"/><stop offset=".7" stopColor="#f5eddb"/><stop offset="1" stopColor="#ada28c"/></linearGradient><linearGradient id="santaSleeve"><stop stopColor="#4b1118"/><stop offset=".5" stopColor="#ac3437"/><stop offset="1" stopColor="#6f1822"/></linearGradient></defs>
       <g className="santa-hand-left"><path d="M-180 900L-95 620Q-35 585 32 650L108 900Z" fill="url(#santaSleeve)"/><path d="M-88 671Q-38 632 48 663L78 728Q-18 698-75 740Z" fill="url(#santaGlove)"/><path d="M-34 664Q-70 610-39 568Q-17 540 4 570L25 597Q45 554 62 567Q84 581 60 615L48 649Q42 678 13 683Z" fill="url(#santaGlove)" stroke="#998c75" strokeWidth="2"/><path d="M-21 594Q0 610 5 643M12 584Q24 605 25 631" fill="none" stroke="#afa58f" strokeWidth="2"/></g>
       <g className="santa-hand-right"><path d="M1180 900L1095 590Q1035 565 976 634L897 900Z" fill="url(#santaSleeve)"/><path d="M1090 645Q1032 610 957 652L930 717Q1010 679 1075 718Z" fill="url(#santaGlove)"/><path d="M1035 649Q1074 596 1039 554Q1019 526 997 557L975 585Q957 542 938 555Q916 568 940 603L952 637Q959 666 989 671Z" fill="url(#santaGlove)" stroke="#998c75" strokeWidth="2"/><path d="M1023 581Q1000 598 997 631M987 571Q976 592 975 617" fill="none" stroke="#afa58f" strokeWidth="2"/></g>
     </svg>
   </div>
   <aside className="santa-qr"><img src="/REQUEST_A_SONG.png" alt="Scan to request a song"/><strong>Request a song</strong><span>Get on Santa’s list</span></aside>
 </main>;
}
