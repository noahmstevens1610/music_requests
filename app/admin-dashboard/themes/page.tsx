"use client";
import { useEffect, useState } from "react";
import { defaultScreenThemes, normalizeScreenThemes, screenThemes, type ScreenThemes, type ThemeId } from "@/lib/screen-themes";
export default function ThemesPage() {
  const [themes, setThemes] = useState(defaultScreenThemes);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/admin/screen-themes", { cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || "Unable to load themes");
        if (active) setThemes(normalizeScreenThemes(body));
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Unable to load themes"); }
      finally { if (active) setLoading(false); }
    }
    void load();
    return () => { active = false; };
  }, []);
  async function save() {
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/screen-themes", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(themes)
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Unable to save themes");
      setThemes(normalizeScreenThemes(body)); setMessage("Themes saved. Open screens will update automatically.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save themes"); }
    finally { setSaving(false); }
  }
  return <main className="mx-auto max-w-3xl space-y-6 p-6 text-white">
    <h1 className="font-heading text-3xl uppercase">Screen Themes</h1>
    <p className="text-white/60">Choose separate designs for the song request and Now Playing screens. Requests and playback are not reset.</p>
    {(["request", "nowPlaying"] as const).map(screen => <label key={screen} className="block space-y-2">
      <span className="font-bold">{screen === "request" ? "Song request screen" : "Now Playing screen"}</span>
      <select disabled={loading || saving} value={themes[screen]} onChange={e => setThemes(current => ({ ...current, [screen]: e.target.value as ThemeId }))} className="block w-full border border-white/30 bg-black p-3">
        {screenThemes.map(theme => <option key={theme.id} value={theme.id}>{theme.label}</option>)}
      </select>
    </label>)}
    <p className="text-sm text-white/50">Classic Big Iron is the only installed theme. New designs will appear here when deployed.</p>
    <button disabled={loading || saving} onClick={save} className="bg-[#c4202f] px-6 py-3 font-bold disabled:opacity-50">{saving ? "Saving…" : "Save themes"}</button>
    {error && <p role="alert" className="text-red-300">{error}</p>}
    {message && <p role="status" className="text-white/80">{message}</p>}
    <div className="flex flex-wrap gap-5 text-red-300"><a href="/requests/song" target="_blank" rel="noreferrer">Open request screen</a><a href="/now-playing" target="_blank" rel="noreferrer">Open Now Playing</a></div>
  </main>;
}
