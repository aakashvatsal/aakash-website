"use client";

import Link from "next/link";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Loader2, RefreshCw, Send } from "lucide-react";

import { DomainProducts, DomainPhotoEvidence } from "./HealthDomainEvidence";
import { HealthGymGoal } from "./HealthGymGoal";
import { FullHealthNutritionPlan } from "./FullHealthNutritionPlan";
import { createProduct, getAllEditableProducts, updateProduct } from "@/lib/api/health-extended";
import type { PersonalProduct } from "@/types/health-extended";

type TreatmentStatus = "unknown" | "tolerated" | "untested" | "paused";
const exactCarePresets = [
  {key:"eye",brand:"The Ordinary",name:"Caffeine Solution 5% + EGCG",match:/\bcaffeine\b/i,subcategory:"Eye serum",slot:"Morning and evening, after cleansing",detail:"Check the bottle says Caffeine Solution 5% + EGCG."},
  {key:"salicylic",brand:"Minimalist",name:"Salicylic Acid 2%",match:/\bsalicylic acid\b/i,subcategory:"Face serum",slot:"Sunday evening",detail:"Check the bottle is the 2% leave-on serum, not a cleanser or peel."},
  {key:"azeclair",brand:"Minimalist",name:"Azeclair 17% + Propolis",match:/\b(?:azelaic acid|azeclair)\b/i,subcategory:"Face serum",slot:"Friday evening",detail:"Choose only if the bottle says Azeclair 17% + Propolis. For plain azelaic acid, enter its actual brand, strength and label directions in Products instead."},
] as const;
type CarePreset = typeof exactCarePresets[number];

const normalizeProductLabel = (v?: string) => (v??"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
const productLabel = (p: PersonalProduct) => [p.brand && !(` ${normalizeProductLabel(p.name)} `).includes(` ${normalizeProductLabel(p.brand)} `) ? p.brand : "", p.name, p.variant && !(` ${normalizeProductLabel(p.name)} `).includes(` ${normalizeProductLabel(p.variant)} `) ? p.variant : ""].filter(Boolean).join(" ");
// Setup is for missing labels, not for repeatedly confirming an existing bottle.
// Eligibility and tolerance are handled separately by the saved treatment history.
const pendingExactCarePresets = (inventory: PersonalProduct[]) => exactCarePresets.filter(preset => {
  const expected = normalizeProductLabel(`${preset.brand} ${preset.name}`);
  return !inventory.some(product => !product.isArchived && product.category === "skincare" && normalizeProductLabel(productLabel(product)) === expected);
});
const productAliases = (p: PersonalProduct) => [productLabel(p),p.name,[p.brand,p.name,p.variant].filter(Boolean).join(" "),[p.name,p.variant].filter(Boolean).join(" ")].map(normalizeProductLabel);
const treatmentArea = (p: PersonalProduct) => /\b(?:under ?arm|roll[ -]?on|deodorant|antiperspirant)\b/i.test([p.name,p.variant,p.subCategory].join(" ")) ? "underarms" : /\bcaffeine\b/i.test([p.name,p.variant].join(" ")) ? "eye contour" : "face";
const activeFaceProduct = (p: PersonalProduct) => !p.isArchived && ["available","in_use","low"].includes(p.status) && ((["skincare","personal_care"].includes(p.category) && treatmentArea(p)==="underarms") || (p.category === "skincare" && /\b(?:retinol|vitamin c|niacinamide|salicylic acid|azelaic acid|azeclair|caffeine)\b/i.test([p.name,p.variant].join(" ")) && !/\b(?:body|underarm|face ?wash|cleanser|spf|sunscreen|lotion)\b/i.test([p.name,p.variant].join(" "))));

import {
  createHealthOwnerUpdate,
  getHealthOwnerUpdates,
  getHealthPlanWindow,
  getHealthQueueStatus,
  getHealthPlannerSetup,
  repairSavedHealthCare,
  regenerateHealthPlanDay,
} from "@/lib/api/health-planner";
import type {
  HealthOwnerUpdate,
  HealthOwnerUpdateDomain,
  HealthPlanDay,
  HealthPlannerSetup,
} from "@/types/health-planner";

type Props = {
  domain: HealthOwnerUpdateDomain;
  title: string;
  description: string;
};

function todayInIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function dayLabel(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00+05:30`);
  return {
    weekday: new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
    }).format(date),
    date: new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
    }).format(date),
  };
}

function skinReferenceTarget(day:HealthPlanDay){return (day.skincare.other??[]).find(x=>x.startsWith("[NOTE] Reference PM target:"))?.replace(/^\[NOTE\] Reference PM target:\s*/,"").split(" — ")[0];}
function skinDayTitle(day:HealthPlanDay){
  const pm=day.skincare.evening.filter(x=>/^\[OWNED\]/i.test(x)&&/\b(?:retinol|niacinamide|salicylic acid|azelaic acid|azeclair|vitamin c)\b/i.test(x.split(/\s+[-–—]\s+/)[0])).map(x=>x.replace(/^\[OWNED\]\s*/i,"").split(/\s+[-–—]\s+/)[0]);
  if(pm.length)return `PM · ${pm.join(" + ")}`;
  const target=skinReferenceTarget(day);
  if(day.skincare.evening.some(x=>x.startsWith("[DO] Small-area tolerance test:"))&&target!=="Moisture and reset")return target ? `PM target · ${target} (not active)` : "PM · Small-area test (not facial treatment)";
  if(target && target!=="Moisture and reset"){
    const notes=(day.skincare.other??[]).join(" ");
    if(/exact formulation|exact label|directions missing/i.test(notes))return `PM · Recovery — ${target} label needed`;
    return `PM · Recovery — ${target} not scheduled`;
  }
  return "PM · Moisture and reset";
}

function PlanDetail({ day, domain }: { day: HealthPlanDay; domain: HealthOwnerUpdateDomain }) {
  if (domain === "gym") {
    return <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Session" value={day.training.title} /><Metric label="Duration" value={`${day.training.durationMinutes} min`} /><Metric label="Intensity" value={day.training.intensity} /><Metric label="Recovery mode" value={day.recoveryMode} /></div>
      {day.training.warmup.length ? <BulletPlan title="Warm-up" items={day.training.warmup} empty="—" /> : null}
      <div className="grid gap-3 md:grid-cols-2"><Metric label="Morning conditioning" value={`${day.morningConditioning.type} · ${day.morningConditioning.durationMinutes} min`} /><Metric label="Separate easy walk" value={`${day.normalWalk.type} · ${day.normalWalk.durationMinutes} min`} /></div>
      {([false,true] as const).map(core=>{const exercises=day.training.exercises.filter(e=>/\b(?:dead bug|bird dog|plank|crunch|pallof|ab wheel|hollow hold|leg raise|knee raise|wood.?chop|side bridge|abdominal|core brace)\b/i.test(e.name)===core);return exercises.length?<section key={String(core)} className="space-y-2"><h3 className="text-sm font-black">{core?"Direct core / abs":"Main resistance exercises"}</h3><div className="grid gap-3 lg:grid-cols-2">{exercises.map((exercise,index)=><div key={`${exercise.name}-${index}`} className="rounded-[18px] border border-white/10 bg-black/20 p-4"><div className="flex items-start justify-between gap-3"><p className="font-black">{exercise.name}</p><span className="rounded-lg bg-[#C6FF32]/10 px-2 py-1 text-xs font-black text-[#C6FF32]">{exercise.sets} × {exercise.reps}</span></div><p className="mt-2 text-xs text-white/40">RIR {exercise.rir} · RPE {exercise.rpe} · Rest {exercise.restSeconds}s · Tempo {exercise.tempo}</p>{exercise.notes ? <p className="mt-2 text-sm leading-6 text-white/45">{exercise.notes}</p> : null}</div>)}</div></section>:null;})}
      {!day.training.exercises.length?<p className="text-sm text-white/50">Recovery/rest session; no resistance exercises scheduled.</p>:null}
      <div className="grid gap-3 lg:grid-cols-3"><Metric label="Cardio" value={`${day.training.cardio.type} · ${day.training.cardio.durationMinutes} min`} /><BulletPlan title="Progression" items={[day.training.progressionRule].filter(Boolean)} empty="—" /><BulletPlan title="Deload" items={[day.training.deloadNote].filter(Boolean)} empty="—" /></div>
    </div>;
  }
  if (domain === "diet") return <FullHealthNutritionPlan nutrition={day.nutrition} />;
  if (domain === "supplements") return <BulletPlan title="Configured schedule" items={day.supplementSchedule} empty="No supplement task is scheduled for this day. Existing configured doses remain authoritative." />;
  if (domain === "meditation") return <div className="grid gap-3 md:grid-cols-4"><Metric label="Type" value={day.meditation.type || "Recovery"} /><Metric label="Duration" value={`${day.meditation.durationMinutes} min`} /><Metric label="When" value={day.meditation.when || "Flexible"} /><Metric label="Purpose" value={day.meditation.intention || "Reset"} /></div>;
  if (domain === "skincare") return <div className="space-y-3"><div className="grid gap-3 lg:grid-cols-3"><BulletPlan title="Morning" items={day.skincare.morning} empty="No morning step" /><BulletPlan title="Evening" items={day.skincare.evening} empty="No evening step" /><BulletPlan title="Focus" items={[day.skincare.improvementFocus, ...(day.skincare.other ?? [])].filter(Boolean)} empty="Maintain routine" /></div><div className="grid gap-3 lg:grid-cols-3"><BulletPlan title="Body care · morning" items={day.bodyCare.morning} empty="No body-care step" /><BulletPlan title="Body care · evening" items={day.bodyCare.evening} empty="No body-care step" /><BulletPlan title="Body-care focus" items={[day.bodyCare.improvementFocus, ...(day.bodyCare.other ?? [])].filter(Boolean)} empty="Maintain routine" /></div></div>;
  if (domain === "haircare") return <div className="grid gap-3 lg:grid-cols-3"><BulletPlan title="Routine" items={day.haircare.routine} empty="No treatment scheduled" /><Metric label="Wash day" value={day.haircare.washDay ? "Yes" : "No"} /><BulletPlan title="Focus" items={[day.haircare.improvementFocus].filter(Boolean)} empty="Maintain routine" /></div>;
  if (domain === "intimate_care") return <div className="grid gap-3 lg:grid-cols-2"><BulletPlan title="Private routine" items={day.intimateCare.routine} empty="No special step scheduled" /><BulletPlan title="Focus" items={[day.intimateCare.improvementFocus].filter(Boolean)} empty="Maintain routine" /></div>;
  if (domain === "sleep_recovery") return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Sleep target" value={`${day.sleep.targetHours} h`} /><Metric label="Bedtime" value={day.sleep.bedtimeWindow || "Flexible"} /><Metric label="Wake" value={day.sleep.wakeWindow || "Flexible"} /><Metric label="Steps" value={day.stepsTarget ? day.stepsTarget.toLocaleString("en-IN") : "—"} /></div>;
  return <BulletPlan title="Plan" items={[day.focus, day.rationale]} empty="No plan available." />;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-[18px] border border-white/10 bg-black/20 p-4"><p className="text-[11px] font-black uppercase tracking-[0.14em] text-white/30">{label}</p><p className="mt-2 text-base font-black text-white/80">{value}</p></div>;
}

function BulletPlan({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  const pending = items.filter(item => /^\[(BUY|REVIEW)\]/i.test(item));
  const coverageNotes = items.filter(item => /^\[NOTE\] (?:Product|Underarm) coverage:/i.test(item));
  const notes = items.filter(item => /^\[NOTE\]/i.test(item) && !coverageNotes.includes(item));
  const routine = items.filter(item => !/^\[(BUY|REVIEW|NOTE)\]/i.test(item));
  return <div className="rounded-[18px] border border-white/10 bg-black/20 p-4">
    <p className="text-xs font-black uppercase tracking-[0.14em] text-white/35">{title}</p>
    {routine.length ? <ol className="mt-3 space-y-2 text-sm leading-6 text-white/75">{routine.map((item, index) => <li key={`${item}-${index}`} className="flex gap-2"><span className="shrink-0 font-bold text-[#C6FF32]">{index + 1}.</span><span className="min-w-0">{(() => { const clean=item.replace(/^\[(OWNED|DO)\]\s*/i, "").replace(/^\s*(?:\*\*)?\d+\.(?:\*\*)?\s*/, ""); const match= /^\[OWNED\]/i.test(item) ? clean.match(/^(.+?)\s+[-–—]\s+(.+)$/) : null; return match ? <><span className="block font-bold text-white/90">{match[1]}</span><span className="block text-white/65">{match[2]}</span></> : clean; })()}</span></li>)}</ol> : <p className="mt-3 text-sm text-white/35">{pending.length ? "No confirmed action in this slot." : empty}</p>}
    {notes.length ? <div className="mt-3 space-y-2 border-t border-white/10 pt-3 text-sm text-white/70">{notes.map((item,index)=><p key={`${item}-${index}`}>{item.replace(/^\[NOTE\]\s*/i, "")}</p>)}</div> : null}
    {coverageNotes.length ? <details className="mt-3 border-t border-white/10 pt-3 text-xs text-white/60"><summary className="cursor-pointer font-bold text-white/80">Product coverage &amp; reasons</summary>{coverageNotes.map((item,i)=><p key={i} className="mt-2 leading-5">{item.replace(/^\[NOTE\] /, "")}</p>)}</details> : null}
    {pending.length ? <div className="mt-3 border-t border-amber-300/20 pt-3"><p className="text-xs font-bold text-amber-200">Safety notes & decisions requiring review</p><ul className="mt-2 space-y-2 text-sm text-amber-100/70">{pending.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div> : null}
  </div>;
}

export function HealthAutonomousDomainWorkspace({ domain, title, description }: Props) {
  const [todayDateKey, setTodayDateKey] = useState(todayInIndia);
  const [days, setDays] = useState<HealthPlanDay[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState(todayDateKey);
  const [coverage, setCoverage] = useState<{ plannedDays: number; expectedDays: number; isCovered: boolean } | null>(null);
  const [updates, setUpdates] = useState<HealthOwnerUpdate[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [repairJobId,setRepairJobId]=useState<string|null>(null);
  const [readinessDiagnostics,setReadinessDiagnostics]=useState<NonNullable<NonNullable<import("@/types/health-planner").HealthPlanWindow["repair"]>["skinReadiness"]>>([]);
  const [careInventory,setCareInventory]=useState<PersonalProduct[]|null>(null);
  const missingCarePresets=careInventory===null?[]:pendingExactCarePresets(careInventory);
  const [treatmentProducts,setTreatmentProducts]=useState<PersonalProduct[]|null>(null);
  const [treatmentOpen,setTreatmentOpen]=useState(false);
  const [treatmentStatus,setTreatmentStatus]=useState<Record<string,TreatmentStatus>>({});
  const [faceState,setFaceState]=useState<""|"calm"|"irritated">("");
  const [stableWeeks,setStableWeeks]=useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const planRead = getHealthPlanWindow(7).then(window => {
      setDays(window.days); setCoverage(window.coverage); setTodayDateKey(window.coverage.today);
      setSelectedDateKey(current => window.days.some(item => item.dateKey === current) ? current : window.days.some(item => item.dateKey === window.coverage.today) ? window.coverage.today : window.days[0]?.dateKey ?? window.coverage.today);
    }).finally(() => setLoading(false));
    const updatesRead = getHealthOwnerUpdates(domain, 5).then(setUpdates);
    // Navigation is read-only; the existing hourly/daily planner fills gaps.
    const inventoryRead = domain === "skincare"
      ? getAllEditableProducts().then(setCareInventory)
      : Promise.resolve();
    const outcomes = await Promise.allSettled([planRead, updatesRead, inventoryRead]);
    const failure = outcomes.find(result => result.status === "rejected");
    if (failure?.status === "rejected") throw failure.reason;
  }, [domain]);

  useEffect(() => {
    load().catch((value) => setError(value instanceof Error ? value.message : `Unable to load ${title}.`));
  }, [load, title]);

  // Read saved coverage periodically, including when the page remains open overnight.
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      if (document.visibilityState === 'hidden' || busy) return;
      try { const window = await getHealthPlanWindow(7); if (!cancelled) {
        setDays(window.days); setCoverage(window.coverage); setTodayDateKey(window.coverage.today);
        setSelectedDateKey(current => window.days.some(item => item.dateKey===current) ? current : window.coverage.today);
      }} catch { /* keep last saved plan; manual Refresh still shows request failures */ }
    };
    const timer = window.setInterval(poll, 30_000);
    return () => { cancelled=true; window.clearInterval(timer); };
  }, [busy]);

  const repairStorageKey=`hsakaa-care-repair:${domain}`;
  useEffect(()=>{try{setRepairJobId(window.localStorage.getItem(repairStorageKey));}catch{/* storage unavailable */}},[repairStorageKey]);
  function trackCareRepair(id:string){setRepairJobId(id);try{window.localStorage.setItem(repairStorageKey,id);}catch{/* storage unavailable */}}
  useEffect(()=>{
    if(!repairJobId)return;
    let cancelled=false,inFlight=false;
    async function pollRepair(){
      if(cancelled||inFlight||document.visibilityState==='hidden')return;
      inFlight=true;
      try{
        const status=await getHealthQueueStatus([repairJobId!]);
        if(cancelled)return;
        const job=status.jobs.find(j=>j.jobId===repairJobId);
        if(!job){setNotice('Care repair status unavailable. Refresh saved coverage before retrying.');return;}
        if(job.state==='completed'||job.state==='failed'){
          if(job.state==='completed')await load();
          if(cancelled)return;
          if(job.state==='failed')setError(`Product history is saved; local rotation failed: ${job.error||'Check backend logs.'}`);
          else setNotice('Saved treatment rotation processed. Check the updated routines; other health modules were preserved.');
          setRepairJobId(null);try{window.localStorage.removeItem(repairStorageKey);}catch{/* storage unavailable */}
        }else setNotice(job.state==='queued'?'Product history saved. Local rotation is queued; the active planner will finish first. No AI request is needed.':'Applying saved care routines locally…');
      }catch(e){if(!cancelled)setNotice('Care repair is saved on the server, but its status could not be read. Refresh coverage before retrying.');}
      finally{inFlight=false;}
    }
    void pollRepair();const timer=window.setInterval(pollRepair,10000);
    return()=>{cancelled=true;window.clearInterval(timer);};
  },[repairJobId,repairStorageKey,load]);
  function showSavedCareResult(result: Pick<HealthOwnerUpdate,"generation"|"repair">, prefix:string){
    if(result.repair?.skinReadiness)setReadinessDiagnostics(result.repair.skinReadiness);
    if(result.generation?.error){setError(`${prefix} ${result.generation.error}`);return;}
    if(result.generation?.queued){const id=result.generation.jobIds?.[0];if(id)trackCareRepair(id);setNotice(`${prefix} Local rotation queued; waiting for the active planner. No need to confirm again.`);return;}
    if(result.repair?.conflictDates?.length)setError(`Some dates changed during repair: ${result.repair.conflictDates.join(", ")}. Apply the saved rotation again after generation finishes.`);
    setNotice(`${prefix} ${result.repair?.changedDates.length??0} unlocked routines updated without AI generation.`);
  }

  const day = days.find((item) => item.dateKey === selectedDateKey) ?? days[0] ?? null;

  async function configureExactCare(preset:CarePreset, usage:"preserve"|"tolerated"|"untested") {
    if(!window.confirm(`Confirm that you own the exact ${preset.brand} ${preset.name} product, it is in date, and ${preset.key==="azeclair"?"the label says Azeclair (not plain azelaic acid).":"the label matches the named formulation."} Existing product history is preserved only for the same bottle.`))return;
    if(usage==="tolerated"&&!window.confirm("Confirm actual prior use without irritation on the intended area. Do not confirm for an untested product."))return;
    setBusy("exact-care");setError("");setNotice("");
    try {
      const [inventory,history]=await Promise.all([getAllEditableProducts(),getHealthOwnerUpdates("skincare",100)]);
      const candidates=inventory.filter(p=>!p.isArchived&&p.category==="skincare"&&preset.match.test([p.name,p.variant].join(" "))&&!/\b(?:cleanser|wash|peel|body|underarm|lotion)\b/i.test([p.name,p.variant].join(" ")));
      if(candidates.length>1)throw new Error("Multiple matching products exist. Edit the actual bottle in Products rather than replacing an ambiguous inventory entry.");
      const old=candidates[0];
      if(old&&!window.confirm(`Update the existing entry ${productLabel(old)} to the confirmed exact label? Continue only for the same product, not a replacement or different concentration.`))return;
      if(old&&(!["available","in_use","low"].includes(old.status)||old.sideEffectsObserved?.length||(old.expiresAt&&+new Date(old.expiresAt)<=Date.now())))throw new Error("This product is unavailable, expired or has a recorded side effect. Review it in Products before scheduling it.");
      const prior=history.find(u=>/^Skin routine status:/i.test(u.update))?.update??"";
      const condition=prior.match(/^Skin routine status:\s*face (calm|irritated)\s*;/i)?.[1];
      if(!condition)throw new Error("Record your current facial condition once in the treatment history form below before applying a routine.");
      const fields=Object.fromEntries(prior.split(";").slice(1).map(part=>{const i=part.indexOf(":");return i<0?["",""]:[part.slice(0,i).trim().toLowerCase(),part.slice(i+1).trim()];}));
      const lists=Object.fromEntries(["tolerated","untested","paused"].map(k=>[k,String(fields[k]??"").split(",").map(x=>x.trim()).filter(Boolean)])) as Record<"tolerated"|"untested"|"paused",string[]>;
      const aliases=old?productAliases(old):[];
      const matchesOld=(v:string)=>aliases.includes(normalizeProductLabel(v));
      const former=(["paused","untested","tolerated"] as const).find(k=>lists[k].some(matchesOld));
      if(former==="paused")throw new Error("This product is recorded as paused. Keep that restriction and review the reaction before changing its treatment status.");
      const next=usage==="preserve"?former:usage;
      const payload={name:preset.name,brand:preset.brand,variant:"",category:"skincare" as const,subCategory:preset.subcategory};
      const saved=old?await updateProduct(old._id,payload):await createProduct({...payload,status:"available",productType:"consumable"});
      // Migrate only the same confirmed bottle's history; do not discard any other treatment.
      for(const k of ["tolerated","untested","paused"] as const)lists[k]=lists[k].filter(v=>!matchesOld(v));
      if(next)lists[next].push(productLabel(saved));
      const report=`Skin routine status: face ${condition}; tolerated: ${lists.tolerated.join(", ")}; untested: ${lists.untested.join(", ")}; paused: ${lists.paused.join(", ")}; stable: ${fields.stable??""}`;
      const result=await createHealthOwnerUpdate("skincare",report,false);
      // Hide the confirmed label immediately, even when the local repair is queued.
      setCareInventory(inventory.filter(product=>product._id!==saved._id).concat(saved));
      setTreatmentOpen(false);
      showSavedCareResult(result,`${productLabel(saved)} and treatment history saved.`);
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Unable to configure exact product.");}
    finally{setBusy("");}
  }

  async function openTreatmentReadiness() {
    if(treatmentOpen){setTreatmentOpen(false);return;}
    setTreatmentOpen(true);setTreatmentProducts(null);setError("");
    try {
      const [inventory,history]=await Promise.all([getAllEditableProducts(),getHealthOwnerUpdates("skincare",100)]);
      const products=inventory.filter(activeFaceProduct);
      const prior=history.find(u=>/^Skin routine status:/i.test(u.update))?.update ?? "";
      const state=prior.match(/^Skin routine status:\s*face (calm|irritated)\s*;/i)?.[1];
      setFaceState(state==="calm"||state==="irritated"?state:"");setStableWeeks(/; stable: 4\+ weeks/i.test(prior));
      const fields=Object.fromEntries(prior.split(";").slice(1).map(part=>{const i=part.indexOf(":");return i<0?["",""]:[part.slice(0,i).trim(),part.slice(i+1).trim()];}));
      const known=(status:string,p:PersonalProduct)=>String(fields[status]??"").split(",").map(normalizeProductLabel).some(name=>productAliases(p).includes(name));
      setTreatmentStatus(Object.fromEntries(products.map(p=>[p._id, p.sideEffectsObserved?.length||known("paused",p)?"paused":known("tolerated",p)?"tolerated":known("untested",p)?"untested":"unknown"])) as Record<string,TreatmentStatus>);
      setTreatmentProducts(products);
    } catch(e){setError(e instanceof Error?e.message:"Unable to load saved products.");setTreatmentOpen(false);}
  }
  async function saveTreatmentReadiness(){
    if(!faceState||!treatmentProducts?.length)return;
    setBusy("update");setError("");setNotice("");
    const names=(status:TreatmentStatus)=>treatmentProducts.filter(p=>treatmentStatus[p._id]===status).map(productLabel).join(", ");
    const report=`Skin routine status: face ${faceState}; tolerated: ${names("tolerated")}; untested: ${names("untested")}; paused: ${names("paused")}; stable: ${stableWeeks?"4+ weeks":""}`;
    try {
      const result=await createHealthOwnerUpdate("skincare",report,false);
      setTreatmentOpen(false);
      await load();
      showSavedCareResult(result,"Treatment history saved.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to save treatment history.");}
    finally{setBusy("");}
  }
  async function sendUpdate() {
    if (!text.trim()) return;
    setBusy("update");
    setError("");
    try {
      setNotice("");
      const readiness = domain === "skincare" && /^Skin routine status:/i.test(text.trim());
      if (readiness && (!/^Skin routine status:\s*face (calm|irritated)\s*;/i.test(text.trim()) || /\[.*?\]/.test(text))) {setError("Fill in the face status and actual product names; remove the unused placeholders.");return;}
      const saved = await createHealthOwnerUpdate(domain, text.trim(), !readiness);
      setText("");
      if (readiness) {
        await load();
        showSavedCareResult(saved,"Treatment history saved.");
        return;
      }
      await load();
      const g = saved.generation;
      if (g?.queued) setNotice(`Feedback saved. ${g.queued} day(s) queued for this module; saved results refresh automatically.${g.error ? ` ${g.error}` : ""}`);
      else if (!g || g.skipped || g.error || !g.generated) setNotice(`Feedback saved, but plan refresh was not completed: ${g?.error || g?.skipped || "no days changed (locked, completed or unavailable)."}`);
      else setNotice(`Feedback saved. ${g.generated} day(s) refreshed${g.dateKeys?.includes(selectedDateKey) ? "; selected day updated" : "; selected day unchanged"}.`);
    } catch (value) {
      setError(value instanceof Error ? value.message : "Unable to apply update.");
    } finally {
      setBusy("");
    }
  }

  async function repairCare() {
    setBusy("repair"); setError(""); setNotice("");
    try {
      const result = await repairSavedHealthCare(domain);
      setDays(result.days);setCoverage(result.coverage);
      showSavedCareResult(result,"Saved care rotation requested.");
    } catch (e) {setError(e instanceof Error ? e.message : "Unable to repair care routines.");}
    finally {setBusy("");}
  }
  async function regenerateSelected() {
    if (!day) return;
    setBusy("regenerate"); setError(""); setNotice("");
    try {const result=await regenerateHealthPlanDay(day.dateKey, domain);setDays(result.days);setCoverage(result.coverage);setNotice(`Regenerated ${title.toLowerCase()} for ${day.dateKey}. Other modules were preserved.`);}
    catch(e){setError(e instanceof Error?e.message:"Unable to regenerate day.");}
    finally {setBusy("");}
  }

  async function regenerateModuleWindow() {
    const dates = days.filter(item => item.status === "planned" && !item.lockedByOwner).map(item => item.dateKey);
    if (!dates.length) return;
    setBusy("regenerate-window"); setError(""); setNotice("");
    let saved = 0;
    try {
      for (const dateKey of dates) {
        const result = await regenerateHealthPlanDay(dateKey, domain);
        setDays(result.days); setCoverage(result.coverage); saved++;
        setNotice(`Updated ${title.toLowerCase()} for ${saved}/${dates.length} dates. Other modules were preserved.`);
      }
    } catch(e) { setError(`${saved}/${dates.length} dates updated. ${e instanceof Error ? e.message : "Module regeneration failed."}`); }
    finally { setBusy(""); }
  }

  return <div className="space-y-5">
    <section className="rounded-[24px] border border-[#C6FF32]/20 bg-[#C6FF32]/[0.035] p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.16em] text-[#C6FF32]">Autonomous Health · Rolling 7 days</p><h2 className="mt-2 text-2xl font-black">{title} plan</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">{description} This page carries the full seven-day plan; completion for all Health modules is centralized in Health → Today.</p></div><button onClick={() => { setBusy("reload"); load().catch((value) => setError(value instanceof Error ? value.message : "Unable to refresh.")).finally(() => setBusy("")); }} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/[0.06] px-3 text-xs font-black text-white/60"><RefreshCw className={`h-4 w-4 ${busy === "reload" ? "animate-spin" : ""}`} />Refresh</button></div></section>
    {domain === "gym" ? <HealthGymGoal /> : null}
    <DomainPhotoEvidence key={`photo:${domain}`} domain={domain} />
    <DomainProducts key={`products:${domain}`} domain={domain} />
    {["skincare", "haircare", "intimate_care"].includes(domain) ? <section className="rounded-[20px] border border-white/10 p-4 text-sm text-white/60">Follow the numbered product, amount and application instructions. Treatment decisions and genuine safety reviews are separate. Report irritation or a product change in Products or Tell HSAKAA what changed.</section> : null}
    {domain === "supplements" ? <ReportSupplementReview /> : null}
    {domain === "diet" ? <section className="rounded-[20px] border border-white/10 p-4 text-sm text-white/60">Nutrition uses your saved goals, dietary constraints and available report evidence. <Link href="/admin/health/plan" className="font-bold text-[#C6FF32]">Upload existing medical reports (Photos / reports tab)</Link> or <Link href="/admin/health/attention" className="font-bold text-[#C6FF32]">check what is missing</Link>. No new lab tests are required by this prompt.</section> : null}
    {notice ? <div role="status" className="rounded-xl border border-white/10 p-4 text-sm text-white/75">{notice}</div> : null}
    {error ? <div className="rounded-[18px] border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">{error}</div> : null}

    {domain === "skincare" && missingCarePresets.length > 0 ? <section className="rounded-xl border border-white/10 p-4 text-sm text-white/65"><p className="font-bold text-white/85">Add missing eye and acid treatments</p><p className="mt-1">Confirm the actual bottle once. Existing tolerance for the same product is retained, and saved skincare is updated locally without an AI request.</p>{missingCarePresets.map(p=><div key={p.key} className="mt-3 border-t border-white/10 pt-3"><p className="font-bold text-white/90">{p.brand} {p.name}</p><p className="text-xs text-[#C6FF32]">{p.slot}</p><p className="mt-1 text-xs">{p.detail}</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" disabled={!!busy} onClick={()=>configureExactCare(p,"preserve")} className="rounded-lg border border-white/15 px-3 py-2 font-bold disabled:opacity-40">Confirm label &amp; keep history</button><button type="button" disabled={!!busy} onClick={()=>configureExactCare(p,"tolerated")} className="rounded-lg border border-white/15 px-3 py-2 font-bold disabled:opacity-40">Confirm label &amp; prior tolerated use</button><button type="button" disabled={!!busy} onClick={()=>configureExactCare(p,"untested")} className="rounded-lg border border-white/15 px-3 py-2 font-bold disabled:opacity-40">New product / introduce</button></div></div>)}</section>:null}
    {domain === "skincare" ? <div className="mt-3 rounded-xl border border-white/10 p-3 text-sm text-white/65"><p className="font-bold text-white/85">Face, eye and underarm treatment history</p><p className="mt-1">Confirm actual past use once. Products are scheduled by role, not forced into every routine. Mark a product tolerated only if you have actually used it without irritation on its intended area (face, eye contour or underarms). No daily re-entry is needed.</p><button type="button" disabled={!!busy} onClick={openTreatmentReadiness} className="mt-2 rounded-lg border border-white/15 px-3 py-2 font-bold text-[#C6FF32]">{treatmentOpen?"Close":"Confirm face, eye & underarm products"}</button>{treatmentOpen?<div className="mt-3 space-y-3">{treatmentProducts===null?<p>Loading owned treatments…</p>:!treatmentProducts.length?<p>No recognizable owned face, eye or underarm treatments found. Review the product inventory.</p>:<><label className="flex flex-wrap items-center gap-2">Current facial skin (not neck)<select value={faceState} onChange={e=>setFaceState(e.target.value as typeof faceState)} className="rounded-lg bg-black/40 p-2"><option value="">Select actual condition</option><option value="calm">Calm, no current irritation</option><option value="irritated">Currently irritated</option></select></label><button type="button" disabled={!!busy || faceState!=="calm"} onClick={()=>{if(window.confirm("Confirm only if you have personally used EVERY currently unknown listed product without irritation on its intended area. Products marked untested or paused will not change.")){setTreatmentStatus(old=>({...old,...Object.fromEntries(treatmentProducts.filter(p=>!p.sideEffectsObserved?.length&&(!old[p._id]||old[p._id]==="unknown")).map(p=>[p._id,"tolerated" as const]))}));}}} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-[#C6FF32] disabled:opacity-40">Confirm all unknown products previously tolerated (only if true)</button>{treatmentProducts.map(p=><label key={p._id} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2"><span>{productLabel(p)} <small className="block text-white/40">{treatmentArea(p)}</small></span><select disabled={!!p.sideEffectsObserved?.length} value={treatmentStatus[p._id]??"unknown"} onChange={e=>setTreatmentStatus(old=>({...old,[p._id]:e.target.value as TreatmentStatus}))} className="rounded-lg bg-black/40 p-2"><option value="unknown">Not sure</option><option value="tolerated">Used without irritation</option><option value="untested">Not used yet / needs test</option><option value="paused">Reaction or paused</option></select></label>)}<label className="flex gap-2"><input type="checkbox" checked={stableWeeks} onChange={e=>setStableWeeks(e.target.checked)}/> My facial routine has been stable for at least four weeks.</label><button type="button" disabled={!!busy||!faceState} onClick={saveTreatmentReadiness} className="rounded-lg bg-[#C6FF32] px-3 py-2 font-bold text-black disabled:opacity-40">Save history & apply rotation</button></>}</div>:null}</div> : null}
    <section className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><CalendarDays className="h-5 w-5 text-[#C6FF32]" /><div><h3 className="text-lg font-black">7-day rolling window</h3><p className="mt-1 text-sm text-white/35">Today plus the next six days. A new seventh day is appended automatically each day.</p></div></div>
        {coverage ? <span className={`rounded-xl px-3 py-2 text-xs font-black ${coverage.isCovered ? "bg-[#C6FF32]/10 text-[#C6FF32]" : "bg-amber-300/10 text-amber-200"}`}>{coverage.plannedDays}/{coverage.expectedDays} planned</span> : null}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {days.map((item) => {
          const label = dayLabel(item.dateKey);
          const active = item.dateKey === day?.dateKey;
          const isToday = item.dateKey === todayDateKey;
          return <button key={item.dateKey} type="button" onClick={() => setSelectedDateKey(item.dateKey)} className={`min-h-[108px] rounded-[16px] border p-3 text-left transition ${active ? "border-[#C6FF32]/40 bg-[#C6FF32]/[0.08]" : "border-white/10 bg-black/20 hover:border-white/20"}`}><div className="flex items-center justify-between gap-2"><span className={`text-[11px] font-black uppercase tracking-[0.12em] ${active ? "text-[#C6FF32]" : "text-white/35"}`}>{label.weekday}</span>{isToday ? <span className="rounded-md bg-[#C6FF32] px-1.5 py-0.5 text-[9px] font-black uppercase text-black">Today</span> : null}</div><p className="mt-1 text-sm font-black text-white/80">{label.date}</p><p className="mt-2 line-clamp-2 text-[11px] leading-4 text-white/35">{domain==="skincare"?skinDayTitle(item):domain==="gym"?item.training.title:domain==="haircare"?item.haircare.improvementFocus:item.focus}</p>{domain==="skincare"&&item.skincare.evening.some(x=>x.startsWith("[DO] Small-area tolerance test:"))?<p className="mt-1 text-[10px] leading-4 text-amber-200">Actual: small-area test only</p>:null}</button>;
        })}
      </div>
      {coverage && !coverage.isCovered ? <p className="mt-3 text-sm text-white/50">Showing available days now. Missing days are filled by the automatic planner; <Link href="/admin/health/plan" className="font-bold text-[#C6FF32]">open AI Plan</Link> to generate them manually.</p> : null}
      {!days.length ? <p className="mt-4 rounded-[16px] border border-dashed border-white/10 p-5 text-sm text-white/35">{loading ? "Loading saved Health plan…" : "No saved Health plan yet. Check AI Plan readiness or use the scheduled planner."}</p> : null}
    </section>

    {domain==='skincare' && readinessDiagnostics.length>0 ? <section className="rounded-xl border border-white/10 p-4 text-sm"><p className="font-bold">Saved treatment status · backend verification</p><div className="mt-2 space-y-2">{readinessDiagnostics.map((item,i)=><div key={`${item.name}-${i}`} className="flex flex-wrap items-start justify-between gap-2 border-t border-white/10 pt-2"><span>{item.name}<small className="block text-white/50">{item.reportedTolerance?'Prior use confirmed':'No matching confirmation'}{item.blockReason?` · ${item.blockReason}`:''}</small></span><span className={item.state==='tolerated'?'text-[#C6FF32]':'text-amber-200'}>{item.state.replaceAll('_',' ')}</span></div>)}</div></section>:null}
    {<div className="flex flex-wrap items-center gap-3">{["skincare","haircare"].includes(domain) ? <button disabled={!!busy} onClick={repairCare} className="rounded-xl bg-[#C6FF32] px-4 py-2 text-sm font-black text-black disabled:opacity-40">{busy==="repair"?"Repairing…":"Apply saved treatment rotation"}</button> : null}<button disabled={!!busy || !day || day.lockedByOwner || day.status!=="planned"} onClick={regenerateSelected} className="rounded-xl border border-white/10 px-4 py-2 text-sm font-bold disabled:opacity-40">{busy==="regenerate"?"Regenerating…":`Regenerate ${title.toLowerCase()} for selected day`}</button><button disabled={!!busy || !days.some(item=>item.status==="planned"&&!item.lockedByOwner)} onClick={regenerateModuleWindow} className="rounded-xl border border-white/10 px-4 py-2 text-sm font-bold disabled:opacity-40">{busy==="regenerate-window"?"Rebuilding module…":`Rebuild 7-day ${title.toLowerCase()} plan`}</button>{day?<span className="text-xs text-white/50">Plan version {day.version} · Last plan update {new Date(day.updatedAt ?? day.generatedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</span>:null}</div>}
    {day ? <section className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6"><div className="mb-5"><p className="text-xs font-black uppercase tracking-[0.14em] text-white/30">AI plan · {day.dateKey}{day.dateKey === todayDateKey ? " · Today" : ""}</p><h3 className="mt-2 text-xl font-black">{domain==="skincare"?skinDayTitle(day):domain==="gym"?day.training.title:domain==="haircare"?day.haircare.improvementFocus:day.focus}</h3><p className="mt-2 text-sm leading-6 text-white/45">{domain==="skincare"?"Follow the actual numbered steps below. The weekly treatment target is separate from products still awaiting tolerance. A planned target is not an instruction to apply it.":day.rationale}</p></div><PlanDetail day={day} domain={domain} /></section> : null}

    <section className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6"><h3 className="text-lg font-black">Tell HSAKAA what changed</h3><p className="mt-1 text-sm leading-6 text-white/40">Examples: “I changed this product”, “this meal is hard to follow”, “my doctor changed the timing”, “this routine irritated me”. Your update is remembered and refreshes only this module across the rolling plan. Medication and medically significant dose changes remain owner/clinician-led.</p><textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} placeholder={`Update ${title.toLowerCase()}…`} className="mt-4 w-full rounded-[16px] border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-white/20 focus:border-[#C6FF32]/40" /><button disabled={busy === "update" || !text.trim()} onClick={sendUpdate} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-[#C6FF32] px-4 text-sm font-black text-[#030608] disabled:opacity-40">{busy === "update" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Apply update</button>{updates.length ? <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs font-black uppercase tracking-[0.14em] text-white/25">Recent updates</p><div className="mt-2 space-y-2">{updates.map((item) => <div key={item._id} className="rounded-[14px] bg-white/[0.025] px-4 py-3 text-sm leading-6 text-white/45">{item.update}</div>)}</div></div> : null}</section>
  </div>;
}


function ReportSupplementReview(){
  const [setup,setSetup]=useState<HealthPlannerSetup|null>(null);
  const [error,setError]=useState("");
  useEffect(()=>{let live=true;const load=()=>getHealthPlannerSetup().then(v=>{if(live){setSetup(v);setError("");}}).catch(()=>{if(live)setError("Unable to load medical evidence and recommendations.");});void load();const timer=setInterval(()=>{if(document.visibilityState==="visible")void load();},30000);return()=>{live=false;clearInterval(timer);};},[]);
  const latest=setup?.sourceReports?.filter(r=>!!r.analyzedAt).sort((a,b)=>+new Date(b.analyzedAt!)-+new Date(a.analyzedAt!))[0];
  const pending=setup?.sourceReports?.filter(r=>!r.analyzedAt).length??0;
  const stale=!!latest&&(!setup?.strategy?.generatedAt||+new Date(setup.strategy.generatedAt)<+new Date(latest.analyzedAt!));
  return <section className="rounded-[20px] border border-white/10 p-4 space-y-3"><h3 className="font-black">Medical evidence · supplement review</h3><p className="text-sm text-white/55">Report-grounded suggestions are advisory. Do not start, stop or change doses automatically.</p><Link href="/admin/health/plan" className="text-sm font-bold text-[#C6FF32]">Upload or re-analyze medical reports</Link>{error?<p role="alert" className="text-sm text-red-200">{error}</p>:null}{pending?<p className="text-sm text-amber-200">{pending} report(s) awaiting analysis; current recommendations may be incomplete.</p>:null}{latest?<p className="text-sm text-white/55">Latest analyzed report: {latest.label} · {new Date(latest.reportDate).toLocaleDateString("en-IN")}</p>:<p className="text-sm text-white/55">No analyzed medical report available. Upload existing results when available.</p>}{stale?<p className="text-sm text-amber-200">New report is awaiting strategy review. The recommendations below are from the previous strategy.</p>:null}{setup?.strategy?.generatedAt?<p className="text-xs text-white/45">Strategy reviewed {new Date(setup.strategy.generatedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</p>:null}{setup?.strategy?.supplementRecommendations?.map((item,i)=><div key={`${item.category}-${i}`} className="rounded-xl border border-white/10 p-3"><p className="text-xs font-bold uppercase text-[#C6FF32]">{item.action.replaceAll("_"," ")}</p><p className="font-bold">{item.suggestedProductName||item.currentSupplement||item.category}</p><p className="mt-1 text-sm text-white/65">{item.reason}</p>{item.selectionCriteria?.length?<p className="mt-1 text-sm text-white/55">{item.selectionCriteria.join(" · ")}</p>:null}<p className="mt-2 text-xs text-white/45">Owner approval required{item.requiresProfessionalReview?" · clinician review required":""}</p></div>)}</section>;
}
