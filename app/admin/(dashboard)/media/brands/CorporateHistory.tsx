"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {operationsApi} from "./CorporateOperations";
type Brand="8lete"|"frayto";
type Cohort={platform:string;age:string;metric:string;sample:number;median:number;lengthComparison?:{short:{sample:number;median:number};long:{sample:number;median:number}}};
type Post={id:string;platform:string;providerPostId:string;publishedAt:string;excerpt:string;measuredAt?:string;values?:Record<string,number>;deliveryId?:string};
type Overview={configured:boolean;enabled:boolean;learningEnabled:boolean;limited:boolean;posts:number;withMeasurements:number;cohorts:Cohort[];rows:Post[]};
type Money={currency:string;netMinor:string};
type Outcomes={leads:number;qualified:number;won:number;revenue:Money[]};
type Attribution={events:number;configured:boolean;deliveries:(Outcomes&{deliveryId:string})[];channels:(Outcomes&{channel:string})[]};
type ImportResult={imported:number;measured:number;skipped:number;metricsAvailable:boolean;nextCursor:string|null;scope:string};
const panel="rounded-2xl border border-white/10 bg-white/[0.025] p-5 space-y-3";
const button="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-40";
const primary="rounded-xl bg-[#C6FF32] text-black px-4 py-2 text-sm font-semibold disabled:opacity-40";
const fmt=(n:number)=>n.toLocaleString("en-IN",{maximumFractionDigits:2});
const day=(s:string)=>new Date(s).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"});
function amount(m:Money){const neg=m.netMinor.startsWith("-"),d=m.netMinor.replace(/^-/,"").padStart(3,"0");return `${m.currency} ${neg?"-":""}${d.slice(0,-2)}.${d.slice(-2)}`;}
function Outcome({value}:{value:Outcomes}){return <span>{fmt(value.leads)} leads · {fmt(value.qualified)} qualified · {fmt(value.won)} won{value.revenue.map(m=>` · ${amount(m)} net collected`).join("")}</span>;}
export default function CorporateHistory({brand}:{brand:Brand}){
 const [data,setData]=useState<Overview|null>(null),[attribution,setAttribution]=useState<Attribution|null>(null),[attributionError,setAttributionError]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[platform,setPlatform]=useState("all"),[cursor,setCursor]=useState<ImportResult|null>(null),[message,setMessage]=useState("");
 const alive=useRef(true);
 const load=useCallback(async(signal?:AbortSignal)=>{
   setLoading(true);setError("");setAttributionError("");
   try{const [h,a]=await Promise.allSettled([operationsApi<Overview>(brand,"/social/history","GET",undefined,signal),operationsApi<Attribution>(brand,"/attribution","GET",undefined,signal)]);
     if(signal?.aborted||!alive.current)return;
     if(h.status==="fulfilled")setData(h.value);else{setData(null);setError(String(h.reason?.message??h.reason));}
     if(a.status==="fulfilled")setAttribution(a.value);else{setAttribution(null);setAttributionError("Business attribution unavailable; social history is unaffected.");}
   }finally{if(!signal?.aborted&&alive.current)setLoading(false);}
 },[brand]);
 useEffect(()=>{alive.current=true;const c=new AbortController();void load(c.signal);return()=>{alive.current=false;c.abort();};},[load]);
 const run=async(next:boolean)=>{
   if(next&&!cursor?.nextCursor)return;
   setBusy(true);setError("");setMessage("");
   try{const r=await operationsApi<ImportResult>(brand,"/social/history/import","POST",next?{cursor:cursor?.nextCursor,scope:cursor?.scope}:{});
     if(!alive.current)return;setCursor(r);setMessage(`${r.imported} posts processed; ${r.measured} with dated metrics; ${r.skipped} skipped. ${r.metricsAvailable?"Metrics query accepted.":"Metrics unavailable; metadata only."} ${r.nextCursor?"More history available.":"Provider returned the final page."}`);await load();
   }catch(e){if(alive.current)setError(e instanceof Error?e.message:String(e));}finally{if(alive.current)setBusy(false);}
 };
 const rows=data?.rows.filter(r=>platform==="all"||r.platform===platform)??[];
 const cohorts=data?.cohorts.filter(r=>platform==="all"||r.platform===platform)??[];
 return <div className="space-y-5">
  <section className={panel}><h3 className="text-lg font-bold">Historical performance &amp; marketing intelligence</h3><p className="text-sm text-white/60">Read-only import of sent Buffer posts into a separate company archive. Never creates drafts, sends posts or consumes AI calls. Imported historical posts are not automatically associated with a campaign or approved content.</p>
   <div className="flex flex-wrap gap-2"><button className={primary} disabled={busy||loading||!data?.enabled||!data?.configured} onClick={()=>void run(false)}>Start / refresh history</button><button className={button} disabled={busy||loading||!data?.enabled||!cursor?.nextCursor} onClick={()=>void run(true)}>Import next page</button><button className={button} disabled={busy||loading} onClick={()=>void load()}>Refresh report</button></div>
   <p className="text-xs text-white/55">Each request reads up to 20 posts. Continue until the last page. Restart is safe; stable provider IDs prevent duplicate archive rows. Cursor is session-only. Buffer metrics are experimental and may be unavailable.</p>
   {message&&<p className="text-sm text-[#C6FF32]" role="status">{message}</p>}
   {error&&<p className="text-sm text-amber-200" role="alert">{error}</p>}
   {loading&&<p className="text-sm">Loading history…</p>}
   {data&&<><div className="grid grid-cols-2 md:grid-cols-3 gap-3">{[["Imported posts",data.posts],["With dated measurements",data.withMeasurements],["Comparable cohorts",data.cohorts.length]].map(([label,n])=><div key={label} className="rounded-lg bg-white/[0.04] p-3"><p className="text-xs text-white/55">{label}</p><p className="font-bold text-xl">{n}</p></div>)}</div><p className="text-sm">{data.learningEnabled?"Editorial learning enabled for future generation.":"Editorial learning disabled. Set HSAKAA_CORPORATE_HISTORY_LEARNING_ENABLED=true to enable."}</p>{!data.configured&&<p className="text-amber-200 text-sm">Configure separate company Buffer organizations and channel IDs.</p>}{data.limited&&<p className="text-amber-200 text-sm">Report limited to newest 2,000 imported posts; archive is retained. Learning skips truncated platform datasets.</p>}</>}
  </section>
  <label className="block text-sm">Platform filter <select className="ml-2 rounded-lg border border-white/15 bg-black/30 p-2" value={platform} onChange={e=>setPlatform(e.target.value)}>{["all","linkedin","instagram","facebook","x"].map(p=><option key={p}>{p}</option>)}</select></label>
  <section className={panel}><h3 className="font-bold">Comparable performance observations</h3><p className="text-sm text-white/55">Same platform, same measurement-age range, same metric. At least five positive observations per cohort. Zeroes may mean unavailable and are excluded from medians; results may therefore skew upward. Length splits require five observations in each group and do not establish causality.</p>
   {!cohorts.length?<p className="text-sm text-white/60">Not enough comparable historical measurements yet.</p>:<div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="text-white/55"><tr>{["Platform","Age","Metric","Sample","Median","Text length (≤300 / >300 characters)"].map(s=><th key={s} className="p-2">{s}</th>)}</tr></thead><tbody>{cohorts.map(c=><tr key={`${c.platform}:${c.age}:${c.metric}`} className="border-t border-white/10"><td className="p-2">{c.platform}</td><td className="p-2">{c.age}</td><td className="p-2">{c.metric}</td><td className="p-2">{c.sample}</td><td className="p-2">{fmt(c.median)}</td><td className="p-2">{c.lengthComparison?`${fmt(c.lengthComparison.short.median)} (n=${c.lengthComparison.short.sample}) / ${fmt(c.lengthComparison.long.median)} (n=${c.lengthComparison.long.sample})`:"—"}</td></tr>)}</tbody></table></div>}
  </section>
  <section className={panel}><h3 className="font-bold">Actual business outcomes by channel</h3><p className="text-sm text-white/55">All-time matched company events from 2.6. Not restricted to this imported archive or measurement period. Do not divide these totals by historical impressions to infer conversion rates.</p>{attributionError&&<p className="text-sm text-amber-200">{attributionError}</p>}{attribution?.channels.filter(c=>platform==="all"||c.channel===platform).map(c=><div className="border-t border-white/10 py-2 text-sm" key={c.channel}><b>{c.channel}</b> · <Outcome value={c}/></div>)}{attribution&&!attribution.channels.filter(c=>platform==="all"||c.channel===platform).length&&<p className="text-sm text-white/55">No matched business outcomes recorded for this selection.</p>}</section>
  <section className={panel}><h3 className="font-bold">Imported post archive</h3><p className="text-xs text-white/55">Newest 100 posts across configured channels. Exact provider post/channel/platform matches may link to HSAKAA attribution. A dash or no recorded event is not evidence of zero performance.</p>{!rows.length&&<p className="text-sm text-white/55">No imported posts in this selection.</p>}{rows.map(r=>{const outcome=attribution?.deliveries.find(d=>d.deliveryId===r.deliveryId);return <div key={r.id} className="border-t border-white/10 py-3 space-y-1"><p className="text-xs text-white/55">{r.platform} · {day(r.publishedAt)} · {r.deliveryId?"HSAKAA linked":"Historical only"}</p><p className="whitespace-pre-wrap break-words text-sm">{r.excerpt||"(No text supplied)"}</p><p className="text-xs text-white/60">{r.measuredAt?`Measured ${day(r.measuredAt)} · `:""}{Object.entries(r.values??{}).map(([k,v])=>`${k}: ${v===0?"0 / unavailable":fmt(v)}`).join(" · ")||"Metrics unavailable"}</p><p className="text-xs text-white/60">{outcome?<Outcome value={outcome}/>:r.deliveryId?"No matched business events available":"No verified attribution link"}</p></div>;})}</section>
 </div>;
}
