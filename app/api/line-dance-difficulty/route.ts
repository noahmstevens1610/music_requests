import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";
const MAX_RATING_GAP = 300;
const MAX_SEED_GAP = 400;
const COOKIE = "big_iron_difficulty_voter";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fields = "id,library_dance_id,name,also_known_as,choreographer,counts,walls,stepsheet_url,technical_level,technical_sublevel,rating,comparisons,songs,tags,restarts,poll_enabled,seed_elo,is_phrased,is_two_plus_two";
function failure(message: string, status = 503) {
  return NextResponse.json({ error: message }, { status });
}
function voter(request: NextRequest) {
  const value = request.cookies.get(COOKIE)?.value;
  return value && uuid.test(value) ? value : randomUUID();
}
function attach(response: NextResponse, id: string) {
  response.cookies.set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
export async function GET(request: NextRequest) {
  try {
    const id = voter(request);
    const { error: syncError } = await supabaseAdmin.rpc("sync_difficulty_catalog");
    if (syncError) throw syncError;
    const dances = [];
    for (let offset=0;;offset+=500) {
      const { data, error } = await supabaseAdmin.from("difficulty_library_catalog").select(fields).order("rating", { ascending: false }).order("name").order("id").range(offset,offset+499);
      if (error) throw error;
      dances.push(...data);
      if (data.length<500) break;
    }
    const votes = [];
    for(let offset=0;;offset+=500){
      const {data,error}=await supabaseAdmin.from("difficulty_votes").select("id,dance_low,dance_high").eq("voter_id",id).order("id").range(offset,offset+499);
      if(error) throw error;
      votes.push(...data);
      if(data.length<500) break;
    }
    const voted = new Set(votes.map(v => [v.dance_low,v.dance_high].sort().join(":")));
    const skipped = new Set((request.nextUrl.searchParams.get("skip") || "").slice(0,16000).split(","));
    const unknown = new Set<string>();
    const now=new Date().toISOString();
    for(let offset=0;;offset+=500){
      const {data,error}=await supabaseAdmin.from("difficulty_unknown_dances").select("dance_id").eq("voter_id",id).gt("expires_at",now).order("dance_id").range(offset,offset+499);
      if(error)throw error;
      for(const row of data)unknown.add(row.dance_id);
      if(data.length<500)break;
    }
    const published=dances.filter(d=>d.poll_enabled && d.seed_elo!=null);
    const eligible=published.filter(d=>!unknown.has(d.id));
    const hiddenCount=published.length-eligible.length;
    // Compare nearby ratings, prioritizing close and under-compared dances.
    // Never widen the window to fill the poll with obvious mismatches.
    let pair: { a: string; b: string; priority: number } | undefined;
    for (let i=0; i<eligible.length; i++) {
      for (let j=i+1; j<eligible.length; j++) {
        const a=eligible[i], b=eligible[j];
        const key = [a.id,b.id].sort().join(":");
        if (voted.has(key) || skipped.has(key)) continue;
        const gap=Math.abs(a.rating-b.rating);
        const seedGap=Math.abs(a.seed_elo-b.seed_elo);
        if(gap>MAX_RATING_GAP || seedGap>MAX_SEED_GAP) continue;
        const priority=gap/25+Math.log2(1+a.comparisons)+Math.log2(1+b.comparisons)+Math.random()*2;
        if (!pair || priority<pair.priority) pair={a:a.id,b:b.id,priority};
      }
    }
    const restore=(request.nextUrl.searchParams.get("restore")||"").split(",");
    const ra=eligible.find(d=>d.id===restore[0]), rb=eligible.find(d=>d.id===restore[1]);
    const restored=restore.length===2&&ra&&rb&&ra.id!==rb.id&&Math.abs(ra.rating-rb.rating)<=MAX_RATING_GAP&&Math.abs(ra.seed_elo-rb.seed_elo)<=MAX_SEED_GAP&&!voted.has([...restore].sort().join(":"))?restore:null;
    const matchup=restored ?? (pair ? (Math.random()<0.5 ? [pair.a,pair.b] : [pair.b,pair.a]) : null);
    return attach(NextResponse.json({ dances, matchup, votesCast: votes.length, hiddenCount, lastVoteId: votes.length?String(votes[votes.length-1].id):null }),id);
  } catch {
    return failure("Difficulty polling is temporarily unavailable.");
  }
}

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (origin && origin !== request.nextUrl.origin && origin !== "https://bigironswing.com" && origin !== "https://www.bigironswing.com") return failure("Invalid origin.",403);
    const id=request.cookies.get(COOKIE)?.value;
    if (!id || !uuid.test(id)) return failure("Refresh the page before voting.",400);
    const body=await request.json().catch(()=>null);
    if (!body || typeof body.a!=="string" || typeof body.b!=="string" || !uuid.test(body.a) || !uuid.test(body.b) || body.a===body.b || ![-1,0,1].includes(body.choice)) return failure("Invalid comparison.",400);
    const {data: available,error: lookupError}=await supabaseAdmin.from("difficulty_catalog").select("id").in("id",[body.a,body.b]);
    if(lookupError) return failure("Could not verify comparison.");
    if(available.length!==2) return failure("This comparison is no longer available.",400);
    const {data,error}=await supabaseAdmin.rpc("record_difficulty_vote",{p_voter:id,p_a:body.a,p_b:body.b,p_choice:body.choice});
    if(error) return failure(error.code==="22023"?"This comparison is no longer available.":"Could not save your vote.",error.code==="22023"?400:503);
    if(!data) return failure("You already voted on this pair.",409);
    return attach(NextResponse.json({ok:true}),id);
  } catch { return failure("Could not save your vote."); }
}

export async function DELETE(request: NextRequest) {
  try {
    const origin=request.headers.get("origin");
    if(origin && origin!==request.nextUrl.origin && origin!=="https://bigironswing.com" && origin!=="https://www.bigironswing.com") return failure("Invalid origin.",403);
    const id=request.cookies.get(COOKIE)?.value;
    if(!id||!uuid.test(id)) return failure("Refresh the page before undoing a vote.",400);
    const body=await request.json().catch(()=>null);
    if(!body||typeof body.voteId!=="string"||!/^\d{1,18}$/.test(body.voteId)) return failure("Invalid vote.",400);
    const {data,error}=await supabaseAdmin.rpc("undo_last_difficulty_vote",{p_voter:id,p_expected_id:body.voteId});
    if(error)return failure("Could not undo your vote.");
    if(!data)return failure("Your last vote changed or was already undone. Refresh the poll.",409);
    return attach(NextResponse.json({ok:true,matchup:data.matchup}),id);
  } catch { return failure("Could not undo your vote."); }
}

export async function PATCH(request: NextRequest) {
  try {
    const origin=request.headers.get("origin");
    if(origin && origin!==request.nextUrl.origin && origin!=="https://bigironswing.com" && origin!=="https://www.bigironswing.com") return failure("Invalid origin.",403);
    const id=request.cookies.get(COOKIE)?.value;
    if(!id||!uuid.test(id))return failure("Refresh the page before hiding a dance.",400);
    const body=await request.json().catch(()=>null);
    if(!body||typeof body.danceId!=="string"||!uuid.test(body.danceId))return failure("Invalid dance.",400);
    const {data,error}=await supabaseAdmin.rpc("mark_difficulty_dance_unknown",{p_voter:id,p_dance:body.danceId});
    if(error)return failure("Could not hide this dance.");
    if(!data)return failure("This dance is no longer available.",400);
    return attach(NextResponse.json({ok:true}),id);
  }catch{return failure("Could not hide this dance.");}
}
