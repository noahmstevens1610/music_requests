// Only update fields explicitly provided, preserving existing library clients.
export function parseDanceMetadata(body: Record<string, unknown>) {
  const values: Record<string, string | number | boolean | null> = {};
  if ("choreographer" in body) {
    const v=body.choreographer;
    if(v!==null && (typeof v!=="string" || v.length>300)) throw new Error("Choreographer must be text (max 300 characters).");
    values.choreographer=typeof v==="string"?v.trim()||null:null;
  }
  for(const field of ["counts","walls","tags","restarts","technical_level","technical_sublevel"] as const) {
    if(!(field in body)) continue;
    const v=body[field];
    if(v===null || v==="") { values[field]=null; continue; }
    const max=field==="technical_level"?5:field==="technical_sublevel"?3:10000;
    if(typeof v!=="number" || !Number.isInteger(v) || v<((field==="tags"||field==="restarts")?0:1) || v>max) throw new Error("Invalid "+field.replaceAll("_"," ")+".");
    values[field]=v;
  }
  if ("poll_enabled" in body) {
    if (typeof body.poll_enabled !== "boolean") throw new Error("Invalid poll publication status.");
    values.poll_enabled=body.poll_enabled;
  }
  if(values.technical_level===null) values.technical_sublevel=null;
  if(values.technical_level===null || values.technical_sublevel===null) values.poll_enabled=false;
  return values;
}
