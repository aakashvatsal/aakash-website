"use client";
import { useCallback,useEffect,useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, ClipboardList, History, Plus, Settings2, Trash2 } from "lucide-react";
import { archiveHobby,createHobby,updateHobby,getHobbyManagementDetail,getHobbySessionHistory,getHobbyReviewHistory,generateHobbyReview,logHobbySession,linkHobbyResource,unlinkHobbyResource,advanceHobby } from "@/lib/api/hobbies";
import type { HobbyCategory,HobbyStatus,HobbyIntensity,HobbyPracticeTimeWindow,HobbyPracticeSession,HobbyReview } from "@/types/hobbies";
import type { RoadmapItem } from "@/types/hobby-roadmap";
import type { LibraryItem } from "@/types/library";
import { ChessIntelligencePanel } from "./ChessIntelligencePanel";
const panel="rounded-2xl border border-white/10 bg-white/[0.025] p-5";
const button="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6FF32] px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-40";
const secondary="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-sm text-white/80 hover:bg-white/5 disabled:opacity-40";
const field="w-full rounded-xl border border-white/15 bg-[#171717] px-3 py-2.5 text-sm text-white";
const label="block text-sm font-medium text-white/65";
const statuses: HobbyStatus[]=["active","maintenance","paused","backlog","completed"];
const categories:HobbyCategory[]=["music","creative","cognitive","physical","language","social","practical","other"];
const fmt=(value:string)=>new Date(value).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"});
type Detail=Awaited<ReturnType<typeof getHobbyManagementDetail>>;
type Props={items:RoadmapItem[]; selected:string; onSelect:(id:string)=>void; onChanged:()=>Promise<void>; libraryItems:LibraryItem[]; editTarget:(id:string)=>void; openChess?:boolean};
export function HobbyWorkspaceManagement({items,selected,onSelect,onChanged,libraryItems,editTarget,openChess}:Props){
  const [mode,setMode]=useState<"settings"|"history"|"resources"|"chess">("settings");
  const [adding,setAdding]=useState(false);
  const [newName,setNewName]=useState("");
  const [newGoal,setNewGoal]=useState("");
  const [newCategory,setNewCategory]=useState<HobbyCategory>("other");
  const [newStatus,setNewStatus]=useState<HobbyStatus>("backlog");
  const [detail,setDetail]=useState<Detail|null>(null);
  const [sessions,setSessions]=useState<HobbyPracticeSession[]>([]);
  const [reviews,setReviews]=useState<HobbyReview[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [archiveConfirm,setArchiveConfirm]=useState(false);
  const [logMinutes,setLogMinutes]=useState("20");
  const [logFocus,setLogFocus]=useState("");
  const [logNotes,setLogNotes]=useState("");
  const [resource,setResource]=useState("");
  const item=items.find(h=>h.id===selected);
  const load=useCallback(async(id:string)=>{
    const [d,s,r]=await Promise.all([getHobbyManagementDetail(id),getHobbySessionHistory(id),getHobbyReviewHistory(id)]);
    setDetail(d);setSessions(s);setReviews(r);
  },[]);
  useEffect(()=>{let live=true;setDetail(null);setError("");setArchiveConfirm(false);if(selected)Promise.all([getHobbyManagementDetail(selected),getHobbySessionHistory(selected),getHobbyReviewHistory(selected)]).then(([d,s,r])=>{if(live){setDetail(d);setSessions(s);setReviews(r);}}).catch(e=>{if(live)setError(e instanceof Error?e.message:"Unable to load details");});return()=>{live=false;};},[selected]);
  useEffect(()=>{setMode(old=>item?.adapter==="chess"&&(openChess||new URLSearchParams(window.location.search).get("hobby")==="chess")?"chess":old==="chess"&&item?.adapter!=="chess"?"settings":old);},[item?.adapter,openChess]);
  async function run(op:()=>Promise<void>,text:string){setBusy(true);setError("");setMessage("");try{await op();await onChanged();setMessage(text);}catch(e){setError(e instanceof Error?e.message:"Operation failed");}finally{setBusy(false);}}
  const patch=(data:Partial<Detail>)=>setDetail(d=>d?{...d,...data}:d);
  return <div className="space-y-4">
    {(error||message)&&<p role={error?"alert":"status"} className={"rounded-xl p-3 text-sm "+(error?"bg-red-400/10 text-red-200":"bg-[#C6FF32]/5 text-[#DFFF87]")}>{error||message}</p>}
    <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-white">Your hobby portfolio</h2><button className={button} onClick={()=>setAdding(v=>!v)}><Plus className="h-4 w-4"/>{adding?"Close":"Add hobby"}</button></div>
    {adding&&<form className={panel+" space-y-3"} onSubmit={e=>{e.preventDefault();void run(async()=>{await createHobby({name:newName.trim(),goal:newGoal.trim(),category:newCategory,status:newStatus,weeklyTargetMinutes:60,targetSessionsPerWeek:3,recommendedSessionMinutes:20});setAdding(false);setNewName("");setNewGoal("");},"Hobby added. Set its personal deadline from Your plan.");}}>
      <div className="grid gap-3 sm:grid-cols-2"><label className={label}>Name<input className={"mt-1 "+field} required maxLength={120} value={newName} onChange={e=>setNewName(e.target.value)}/></label><label className={label}>Category<select className={"mt-1 "+field} value={newCategory} onChange={e=>setNewCategory(e.target.value as HobbyCategory)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div>
      <label className={label}>Goal<input className={"mt-1 "+field} maxLength={1200} value={newGoal} onChange={e=>setNewGoal(e.target.value)}/></label>
      <label className={label}>Status<select className={"mt-1 "+field} value={newStatus} onChange={e=>setNewStatus(e.target.value as HobbyStatus)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><button className={button} disabled={busy||!newName.trim()}>Create hobby</button>
    </form>}
    <div className="grid gap-4 xl:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="space-y-2">{items.map(h=><button key={h.id} onClick={()=>onSelect(h.id)} className={"w-full rounded-xl border p-4 text-left "+(selected===h.id?"border-[#C6FF32]/35 bg-[#C6FF32]/[0.06]":"border-white/10 bg-white/[0.025] hover:bg-white/5")}><div className="flex items-center justify-between"><p className="font-semibold text-white">{h.name}</p><ChevronRight className="h-4 w-4 text-white/45"/></div><p className="mt-1 text-xs capitalize text-white/50">{h.status}</p></button>)}{!items.length&&<p className="text-sm text-white/50">Add a hobby to start.</p>}</aside>
      {item&&<div className="min-w-0 space-y-4">
        <section className={panel}><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="text-2xl font-semibold text-white">{item.name}</h3><p className="mt-1 text-sm text-white/55">{item.goal||"No goal set"}</p></div><button className={secondary} onClick={()=>editTarget(item.id)}>Edit goal & timeline</button></div>
        <div className="mt-5 flex flex-wrap gap-2">{(["settings","history","resources",...(item.adapter==="chess"?["chess"]:[])] as const).map(t=><button key={t} onClick={()=>setMode(t as typeof mode)} className={"rounded-lg px-3 py-2 text-sm font-medium "+(mode===t?"bg-white/10 text-white":"text-white/50 hover:bg-white/5")}>{t==="settings"?<Settings2 className="mr-1 inline h-4 w-4"/>:t==="history"?<History className="mr-1 inline h-4 w-4"/>:t==="resources"?<BookOpen className="mr-1 inline h-4 w-4"/>:<ClipboardList className="mr-1 inline h-4 w-4"/>}{t==="chess"?"Game analysis":t.charAt(0).toUpperCase()+t.slice(1)}</button>)}</div></section>
        {mode==="chess"&&item.adapter==="chess"&&<ChessIntelligencePanel/>}
        {!detail&&mode!=="chess"&&<p className={panel}>Loading hobby information…</p>}
        {detail&&mode==="settings"&&<section className={panel+" space-y-4"}>
          <form className="space-y-4" onSubmit={e=>{e.preventDefault();void run(async()=>{await updateHobby(item.id,{name:detail.name,status:detail.status,category:detail.category,intensity:detail.intensity,preferredPracticeTime:detail.preferredPracticeTime});await load(item.id);},"Settings saved.");}}>
            <h4 className="font-semibold text-white">Hobby settings</h4><div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>Name<input required className={"mt-1 "+field} value={detail.name} onChange={e=>patch({name:e.target.value})}/></label>
            <label className={label}>Status<select className={"mt-1 "+field} value={detail.status} onChange={e=>patch({status:e.target.value as HobbyStatus})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
            <label className={label}>Category<select className={"mt-1 "+field} value={detail.category} onChange={e=>patch({category:e.target.value as HobbyCategory})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
            <label className={label}>Intensity<select className={"mt-1 "+field} value={detail.intensity} onChange={e=>patch({intensity:e.target.value as HobbyIntensity})}>{["primary","secondary","maintenance"].map(c=><option key={c}>{c}</option>)}</select></label>
            <label className={label}>Preferred practice time<select className={"mt-1 "+field} value={detail.preferredPracticeTime} onChange={e=>patch({preferredPracticeTime:e.target.value as HobbyPracticeTimeWindow})}>{["morning","afternoon","evening","flexible"].map(c=><option key={c}>{c}</option>)}</select></label></div><button className={button} disabled={busy}>Save settings</button>
          </form>
          <div className="border-t border-white/10 pt-4"><h4 className="font-semibold text-white">Curriculum</h4>{detail.curriculum?.length? <div className="mt-2 divide-y divide-white/10">{detail.curriculum.map(stage=><div key={stage.key} className="py-3"><div className="flex justify-between gap-2"><p className="text-sm font-medium">{stage.title}</p><span className="text-xs capitalize text-white/55">{stage.status}</span></div>{stage.objective&&<p className="mt-1 text-xs text-white/50">{stage.objective}</p>}{stage.status==="current"&&stage.completionCriteria?.map(c=><p key={c} className="mt-1 text-xs text-white/50">• {c}</p>)}</div>)}</div>:<p className="mt-2 text-sm text-white/50">No saved curriculum. Use your evidence-based next session.</p>}{detail.curriculum?.some(s=>s.status==="current")&&<button className={secondary} disabled={busy} onClick={()=>void run(async()=>{await advanceHobby(item.id);await load(item.id);},"Curriculum advanced by your confirmation; assessment scores unchanged.")}>Confirm current stage completed</button>}</div>
          <div className="border-t border-white/10 pt-4">{archiveConfirm?<div className="space-y-2"><p className="text-sm text-red-200">Archive {item.name}? Its history is retained.</p><button className="mr-2 rounded-xl bg-red-600 px-3 py-2 text-sm text-white disabled:opacity-40" disabled={busy} onClick={()=>void run(async()=>{await archiveHobby(item.id);setArchiveConfirm(false);},"Archived. Existing records are kept.")}>Confirm archive</button><button className={secondary} onClick={()=>setArchiveConfirm(false)}>Cancel</button></div>:<button className="inline-flex items-center gap-2 text-sm text-red-300" onClick={()=>setArchiveConfirm(true)}><Trash2 className="h-4 w-4"/> Archive hobby</button>}</div>
        </section>}
        {detail&&mode==="history"&&<><section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold text-white">Practice history · {sessions.length} sessions</h4><Link href={"/admin/hobbies/skills?hobby="+encodeURIComponent(item.id)} className={secondary}>Assessment results</Link></div><div className="mt-3 max-h-[460px] overflow-y-auto divide-y divide-white/10">{sessions.length?sessions.map(s=><div key={s._id} className="flex justify-between gap-3 py-3"><div><p className="text-sm font-medium text-white">{s.focus||"Practice"}</p><p className="mt-1 text-xs text-white/50">{fmt(s.startedAt)} · {s.ownerConfirmed?"Confirmed":s.status}</p>{s.notes&&<p className="mt-1 text-sm text-white/60">{s.notes}</p>}</div><p className="shrink-0 text-sm text-white/70">{s.durationMinutes} min</p></div>):<p className="py-3 text-sm text-white/50">No recorded sessions.</p>}</div></section>
        <form className={panel+" space-y-3"} onSubmit={e=>{e.preventDefault();void run(async()=>{await logHobbySession(item.id,{durationMinutes:Number(logMinutes),focus:logFocus||item.next.focus,notes:logNotes});setLogNotes("");setLogFocus("");await load(item.id);},"Practice logged and confirmed.");}}><h4 className="font-semibold">Log completed practice</h4><label className={label}>Actual minutes<input required className={"mt-1 "+field} type="number" min={1} max={300} value={logMinutes} onChange={e=>setLogMinutes(e.target.value)}/></label><label className={label}>Focus<input className={"mt-1 "+field} value={logFocus} onChange={e=>setLogFocus(e.target.value)} placeholder={item.next.focus}/></label><label className={label}>Notes<textarea className={"mt-1 "+field} value={logNotes} onChange={e=>setLogNotes(e.target.value)}/></label><button className={button} disabled={busy}>Confirm completed session</button></form>
        <section className={panel}><div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">Coaching reviews</h4><div className="flex gap-2">{(["weekly","monthly"] as const).map(period=><button key={period} className={secondary} disabled={busy} onClick={()=>void run(async()=>{await generateHobbyReview(item.id,period,true);await load(item.id);},"Review generated.")}>{period==="weekly"?"Weekly":"Monthly"} review</button>)}</div></div><div className="mt-3 space-y-3">{reviews.length?reviews.map((r,i)=><details className="rounded-xl border border-white/10 p-3" key={r._id||i}><summary className="cursor-pointer text-sm font-medium capitalize">{r.period} · {fmt(r.periodStart)}</summary><p className="mt-2 text-sm text-white/70">{r.summary}</p>{r.nextFocus&&<p className="mt-2 text-sm text-[#C6FF32]">{r.nextFocus}</p>}{r.coachingNotes?.map((n,j)=><p key={j} className="mt-1 text-xs text-white/60">{n}</p>)}</details>):<p className="text-sm text-white/50">No coaching reviews.</p>}</div></section></>}
        {detail&&mode==="resources"&&<section className={panel}><h4 className="font-semibold">Linked resources</h4><div className="mt-3 divide-y divide-white/10">{detail.resources?.length?detail.resources.map(r=><div className="flex items-center justify-between gap-3 py-3" key={r._id}><div><p className="font-medium text-white">{r.title}</p><p className="text-xs text-white/50">{r.type} · {r.status}</p></div><button className={secondary} disabled={busy} onClick={()=>void run(async()=>{await unlinkHobbyResource(item.id,r._id);await load(item.id);},"Resource unlinked.")}>Unlink</button></div>):<p className="py-2 text-sm text-white/50">No linked resources.</p>}</div><div className="mt-4 flex flex-col gap-2 sm:flex-row"><select className={field} value={resource} onChange={e=>setResource(e.target.value)}><option value="">Choose from your library</option>{libraryItems.filter(r=>!r.isArchived&&!detail.resources?.some(x=>x._id===r._id)).map(r=><option key={r._id} value={r._id}>{r.title}</option>)}</select><button className={button} disabled={busy||!resource} onClick={()=>void run(async()=>{await linkHobbyResource(item.id,resource);setResource("");await load(item.id);},"Resource linked.")}>Link</button></div></section>}
      </div>}
    </div>
  </div>;
}
