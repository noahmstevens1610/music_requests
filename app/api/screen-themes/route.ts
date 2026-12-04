import { NextResponse } from "next/server";
import { loadScreenThemes } from "@/lib/screen-themes-server";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json(await loadScreenThemes(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    // A temporary database failure should not interrupt an open screen.
    return NextResponse.json({ error: "Unable to load screen themes" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
