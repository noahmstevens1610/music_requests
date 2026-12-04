"use client";
import "./christmas.css";

const flakes = Array.from({ length: 24 }, (_, i) => ({
  left: (i * 47 + 13) % 100,
  delay: -((i * 19) % 17),
  duration: 12 + (i % 7) * 2,
  size: 3 + i % 4,
}));

export function ChristmasDecor() {
  return <div className="bi-christmas-decor" aria-hidden="true">
    <div className="bi-christmas-snow">
      {flakes.map((f, i) => <i key={i} style={{left: f.left + "%", width: f.size, height: f.size, animationDelay: f.delay + "s", animationDuration: f.duration + "s"}} />)}
    </div>
  </div>;
}

export function ChristmasBanner() {
  return <header className="bi-christmas-banner mb-6">
    <div className="bi-christmas-lights" aria-hidden="true">{Array.from({length: 18}, (_, i) => <i key={i} />)}</div>
    <span className="bi-christmas-eyebrow">Big Iron Country Swing</span>
    <span className="bi-christmas-star" aria-hidden="true">✦</span>
    <h1>Christmas<br/><em>on the Dance Floor</em></h1>
    <p>Request a song · Vote for your favorites</p>
    <div className="bi-christmas-tree" aria-hidden="true">✦ ❄ ✦</div>
  </header>;
}
