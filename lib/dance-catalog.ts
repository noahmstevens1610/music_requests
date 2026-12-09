export type Song = { id: string; spotify_track_id: string; track_name: string; artist_name: string; is_original_song: boolean | null };
export type Dance = { id: string; library_dance_id: string; name: string; also_known_as: string | null; counts: number | null; walls: number | null; is_phrased: boolean; is_two_plus_two: boolean; tags: number | null; restarts: number | null; songs: Song[]; choreographer: string | null; stepsheet_url: string | null; technical_level: number | null; technical_sublevel: number | null; rating: number; comparisons: number; poll_enabled: boolean; seed_elo: number | null };

export const danceFields = "id,library_dance_id,name,also_known_as,choreographer,counts,walls,stepsheet_url,technical_level,technical_sublevel,rating,comparisons,songs,tags,restarts,poll_enabled,seed_elo,is_phrased,is_two_plus_two";
const levels = ["Absolute Beginner","Beginner","Improver","Intermediate","Advanced"];
const sublevels = ["Low","Medium","High"];
export function technical(d: Dance) {
  return d.technical_level ? [d.technical_sublevel ? sublevels[d.technical_sublevel-1] : "", levels[d.technical_level-1]].filter(Boolean).join(" ") : "Unclassified";
}
// All 15 subdivisions are spaced 100 points apart, from 300 to 1700.
export function difficultyFromRating(rating: number) {
  const index=Math.max(0,Math.min(14,Math.round((rating-300)/100)));
  return sublevels[index%3]+" "+levels[Math.floor(index/3)];
}
export function difficultyPosition(rating: number) {
  return Math.max(0,Math.min(100,(rating-300)/1400*100));
}
export function countsDisplay(d: Dance) { return d.counts==null?null:String(d.counts)+(d.is_phrased?" (Phrased)":""); }
export function wallsDisplay(d: Dance) { return d.walls==null?null:String(d.walls)+(d.is_two_plus_two?" (2+2)":""); }
export function structure(d: Dance) { return [d.counts!=null?countsDisplay(d)+" counts":null,d.walls!=null?wallsDisplay(d)+" walls":null].filter(Boolean).join(" · "); }
export function safeStepsheetUrl(value: string | null) {
  if(!value)return null;
  try { const url=new URL(value); return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password?url.href:null; } catch { return null; }
}

export function dancePath(d: Pick<Dance,"name"|"library_dance_id">) {
  const slug=d.name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80)||"dance";
  return "/linedancedifficulty/"+slug+"--"+d.library_dance_id;
}
export function danceIdFromPath(slug:string) {
  return slug.match(/(?:^|--)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i)?.[1]?.toLowerCase()??null;
}
