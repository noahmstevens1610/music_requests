"use client";

export type MetadataFields = { choreographer: string; counts: string; walls: string; tags: string; restarts: string; technical_level: string; technical_sublevel: string };
export const emptyMetadata: MetadataFields = {choreographer:"",counts:"",walls:"",tags:"",restarts:"",technical_level:"",technical_sublevel:""};
export function metadataFromDance(d: {choreographer?:string|null;counts?:number|null;walls?:number|null;tags?:number|null;restarts?:number|null;technical_level?:number|null;technical_sublevel?:number|null}): MetadataFields {
  return {choreographer:d.choreographer??"",counts:d.counts?.toString()??"",walls:d.walls?.toString()??"",tags:d.tags?.toString()??"",restarts:d.restarts?.toString()??"",technical_level:d.technical_level?.toString()??"",technical_sublevel:d.technical_sublevel?.toString()??""};
}
export function metadataPayload(v: MetadataFields) {
  return {choreographer:v.choreographer,counts:v.counts?Number(v.counts):null,walls:v.walls?Number(v.walls):null,tags:v.tags!==""?Number(v.tags):null,restarts:v.restarts!==""?Number(v.restarts):null,technical_level:v.technical_level?Number(v.technical_level):null,technical_sublevel:v.technical_level&&v.technical_sublevel?Number(v.technical_sublevel):null};
}
export function MetadataInputs({value,onChange,disabled=false}:{value:MetadataFields;onChange:(v:MetadataFields)=>void;disabled?:boolean}) {
 const input="w-full border-2 border-white/15 bg-black px-4 py-3 text-white outline-none focus:border-[#c4202f]";
 const label="mb-2 block text-xs font-bold uppercase tracking-wider text-white/60";
 return <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
  <label className="sm:col-span-2"><span className={label}>Choreographer(s)</span><input className={input} disabled={disabled} maxLength={300} value={value.choreographer} onChange={e=>onChange({...value,choreographer:e.target.value})}/></label>
  {(["counts","walls","tags","restarts"] as const).map(k=><label key={k}><span className={label}>{k}</span><input className={input} type="number" min={k==="tags"||k==="restarts"?0:1} max={10000} step={1} disabled={disabled} placeholder={k==="tags"||k==="restarts"?"Unknown (0 = none)":undefined} value={value[k]} onChange={e=>onChange({...value,[k]:e.target.value})}/></label>)}
  <label><span className={label}>Stepsheet Difficulty</span><select className={input} value={value.technical_level} disabled={disabled} onChange={e=>onChange({...value,technical_level:e.target.value,technical_sublevel:e.target.value?value.technical_sublevel:""})}><option value="">Unclassified</option>{["Absolute Beginner","Beginner","Improver","Intermediate","Advanced"].map((n,i)=><option key={n} value={i+1}>{n}</option>)}</select></label>
  <label><span className={label}>Subdivision</span><select className={input} value={value.technical_sublevel} disabled={disabled||!value.technical_level} onChange={e=>onChange({...value,technical_sublevel:e.target.value})}><option value="">Not assigned</option>{["Low","Medium","High"].map((n,i)=><option key={n} value={i+1}>{n}</option>)}</select></label>
 </div>;
}

