"use client";
import ScreenThemeLoader from "@/components/screen-theme-loader";
import Classic from "@/themes/classic/NowPlayingScreen";
import Christmas from "@/themes/christmas/NowPlayingScreen";
import type { ThemeId } from "@/lib/screen-themes";
import type { ComponentType } from "react";
const registry: Record<ThemeId, ComponentType> = { classic: Classic, christmas: Christmas };
export default function NowPlayingPage() { return <ScreenThemeLoader screen="nowPlaying" registry={registry} />; }
