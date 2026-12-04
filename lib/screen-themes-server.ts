import { supabaseAdmin } from "@/lib/supabase-admin";
import { normalizeScreenThemes } from "@/lib/screen-themes";

export async function loadScreenThemes() {
  const { data, error } = await supabaseAdmin.from("site_content")
    .select("content").eq("id", "screen-themes").maybeSingle();
  if (error) throw new Error(error.message);
  return normalizeScreenThemes(data?.content);
}
