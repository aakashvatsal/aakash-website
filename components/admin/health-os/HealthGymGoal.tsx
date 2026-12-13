"use client";

import Link from "next/link";

import { useEffect, useState } from "react";
import { createHealthGoal, getHealthPlannerSetup, updateHealthGoal } from "@/lib/api/health-planner";
import type { HealthGoal } from "@/types/health-planner";

const gymCategories = ["gym", "fitness", "training", "strength", "muscle"];
export function HealthGymGoal({ onSaved }: { onSaved?: () => void } = {}) {
  const [goal,setGoal] = useState<HealthGoal | null>(null);
  const [objective,setObjective] = useState("");
  const [notes,setNotes] = useState("");
  const [months,setMonths] = useState("");
  const [ready,setReady] = useState(false);
  const [editing,setEditing] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  useEffect(()=>{
    let live=true;
    getHealthPlannerSetup().then(setup=>{
      if(!live)return;
      const existing=setup.goals.find(g=>g.status==="active"&&gymCategories.includes(g.category.toLowerCase()));
      if(existing){setGoal(existing);setObjective(existing.targetValue);setNotes(existing.notes||"");setMonths(existing.relativeMonths?String(existing.relativeMonths):"");}
      setEditing(!existing);setReady(true);
    }).catch(()=>{if(live)setMessage("Unable to load existing goals. Refresh before saving to avoid duplicate goals.");});
    return ()=>{live=false;};
  },[]);
  async function save(){
    if(!ready||busy||!objective.trim())return;
    setBusy(true);setMessage("");
    try{
      const horizon=months?{horizonMode:"relative" as const,relativeMonths:Number(months)}:goal?.horizonMode==="exact_date"?{horizonMode:"exact_date" as const,targetDate:goal.targetDate||undefined}:{horizonMode:"ongoing" as const};
      const payload={category:goal?.category||"gym",title:goal?.title||"Gym objective",targetValue:objective.trim(),notes:notes.trim(),...horizon};
      const saved=goal?await updateHealthGoal(goal._id,payload):await createHealthGoal(payload);
      setGoal(saved);setEditing(false);setMessage("Saved. HSAKAA will reassess future unlocked plan days at the next daily refresh (05:30 IST). Today’s existing plan stays unchanged.");
      onSaved?.();
    }catch(e){setMessage(e instanceof Error?e.message:"Unable to save gym goal.");}finally{setBusy(false);}
  }
  return <section className="rounded-[24px] border border-[#C6FF32]/20 bg-[#C6FF32]/[0.035] p-5 sm:p-6">
    <h3 className="text-lg font-black">What do you want to achieve in the gym?</h3>
    <p className="mt-2 text-sm leading-6 text-white/50">Tell HSAKAA once. Training uses your objective, available equipment, recorded constraints, recovery and progress. Update only when something changes.</p>
    {goal&&!editing?<div className="mt-3 flex flex-wrap items-center gap-4"><p className="font-bold">{goal.targetValue}</p><button type="button" onClick={()=>setEditing(true)} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold">Change goal</button></div>:null}
    {ready&&editing?<div className="mt-4 space-y-3"><label className="block text-sm">Primary outcome<input value={objective} maxLength={160} onChange={e=>setObjective(e.target.value)} placeholder="e.g. Build strength, improve endurance, maintain muscle" className="mt-1 block w-full rounded-xl border border-white/10 bg-black/20 p-3" /></label><label className="block text-sm">Timeframe (optional)<select value={months} onChange={e=>setMonths(e.target.value)} className="mt-1 block w-full rounded-xl border border-white/10 bg-[#111] p-3"><option value="">{goal?.horizonMode==="exact_date"?"Keep existing target date":"Ongoing / no deadline"}</option>{Array.from({length:60},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} month{n!==1?"s":""}</option>)}</select></label><label className="block text-sm">Anything that affects training? (optional)<textarea value={notes} maxLength={1600} onChange={e=>setNotes(e.target.value)} placeholder="Experience, available equipment, time, exercises to avoid, professional instructions" className="mt-1 block w-full rounded-xl border border-white/10 bg-black/20 p-3" rows={3}/></label><button type="button" disabled={busy||!objective.trim()} onClick={save} className="rounded-xl bg-[#C6FF32] px-4 py-3 text-sm font-black text-black disabled:opacity-40">{busy?"Saving…":"Save gym objective"}</button>{goal?<button type="button" onClick={()=>setEditing(false)} className="ml-3 text-sm text-white/50">Cancel</button>:null}</div>:null}
    {message?<p role="status" className="mt-3 text-sm text-white/60">{message}</p>:null}
    <Link href="/admin/health/attention" className="mt-4 inline-block text-sm font-bold text-[#C6FF32]">Other information HSAKAA needs →</Link>
  </section>;
}
