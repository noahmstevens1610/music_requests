import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/admin-session";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isThemeId } from "@/lib/screen-themes";
import { loadScreenThemes } from "@/lib/screen-themes-server";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await getSession(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { return NextResponse.json(await loadScreenThemes()); }
  catch { return NextResponse.json({ error: "Unable to load screen themes. Check that site-content.sql has been applied." }, { status: 500 }); }
}
export async function PUT(request: NextRequest) {
  if (!(await getSession(request))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || !isThemeId(body.request) || !isThemeId(body.nowPlaying)) {
    return NextResponse.json({ error: "Unknown screen theme" }, { status: 400 });
  }
  const content = { request: body.request, nowPlaying: body.nowPlaying };
  const { error } = await supabaseAdmin.from("site_content").upsert({
    id: "screen-themes", content, updated_at: new Date().toISOString()
  }, { onConflict: "id" });
  if (error) return NextResponse.json({ error: "Unable to save screen themes" }, { status: 500 });
  return NextResponse.json(content);
}
