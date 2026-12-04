"use client";
import { useEffect, useState, type ComponentType } from "react";
import { defaultScreenThemes, normalizeScreenThemes, type ScreenThemes, type ThemeId } from "@/lib/screen-themes";

export default function ScreenThemeLoader({ screen, registry }: {
  screen: keyof ScreenThemes;
  registry: Record<ThemeId, ComponentType>;
}) {
  const [themes, setThemes] = useState(defaultScreenThemes);
  useEffect(() => {
    let active = true;
    let pending = false;
    const controller = new AbortController();
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/screen-themes", { cache: "no-store", signal: controller.signal });
        if (response.ok) {
          const next = normalizeScreenThemes(await response.json());
          if (active) setThemes(previous => previous.request === next.request && previous.nowPlaying === next.nowPlaying ? previous : next);
        }
      } catch { /* Retain the last working theme. */ }
      finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 10000);
    return () => { active = false; controller.abort(); window.clearInterval(timer); };
  }, []);
  const Screen = registry[themes[screen]] ?? registry.classic;
  return <Screen />;
}
