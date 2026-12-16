"use client";

import Link from "next/link";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Loader2, RefreshCw, Send } from "lucide-react";

import { DomainProducts, DomainPhotoEvidence } from "./HealthDomainEvidence";
import { HealthGymGoal } from "./HealthGymGoal";
import { FullHealthNutritionPlan } from "./FullHealthNutritionPlan";

import {
  createHealthOwnerUpdate,
  getHealthOwnerUpdates,
  getHealthPlanWindow,
  repairSavedHealthCare,
  regenerateHealthPlanDay,
} from "@/lib/api/health-planner";
import type {
  HealthOwnerUpdate,
  HealthOwnerUpdateDomain,
  HealthPlanDay,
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

function PlanDetail({ day, domain }: { day: HealthPlanDay; domain: HealthOwnerUpdateDomain }) {
  if (domain === "gym") {
    return <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Session" value={day.training.title} /><Metric label="Duration" value={`${day.training.durationMinutes} min`} /><Metric label="Intensity" value={day.training.intensity} /><Metric label="Recovery mode" value={day.recoveryMode} /></div>
      {day.training.warmup.length ? <BulletPlan title="Warm-up" items={day.training.warmup} empty="—" /> : null}
      <div className="grid gap-3 lg:grid-cols-2">{day.training.exercises.map((exercise, index) => <div key={`${exercise.name}-${index}`} className="rounded-[18px] border border-white/10 bg-black/20 p-4"><div className="flex items-start justify-between gap-3"><p className="font-black">{exercise.name}</p><span className="rounded-lg bg-[#C6FF32]/10 px-2 py-1 text-xs font-black text-[#C6FF32]">{exercise.sets} × {exercise.reps}</span></div><p className="mt-2 text-xs text-white/40">RIR {exercise.rir} · RPE {exercise.rpe} · Rest {exercise.restSeconds}s · Tempo {exercise.tempo}</p>{exercise.notes ? <p className="mt-2 text-sm leading-6 text-white/45">{exercise.notes}</p> : null}</div>)}</div>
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
  const notes = items.filter(item => /^\[NOTE\]/i.test(item));
  const routine = items.filter(item => !/^\[(BUY|REVIEW|NOTE)\]/i.test(item));
  return <div className="rounded-[18px] border border-white/10 bg-black/20 p-4">
    <p className="text-xs font-black uppercase tracking-[0.14em] text-white/35">{title}</p>
    {routine.length ? <ol className="mt-3 space-y-2 text-sm leading-6 text-white/75">{routine.map((item, index) => <li key={`${item}-${index}`} className="flex gap-2"><span className="shrink-0 font-bold text-[#C6FF32]">{index + 1}.</span><span className="min-w-0">{(() => { const clean=item.replace(/^\[(OWNED|DO)\]\s*/i, "").replace(/^\s*(?:\*\*)?\d+\.(?:\*\*)?\s*/, ""); const match= /^\[OWNED\]/i.test(item) ? clean.match(/^(.+?)\s+[-–—]\s+(.+)$/) : null; return match ? <><span className="block font-bold text-white/90">{match[1]}</span><span className="block text-white/65">{match[2]}</span></> : clean; })()}</span></li>)}</ol> : <p className="mt-3 text-sm text-white/35">{pending.length ? "No confirmed action in this slot." : empty}</p>}
    {notes.length ? <div className="mt-3 space-y-2 border-t border-white/10 pt-3 text-sm text-white/70">{notes.map((item,index)=><p key={`${item}-${index}`}>{item.replace(/^\[NOTE\]\s*/i, "")}</p>)}</div> : null}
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

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const planRead = getHealthPlanWindow(7).then(window => {
      setDays(window.days); setCoverage(window.coverage); setTodayDateKey(window.coverage.today);
      setSelectedDateKey(current => window.days.some(item => item.dateKey === current) ? current : window.days.some(item => item.dateKey === window.coverage.today) ? window.coverage.today : window.days[0]?.dateKey ?? window.coverage.today);
    }).finally(() => setLoading(false));
    const updatesRead = getHealthOwnerUpdates(domain, 5).then(setUpdates);
    // Navigation is read-only; the existing hourly/daily planner fills gaps.
    const outcomes = await Promise.allSettled([planRead, updatesRead]);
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

  const day = days.find((item) => item.dateKey === selectedDateKey) ?? days[0] ?? null;

  async function sendUpdate() {
    if (!text.trim()) return;
    setBusy("update");
    setError("");
    try {
      setNotice("");
      const saved = await createHealthOwnerUpdate(domain, text.trim(), true);
      setText("");
      await load();
      const g = saved.generation;
      if (g?.queued) setNotice(`Feedback saved. ${g.queued} day(s) queued for regeneration; saved results refresh automatically.${g.error ? ` ${g.error}` : ""}`);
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
      const result = await repairSavedHealthCare();
      setDays(result.days); setCoverage(result.coverage);
      setNotice(result.repair?.repairedSteps ? `Updated ${result.repair.repairedSteps} care routine items across ${result.repair.changedDates.length} saved days. Other routines were preserved.` : "Saved care routines already use the current format. Regenerate a day to reassess treatment choices.");
    } catch (e) {setError(e instanceof Error ? e.message : "Unable to repair care routines.");}
    finally {setBusy("");}
  }
  async function regenerateSelected() {
    if (!day) return;
    setBusy("regenerate"); setError(""); setNotice("");
    try {const result=await regenerateHealthPlanDay(day.dateKey);setDays(result.days);setCoverage(result.coverage);setNotice(`Regenerated ${day.dateKey}.`);}
    catch(e){setError(e instanceof Error?e.message:"Unable to regenerate day.");}
    finally {setBusy("");}
  }

  return <div className="space-y-5">
    <section className="rounded-[24px] border border-[#C6FF32]/20 bg-[#C6FF32]/[0.035] p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.16em] text-[#C6FF32]">Autonomous Health · Rolling 7 days</p><h2 className="mt-2 text-2xl font-black">{title} plan</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">{description} This page carries the full seven-day plan; completion for all Health modules is centralized in Health → Today.</p></div><button onClick={() => { setBusy("reload"); load().catch((value) => setError(value instanceof Error ? value.message : "Unable to refresh.")).finally(() => setBusy("")); }} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/[0.06] px-3 text-xs font-black text-white/60"><RefreshCw className={`h-4 w-4 ${busy === "reload" ? "animate-spin" : ""}`} />Refresh</button></div></section>
    {domain === "gym" ? <HealthGymGoal /> : null}
    <DomainPhotoEvidence key={`photo:${domain}`} domain={domain} />
    <DomainProducts key={`products:${domain}`} domain={domain} />
    {["skincare", "haircare", "intimate_care"].includes(domain) ? <section className="rounded-[20px] border border-white/10 p-4 text-sm text-white/60">Follow the numbered product, amount and application instructions. Treatment decisions and genuine safety reviews are separate. Report irritation or a product change in Products or Tell HSAKAA what changed.</section> : null}
    {domain === "diet" ? <section className="rounded-[20px] border border-white/10 p-4 text-sm text-white/60">Nutrition uses your saved goals, dietary constraints and available report evidence. <Link href="/admin/health/plan" className="font-bold text-[#C6FF32]">Upload existing medical reports (Photos / reports tab)</Link> or <Link href="/admin/health/attention" className="font-bold text-[#C6FF32]">check what is missing</Link>. No new lab tests are required by this prompt.</section> : null}
    {notice ? <div role="status" className="rounded-xl border border-white/10 p-4 text-sm text-white/75">{notice}</div> : null}
    {error ? <div className="rounded-[18px] border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">{error}</div> : null}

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
          return <button key={item.dateKey} type="button" onClick={() => setSelectedDateKey(item.dateKey)} className={`min-h-[108px] rounded-[16px] border p-3 text-left transition ${active ? "border-[#C6FF32]/40 bg-[#C6FF32]/[0.08]" : "border-white/10 bg-black/20 hover:border-white/20"}`}><div className="flex items-center justify-between gap-2"><span className={`text-[11px] font-black uppercase tracking-[0.12em] ${active ? "text-[#C6FF32]" : "text-white/35"}`}>{label.weekday}</span>{isToday ? <span className="rounded-md bg-[#C6FF32] px-1.5 py-0.5 text-[9px] font-black uppercase text-black">Today</span> : null}</div><p className="mt-1 text-sm font-black text-white/80">{label.date}</p><p className="mt-2 line-clamp-2 text-[11px] leading-4 text-white/35">{item.focus}</p></button>;
        })}
      </div>
      {coverage && !coverage.isCovered ? <p className="mt-3 text-sm text-white/50">Showing available days now. Missing days are filled by the automatic planner; <Link href="/admin/health/plan" className="font-bold text-[#C6FF32]">open AI Plan</Link> to generate them manually.</p> : null}
      {!days.length ? <p className="mt-4 rounded-[16px] border border-dashed border-white/10 p-5 text-sm text-white/35">{loading ? "Loading saved Health plan…" : "No saved Health plan yet. Check AI Plan readiness or use the scheduled planner."}</p> : null}
    </section>

    {(["skincare","haircare"].includes(domain)) ? <div className="flex flex-wrap items-center gap-3"><button disabled={!!busy} onClick={repairCare} className="rounded-xl bg-[#C6FF32] px-4 py-2 text-sm font-black text-black disabled:opacity-40">{busy==="repair"?"Repairing…":"Repair saved care routines"}</button><button disabled={!!busy || !day || day.lockedByOwner || day.status!=="planned"} onClick={regenerateSelected} className="rounded-xl border border-white/10 px-4 py-2 text-sm font-bold disabled:opacity-40">{busy==="regenerate"?"Regenerating…":"Regenerate selected day"}</button>{day?<span className="text-xs text-white/50">Plan version {day.version} · AI generated {new Date(day.generatedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</span>:null}</div>:null}
    {day ? <section className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6"><div className="mb-5"><p className="text-xs font-black uppercase tracking-[0.14em] text-white/30">AI plan · {day.dateKey}{day.dateKey === todayDateKey ? " · Today" : ""}</p><h3 className="mt-2 text-xl font-black">{day.focus}</h3><p className="mt-2 text-sm leading-6 text-white/45">{day.rationale}</p></div><PlanDetail day={day} domain={domain} /></section> : null}

    <section className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6"><h3 className="text-lg font-black">Tell HSAKAA what changed</h3><p className="mt-1 text-sm leading-6 text-white/40">Examples: “I changed this product”, “this meal is hard to follow”, “my doctor changed the timing”, “this routine irritated me”. Your update is remembered and refreshes the rolling plan. Medication and medically significant dose changes remain owner/clinician-led.</p><textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} placeholder={`Update ${title.toLowerCase()}…`} className="mt-4 w-full rounded-[16px] border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none placeholder:text-white/20 focus:border-[#C6FF32]/40" /><button disabled={busy === "update" || !text.trim()} onClick={sendUpdate} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-[#C6FF32] px-4 text-sm font-black text-[#030608] disabled:opacity-40">{busy === "update" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Apply update</button>{updates.length ? <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs font-black uppercase tracking-[0.14em] text-white/25">Recent updates</p><div className="mt-2 space-y-2">{updates.map((item) => <div key={item._id} className="rounded-[14px] bg-white/[0.025] px-4 py-3 text-sm leading-6 text-white/45">{item.update}</div>)}</div></div> : null}</section>
  </div>;
}
