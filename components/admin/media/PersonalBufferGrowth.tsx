"use client";

import {useCallback,useEffect,useState} from "react";
import {studioRequest} from "@/lib/api/media-studio";

type Channel={id:string;organizationId:string;platform:string;name:string;externalLink?:string;unavailable?:boolean;lastSync?:string;error?:string;metricsWarning?:string;cursor?:string|null};
type Post={postId:string;channelId:string;platform:string;format:string;text:string;sentAt:string;externalLink?:string;metrics:Record<string,number>;metricsUpdatedAt?:string};
type Promotion={postId:string;channelId:string;platform:string;format:string;text:string;externalLink?:string;ratio:number;metric:string;denominator:string;sample:number;ageWindow:string;action:string;reason:string};
type View={configured:boolean;channels:Channel[];lastSync:string|null;running:boolean;imported:number;measured:number;posts:Post[];promotions:Promotion[];profiles:{platform:string;bio:string;actions:string[]}[];roadmap:{channelId:string;platform:string;postCount:number;measured:number;suggestion:string;candidate?:string}[];notes:string[]};
type Discovery={configured:boolean;reachable:boolean;error?:string;channels:Channel[]};
const base="studio/growth/buffer";
const btn="rounded-xl border border-white/20 px-3 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-50";
const box="rounded-2xl border border-white/10 p-4 space-y-3";
const safeLink=(url?:string)=>typeof url==="string"&&/^https:\/\//i.test(url)?url:undefined;
const short=(text:string)=>text.length>220?`${text.slice(0,220)}…`:text;
export function PersonalBufferGrowth(){
  const [view,setView]=useState<View|null>(null);
  const [discovery,setDiscovery]=useState<Discovery|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const [pending,setPending]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [showSettings,setShowSettings]=useState(false);
  const refresh=useCallback(async()=>{const data=await studioRequest<View>(base);setView(data);return data;},[]);
  useEffect(()=>{void refresh().catch(e=>setError(String(e instanceof Error?e.message:e)));},[refresh]);
  async function run(name:string,fn:()=>Promise<void>){
    setPending(name);setError("");setNotice("");
    try{await fn();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setPending("");}
  }
  async function connect(){
    const data=await studioRequest<Discovery>(`${base}/channels`);
    setDiscovery(data);setSelected(view?.channels.map(c=>c.id)??[]);setShowSettings(true);
  }
  async function save(){
    const data=await studioRequest<View>(`${base}/channels`,"POST",{channelIds:selected});
    setView(data);setShowSettings(false);
    if(data.channels.length){
      setNotice("Personal channels saved. Automatic hourly sync enabled.");
      setView(await studioRequest<View>(`${base}/sync`,"POST"));
    }
  }
  return <div className="space-y-4 rounded-2xl border border-white/15 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-lg font-black">Personal growth · Buffer</h3><p className="text-sm text-white/60">Your own channels, history, next steps and promotion recommendations.</p></div>
      <div className="flex flex-wrap gap-2">
        <button className={btn} disabled={!!pending} onClick={()=>void run("connect",connect)}>{view?.channels.length?"Manage channels":"Connect Buffer"}</button>
        <button className={btn} disabled={!!pending||!view?.channels.length} onClick={()=>void run("sync",async()=>{setView(await studioRequest<View>(`${base}/sync`,"POST"));setNotice("History sync finished. Check individual channel results below.");})}>{pending==="sync"?"Syncing…":"Sync now"}</button>
        <button className={btn} disabled={!!pending} onClick={()=>void run("refresh",async()=>{await refresh();})}>Refresh</button>
      </div>
    </div>
    {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
    {notice&&<p className="text-sm text-lime-300">{notice}</p>}
    {view&&!view.configured&&<p className="text-sm text-amber-200">Add your personal Buffer API key to the backend as BUFFER_API_KEY, then restart. Do not paste the secret in this page.</p>}
    {showSettings&&<div className={box}>
      <h4 className="font-semibold">Select your personal profiles only</h4>
      <p className="text-xs text-white/60">Connect Instagram Creator, LinkedIn profile, YouTube and X in <a href="https://buffer.com" target="_blank" rel="noreferrer" className="underline">Buffer</a> first. Company channel IDs already configured in HSAKAA are excluded.</p>
      {discovery?.error&&<p className="text-sm text-amber-200">{discovery.error}</p>}
      {!discovery?.channels.length&&<p className="text-sm text-white/60">No supported channels available. Check your key and Buffer connections.</p>}
      {discovery?.channels.map(c=><label key={c.id} className="flex items-center gap-3 rounded-lg border border-white/10 p-3 text-sm"><input type="checkbox" checked={selected.includes(c.id)} disabled={c.unavailable||!!pending} onChange={e=>setSelected(old=>e.target.checked?[...old,c.id]:old.filter(x=>x!==c.id))}/><span>{c.name} · {c.platform}{c.unavailable?" · reconnect required":""}{safeLink(c.externalLink)&&<a href={safeLink(c.externalLink)} target="_blank" rel="noreferrer" className="ml-2 underline">Profile</a>}</span></label>)}
      <div className="flex gap-2"><button className={btn} disabled={!!pending||!discovery?.reachable} onClick={()=>void run("save",save)}>Save personal channels & sync</button><button className={btn} disabled={!!pending} onClick={()=>setShowSettings(false)}>Cancel</button></div>
    </div>}
    {view&&<>
      <div className="grid gap-2 sm:grid-cols-3">
        {[["Connected channels",view.channels.length],["Imported posts",view.imported],["Posts with positive metrics",view.measured]].map(([label,value])=><div key={label} className="rounded-xl bg-white/[.04] p-3"><p className="text-xs text-white/60">{label}</p><p className="text-2xl font-bold">{value}</p></div>)}
      </div>
      <p className="text-xs text-white/60">Last sync attempt: {view.lastSync?new Date(view.lastSync).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"Not yet"} · Hourly refresh after selection · IST</p>
      {view.channels.map(c=><div key={c.id} className="text-sm"><strong>{c.name}</strong> · {c.platform} · {c.error?"Sync issue":c.lastSync?"Synced":"Awaiting sync"}{c.cursor?" · older history pending":""}{c.error&&<p className="text-amber-200">{c.error}</p>}{c.metricsWarning&&<p className="text-amber-200">Metrics unavailable: {c.metricsWarning}</p>}</div>)}
      <div className={box}>
        <h4 className="font-semibold">What to promote</h4>
        <p className="text-xs text-white/60">Comparable observed performance, not a promise of ad results. No automatic spend.</p>
        {!view.promotions.length&&<p className="text-sm text-white/60">No evidence-backed recommendation yet. At least five same-channel, same-format, comparable-age positive measurements are needed; missing metrics are not treated as failures.</p>}
        {view.promotions.map(p=><div key={`${p.channelId}:${p.postId}`} className="rounded-xl border border-white/10 p-3 space-y-1 text-sm"><p className="font-bold">{p.platform} · {p.format} · {p.ratio}× comparable median</p><p>{short(p.text)||"(No post text supplied)"}</p><p className="text-xs text-white/60">{p.reason} {p.sample} posts · {p.ageWindow}.</p><p>{p.action}</p>{safeLink(p.externalLink)&&<a className="underline" href={safeLink(p.externalLink)} target="_blank" rel="noreferrer">Open original post</a>}</div>)}
      </div>
      <div className={box}>
        <h4 className="font-semibold">Next week’s roadmap</h4>
        {!view.roadmap.length&&<p className="text-sm text-white/60">Connect channels to start evidence-based recommendations.</p>}
        {view.roadmap.map(r=><div key={r.channelId} className="text-sm"><strong>{r.platform}</strong> · {r.measured}/{r.postCount} measured posts<p className="text-white/70">{r.suggestion}</p>{r.candidate&&<p className="text-xs text-white/50">Example: {r.candidate}</p>}</div>)}
        <p className="text-xs text-white/60">Comparable strong and weak examples inform future writing automatically. Your series and weekly quotas are preserved.</p>
      </div>
      <div className={box}>
        <h4 className="font-semibold">Profile improvements</h4>
        <p className="text-xs text-white/60">Suggested copy based on your personal brand, not a live audit of your profile. Apply changes yourself on each platform.</p>
        {view.profiles.map(p=><details key={p.platform} className="rounded-xl border border-white/10 p-3 text-sm"><summary className="cursor-pointer font-semibold capitalize">{p.platform}</summary><p className="mt-2 whitespace-pre-wrap">{p.bio}</p><button className={`${btn} mt-2`} onClick={()=>void navigator.clipboard.writeText(p.bio).then(()=>setNotice(`${p.platform} bio copied.`)).catch(()=>setError("Clipboard unavailable; select the text to copy it."))}>Copy suggested bio</button><ul className="mt-2 list-disc space-y-1 pl-5 text-white/70">{p.actions.map(a=><li key={a}>{a}</li>)}</ul></details>)}
      </div>
      <details className={box}><summary className="cursor-pointer font-semibold">Post history · latest {view.posts.length}</summary>
        {view.posts.map(p=><div key={`${p.channelId}:${p.postId}`} className="border-t border-white/10 py-3 text-sm"><p className="text-xs text-white/60">{p.platform} · {p.format} · {new Date(p.sentAt).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"})}</p><p>{short(p.text)||"(No post text supplied)"}</p><p className="text-xs text-white/70">{Object.entries(p.metrics).filter(([,v])=>v>0).map(([k,v])=>`${k}: ${v.toLocaleString("en-IN")}`).join(" · ")||"No positive metrics available"}</p>{safeLink(p.externalLink)&&<a className="underline" href={safeLink(p.externalLink)} target="_blank" rel="noreferrer">Open post</a>}</div>)}
      </details>
      <p className="text-xs text-white/50">{view.notes.join(" ")}</p>
    </>}
  </div>;
}
