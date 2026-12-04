"use client";
import ScreenThemeLoader from "@/components/screen-theme-loader";
import Classic from "@/themes/classic/RequestScreen";
import type { ThemeId } from "@/lib/screen-themes";
import type { ComponentType } from "react";
const registry: Record<ThemeId, ComponentType> = { classic: Classic };
export default function RequestPage() { return <ScreenThemeLoader screen="request" registry={registry} />; }
