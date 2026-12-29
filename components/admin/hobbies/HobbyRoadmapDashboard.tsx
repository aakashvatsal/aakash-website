"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Calendar, ChevronRight, Clock3, Gauge, ListChecks, Play, RefreshCw, Settings2, Target, Trash2 } from "lucide-react";
import { HobbyWorkspaceManagement } from "./HobbyWorkspaceManagement";
import { getResetPreview, getRoadmap, resetHobbyProgress, saveRoadmapGoal } from "@/lib/api/hobby-roadmap";
import { finishHobbySession, startHobbySession, syncHobbyPracticePlanTasks } from "@/lib/api/hobbies";
import type { Roadmap, RoadmapItem, ResetPreview } from "@/types/hobby-roadmap";
import type { HobbiesOverview, HobbyPracticePlan } from "@/types/hobbies";
import type { LibraryItem } from "@/types/library";

type Props = { initialOverview: HobbiesOverview; initialPracticePlan: HobbyPracticePlan; libraryItems: LibraryItem[] };
const panel = "rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:p-6";
const action = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6FF32] px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#d6ff70] disabled:opacity-40";
const secondary = "inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2.5 text-sm text-white/80 hover:bg-white/5 disabled:opacity-40";
const field = "w-full rounded-xl border border-white/15 bg-[#171717] px-3 py-2.5 text-sm text-white focus:border-[#C6FF32]/60 focus:outline-none";
const label = "mb-1.5 block text-sm font-medium text-white/75";
const statuses: Record<string, [string, string]> = {
  awaiting_practice: ["Practice before next assessment", "text-amber-300"], needs_target: ["Set measurable target", "text-white/60"], needs_baseline: ["Baseline needed", "text-amber-300"],
  building_baseline: ["Building baseline", "text-amber-300"], retest_due: ["Retest needed", "text-amber-300"],
  target_met: ["Target recorded", "text-[#C6FF32]"], deadline_passed: ["Deadline passed", "text-red-300"],
  below_checkpoint: ["Below checkpoint", "text-amber-300"], on_checkpoint: ["At planned checkpoint", "text-[#C6FF32]"],
};
const sources: Record<string, string> = { recording_measured: "Measured recording", answer_key: "Answer-key test", ai_review: "AI rubric estimate", owner_reported: "Self-reported benchmark", chess_com: "Official Chess.com rapid rating" };
const errorText = (e: unknown) => e instanceof Error ? e.message : "Something went wrong.";
const dateLabel = (d: string) => new Date(d.length === 10 ? d + "T12:00:00+05:30" : d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const unit = (h: RoadmapItem) => h.benchmarkKey === "chess-rapid" || h.evidence?.source === "chess_com" ? "rating" : "pts";
function Progress({ value, total }: { value: number; total: number }) {
  return <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#C6FF32]" style={{ width: (total > 0 ? Math.min(100, Math.max(0, value / total * 100)) : 0) + "%" }}/></div>;
}
export function HobbyRoadmapDashboard(props: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"plan" | "manage">("plan");
  const [data, setData] = useState<Roadmap | null>(null);
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<ResetPreview | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [notes, setNotes] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const [openChess,setOpenChess]=useState(false);

  const reload = useCallback(async () => {
    const result = await getRoadmap();
    setData(result);
    setSelected(old => { const chess=typeof window!=="undefined" && new URLSearchParams(window.location.search).get("hobby")==="chess";return result.items.some(h => h.id === old) ? old : (chess?result.items.find(h=>h.adapter==="chess")?.id:undefined) || result.recommendedId || result.items[0]?.id || "";});
  }, []);
  useEffect(() => { void reload().catch(e => setError(errorText(e))); }, [reload]);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void reload().catch(e => setError(errorText(e))); };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [reload]);
  const current = data?.items.find(h => h.id === selected);
  const recommended = data?.items.find(h => h.id === data.recommendedId);
  const active = data?.activeSession;
  async function run(operation: () => Promise<void>) {
    setBusy(true); setError(""); setMessage("");
    try { await operation(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  const refresh = () => run(async () => { await reload(); router.refresh(); });
  const goManage = () => { setOpenChess(false);setTab("manage"); setEditing(false); };
  const assess = (h: RoadmapItem) => "/admin/hobbies/skills?hobby=" + encodeURIComponent(h.id);
  const goAssessment = (h: RoadmapItem) => router.push(assess(h));
  const activeItems = data?.items.filter(h => h.canPractice) || [];
  const needsBaseline = activeItems.filter(h => !h.assessmentCycle?.latest).length;
  const weeklyTotal = activeItems.reduce((sum, h) => sum + h.weeklyMinutes, 0);
  const completedTotal = activeItems.reduce((sum, h) => sum + h.minutesThisWeek, 0);

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("view") === "manage") setTab("manage");
  }, []);

  return <main className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex rounded-xl border border-white/10 bg-white/[0.025] p-1">
        <button onClick={() => { setTab("plan"); void refresh(); }} className={"rounded-lg px-4 py-2 text-sm font-medium " + (tab === "plan" ? "bg-white/10 text-white" : "text-white/50")}>Your plan</button>
        <button onClick={goManage} className={"rounded-lg px-4 py-2 text-sm font-medium " + (tab === "manage" ? "bg-white/10 text-white" : "text-white/50")}>Manage & history</button>
      </div>
      <div className="flex flex-wrap gap-2"><Link href="/admin/hobbies/skills" className={secondary}><Gauge className="h-4 w-4"/> Skill assessments</Link><button onClick={refresh} disabled={busy} className={secondary}><RefreshCw className="h-4 w-4"/> Refresh</button></div>
    </div>
    {error && <p role="alert" className="rounded-xl border border-red-400/25 bg-red-400/10 p-4 text-sm text-red-200">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-[#C6FF32]/25 bg-[#C6FF32]/5 p-4 text-sm text-[#DFFF87]">{message}</p>}
    {active && <section className="rounded-2xl border border-[#C6FF32]/25 bg-[#C6FF32]/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#C6FF32]">Session running</p><h2 className="mt-1 text-lg font-semibold text-white">{data?.items.find(h => h.id === active.hobbyId)?.name || "Practice"} · {active.focus}</h2><p className="text-sm text-white/50">Started {new Date(active.startedAt).toLocaleTimeString("en-IN", {hour:"2-digit", minute:"2-digit", timeZone:"Asia/Kolkata"})} IST</p></div><button className={action} disabled={busy} onClick={() => run(async () => { await finishHobbySession(active._id, { notes }); setNotes(""); await reload(); router.refresh(); setMessage("Practice saved. Your skill rating changes only after new evidence."); })}>Finish session</button></div>
      <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional: what did you learn or struggle with?" className={"mt-4 " + field}/>
    </section>}
    {tab === "plan" && <>
      {!data ? <div className={panel}>{error ? "Roadmap unavailable. Check the backend, then refresh." : "Loading your personal plan…"}</div> : <>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={panel}><p className="text-sm text-white/50">Active hobbies</p><p className="mt-1 text-3xl font-semibold text-white">{activeItems.length}</p></div>
          <div className={panel}><p className="text-sm text-white/50">Practice this week</p><p className="mt-1 text-3xl font-semibold text-white">{completedTotal}<span className="text-base font-normal text-white/40"> / {weeklyTotal} min</span></p><div className="mt-3"><Progress value={completedTotal} total={weeklyTotal}/></div></div>
          <div className={panel}><p className="text-sm text-white/50">Need first assessment</p><p className="mt-1 text-3xl font-semibold text-white">{needsBaseline}<span className="text-base font-normal text-white/40"> hobbies</span></p></div>
        </div>
        {recommended && <section className="rounded-2xl border border-[#C6FF32]/25 bg-[#C6FF32]/[0.045] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-[#C6FF32]"><Play className="h-4 w-4"/> Next recommended session</p><h2 className="mt-2 text-2xl font-semibold text-white">{recommended.name} — {recommended.next.focus}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">{recommended.next.reason}</p></div><button className={action} onClick={() => { setSelected(recommended.id); setEditing(false); document.getElementById("hobby-detail")?.scrollIntoView({behavior:"smooth"}); }}>View session <ArrowRight className="h-4 w-4"/></button></div>
        </section>}
        {!recommended && <div className={panel}><p className="text-white/70">No remaining recommended sessions within your weekly practice budgets. Select a hobby to inspect its target or adjust the schedule.</p></div>}
        <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
          <section className="space-y-2"><div className="flex items-center justify-between px-1"><h2 className="text-base font-semibold text-white">Your hobbies</h2><button className="text-sm text-[#C6FF32]" onClick={goManage}>Manage</button></div>
            {!data.items.length && <p className={panel}>Add a hobby in Manage & history.</p>}
            {data.items.map(h => <button key={h.id} onClick={() => { setSelected(h.id); setEditing(false); }} className={"w-full rounded-xl border p-4 text-left transition " + (selected === h.id ? "border-[#C6FF32]/35 bg-[#C6FF32]/[0.06]" : "border-white/10 bg-white/[0.025] hover:bg-white/5")}>
              <div className="flex items-center justify-between gap-2"><span className="font-semibold text-white">{h.name}</span><ChevronRight className="h-4 w-4 text-white/45"/></div>
              <div className="mt-1 flex justify-between gap-2 text-xs"><span className={statuses[h.timeline.status]?.[1]}>{statuses[h.timeline.status]?.[0] || h.timeline.status}</span><span className="capitalize text-white/40">{h.status}</span></div>
              <div className="mt-3"><Progress value={h.minutesThisWeek} total={h.weeklyMinutes}/></div><p className="mt-1.5 text-xs text-white/45">{h.minutesThisWeek} / {h.weeklyMinutes} min this week</p>
            </button>)}
          </section>
          {current && <div id="hobby-detail" className="min-w-0 space-y-4">
            <section className={panel}>
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-semibold text-white">{current.name}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">{current.goal || "No goal set yet."}</p></div><button className={secondary} onClick={() => setEditing(v => !v)}><Settings2 className="h-4 w-4"/> {editing ? "Close editor" : "Edit target"}</button></div>
              {editing ? <GoalEditor key={current.id} item={current} busy={busy} save={payload => run(async () => { await saveRoadmapGoal(current.id, payload); setEditing(false); await reload(); router.refresh(); setMessage("Target updated. Your next sessions now use this deadline and budget."); })}/> :
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-black/20 p-4"><p className="text-xs text-white/50">{current.benchmarkKey&&current.assessmentCycle?.latest?.benchmarkKey!==current.benchmarkKey?"Goal benchmark evidence":"Current evidence"}</p><p className="mt-1 text-2xl font-semibold text-white">{current.evidence ? current.evidence.value : "—"}{current.evidence && <span className="ml-1 text-xs font-normal text-white/40">{unit(current)}</span>}</p><p className="mt-1 text-xs text-white/50">{current.evidence ? sources[current.evidence.source] : "Not assessed"}</p></div>
                <div className="rounded-xl bg-black/20 p-4"><p className="text-xs text-white/50">Target benchmark</p><p className="mt-1 text-2xl font-semibold text-white">{current.target ?? "—"}</p><p className="mt-1 text-xs text-white/50">{current.options.find(a => a.key === current.benchmarkKey)?.label || (current.benchmarkKey ? "Repeat your selected benchmark" : "Set a measurable target")}</p></div>
                <div className="rounded-xl bg-black/20 p-4"><p className="text-xs text-white/50">Deadline</p><p className="mt-1 text-2xl font-semibold text-white">{current.timeline.daysLeft === null ? "—" : current.timeline.daysLeft < 0 ? "Passed" : current.timeline.daysLeft === 0 ? "Today" : current.timeline.daysLeft + "d"}</p><p className="mt-1 text-xs text-white/50">{current.deadline ? dateLabel(current.deadline) : "Not set"}</p></div>
              </div>}
              {current.evidence && <p className="mt-3 text-xs leading-5 text-white/45">{current.evidence.label} · {current.evidence.measuredAt ? dateLabel(current.evidence.measuredAt) : "date unavailable"} · {current.evidence.limitation}</p>}
            </section>
            <section className={panel}>
              <div className="flex flex-wrap justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold text-white"><Target className="h-5 w-5 text-[#C6FF32]"/> Goal timeline</h3><span className={"text-sm font-medium " + statuses[current.timeline.status]?.[1]}>{statuses[current.timeline.status]?.[0]}</span></div>
              {current.timeline.progress !== null ? <><div className="mt-4 flex items-end justify-between"><p className="text-3xl font-semibold text-white">{current.timeline.progress}%</p><p className="text-xs text-white/50">of benchmark gap closed</p></div><div className="mt-2"><Progress value={current.timeline.progress} total={100}/></div></> : <p className="mt-3 text-sm text-white/50">An honest progress calculation needs a chosen target and a comparable baseline.</p>}
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[["Baseline", current.baseline], ["Remaining gap", current.timeline.gap], ["Today's checkpoint", current.timeline.plannedToday], ["Required / week", current.timeline.requiredPerWeek]].map(([title, value]) => <div key={title} className="rounded-lg border border-white/10 p-3"><p className="text-xs text-white/45">{title}</p><p className="mt-1 text-lg font-semibold text-white">{value ?? "—"}</p></div>)}</div>
              {current.timeline.checkpoints.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{current.timeline.checkpoints.map((checkpoint, i) => <div key={i} className="rounded-lg bg-white/[0.04] p-3"><p className="text-xs text-white/50">{dateLabel(checkpoint.date)}</p><p className="mt-1 text-lg font-semibold text-white">{checkpoint.value}</p></div>)}</div>}
              <p className="mt-3 text-xs leading-5 text-white/45">Checkpoints divide the benchmark gap across the remaining timeline. They are planning targets, not predicted learning rates or guarantees of mastery.</p>
            </section>
            <section className={panel}>
              <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="flex items-center gap-2 text-sm text-white/50"><Clock3 className="h-4 w-4"/> {current.next.minutes} min · {current.next.assessment ? "Assessment" : "Focused practice"}</p><h3 className="mt-1 text-xl font-semibold text-white">{current.next.focus}</h3></div><button onClick={() => goAssessment(current)} className={secondary}><Gauge className="h-4 w-4"/> {current.assessmentCycle?.ready ? "Open assessment" : "Assessment history"}</button></div>
              <p className="mt-3 text-sm leading-6 text-white/65">{current.next.reason}</p>
              {current.assessmentCycle&&<div className="mt-4 rounded-xl border border-white/10 p-4"><div className="flex items-center justify-between gap-2"><p className="font-medium text-sm text-white">{current.assessmentCycle.ready?"Assessment unlocked":"Next assessment"}</p><span className="text-sm text-white/60">{current.assessmentCycle.latest?current.assessmentCycle.completed+"/3 sessions":"First baseline"}</span></div>{current.assessmentCycle.latest&&<div className="mt-2"><Progress value={current.assessmentCycle.completed} total={3}/></div>}<p className="mt-2 text-xs text-white/50">{current.assessmentCycle.ready?"Complete the assessment to establish a new result.":current.assessmentCycle.remaining+" more completed practice sessions needed."}</p>{current.assessmentCycle.latest&&<p className="mt-2 text-sm text-white/70">Latest: {current.assessmentCycle.latest.benchmarkLabel} · <b>{current.assessmentCycle.latest.score}{current.assessmentCycle.latest.source==="chess_com"?" rating":"/100"}</b>{current.assessmentCycle.change!=null&&<span className={"ml-2 "+(current.assessmentCycle.change>0?"text-[#C6FF32]":current.assessmentCycle.change<0?"text-red-300":"text-white/50")}>{current.assessmentCycle.change>0?"+":""}{current.assessmentCycle.change} vs previous same benchmark</span>}</p>}</div>}
              {current.adapter==="chess"&&<button className={"mt-3 "+secondary} onClick={()=>{setOpenChess(true);setTab("manage");setEditing(false);}}>Open completed-game analysis</button>}
              <ol className="mt-4 divide-y divide-white/10 rounded-xl border border-white/10">{current.next.steps.map((step, i) => <li key={i} className="flex items-start gap-3 p-3"><span className="min-w-12 rounded-md bg-white/5 px-2 py-1 text-center text-xs font-medium text-white/70">{step.minutes}m</span><span className="min-w-0 text-sm leading-6 text-white/80">{step.task}</span></li>)}</ol>
              <button disabled={busy || (!current.next.assessment && (Boolean(active) || !current.canPractice || current.timeline.status === "deadline_passed"))} className={"mt-4 w-full sm:w-auto " + action} onClick={() => current.next.assessment ? goAssessment(current) : run(async () => { await startHobbySession(current.id, (current.next.focus + ": " + current.next.steps.map(s => s.task).join(" • ")).slice(0, 1000)); await reload(); router.refresh(); })}><Play className="h-4 w-4"/> {current.next.assessment?"Take assessment":"Start this session"}</button>
            </section>
            <section className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-semibold text-white"><Calendar className="h-5 w-5 text-[#C6FF32]"/> Weekly practice budget</h3><span className="text-sm text-white/50">{current.sessionsThisWeek} / {current.weeklySessions} sessions</span></div><p className="mt-3 text-xl font-semibold text-white">{current.minutesThisWeek} / {current.weeklyMinutes} min</p><div className="mt-3"><Progress value={current.minutesThisWeek} total={current.weeklyMinutes}/></div><p className="mt-3 text-xs text-white/45">Only confirmed practice counts. Skill scores are never awarded for time spent.</p></section>
          </div>}
        </div>
        <section className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold text-white"><ListChecks className="h-5 w-5 text-[#C6FF32]"/> This week&apos;s scheduled sessions</h2><button disabled={busy} onClick={() => run(async () => { const result = await syncHobbyPracticePlanTasks(); router.refresh(); setMessage("Practice schedule synced: " + result.created + " tasks created."); })} className={secondary}>Sync to Tasks</button></div><div className="mt-3 divide-y divide-white/10">{props.initialPracticePlan.slots.length ? props.initialPracticePlan.slots.map((slot, i) => <div key={slot.hobbyId + i} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="font-medium text-white">{slot.hobbyName} <span className="text-xs font-normal text-white/45">· {dateLabel(slot.dateKey)}</span></p><p className="mt-1 text-sm leading-5 text-white/55">{slot.focus}</p></div><span className="text-sm text-white/50">{slot.minutes} min</span></div>) : <p className="py-4 text-sm text-white/50">No sessions scheduled yet. Set a weekly budget and deadline.</p>}</div></section>
      </>}
    </>}
    {tab === "manage" && <><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-white/55"><BookOpen className="mr-2 inline h-4 w-4"/> Add, pause or archive hobbies; access Chess.com, curricula and practice history.</p><button className="inline-flex items-center gap-2 rounded-xl border border-red-400/25 px-3 py-2.5 text-sm text-red-300 hover:bg-red-400/10" disabled={busy} onClick={() => run(async () => { setPreview(await getResetPreview()); setConfirmation(""); })}><Trash2 className="h-4 w-4"/> Reset progress</button></div>
    {preview && <section className="rounded-2xl border border-red-400/30 bg-red-400/5 p-5">
      <h2 className="font-semibold text-white">Start over with fresh evidence</h2><p className="mt-2 text-sm leading-6 text-white/70">This permanently deletes local hobby progress. Your {preview.hobbies} hobby definitions, goals, deadlines, linked resources, Chess.com imports and completed-game reviews stay. Unrelated Tasks and Now records stay.</p>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">{[["Practice sessions", preview.sessions], ["Coaching reviews", preview.reviews], ["Skill assessments", preview.skillAssessments], ["Generated hobby tasks", preview.generatedTasks], ["Hobby Now records", preview.hobbyNowRecords]].map(([name, value]) => <div key={name} className="rounded-lg border border-white/10 p-3"><p className="text-xl font-semibold text-white">{value}</p><p className="text-xs text-white/60">{name}</p></div>)}</div>
      {preview.activeSessions > 0 && <p className="mt-3 text-sm text-amber-200">Finish the active session before resetting.</p>}
      <label className={"mt-4 " + label} htmlFor="reset-confirmation">Type RESET HOBBIES to confirm</label><input id="reset-confirmation" value={confirmation} onChange={e => setConfirmation(e.target.value)} className={field} autoComplete="off"/>
      <div className="mt-4 flex flex-wrap gap-2"><button disabled={busy || confirmation !== "RESET HOBBIES" || preview.activeSessions > 0} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-40" onClick={() => run(async () => { const result = await resetHobbyProgress(confirmation); setPreview(null); setConfirmation(""); setResetKey(v => v + 1); await reload(); setTab("plan"); router.refresh(); setMessage("Reset complete: " + result.sessionsDeleted + " sessions, " + result.reviewsDeleted + " reviews and " + result.assessmentsDeleted + " assessments deleted. Goals and Chess.com history preserved."); })}>Permanently reset progress</button><button className={secondary} onClick={() => { setPreview(null); setConfirmation(""); }}>Cancel</button></div>
    </section>}
    <HobbyWorkspaceManagement openChess={openChess} key={resetKey} items={data?.items||[]} selected={selected} onSelect={setSelected} libraryItems={props.libraryItems} onChanged={async()=>{await reload();router.refresh();}} editTarget={id=>{setSelected(id);setTab("plan");setEditing(true);}}/></>}
  </main>;
}
function GoalEditor({ item, busy, save }: { item: RoadmapItem; busy: boolean; save: (payload: import("@/types/hobby-roadmap").RoadmapGoal) => void }) {
  const [goal, setGoal] = useState(item.goal);
  const [deadline, setDeadline] = useState(item.deadline);
  const [benchmark, setBenchmark] = useState(item.benchmarkKey || "");
  const [target, setTarget] = useState(item.target?.toString() || "");
  const [minutes, setMinutes] = useState(String(item.weeklyMinutes || 60));
  const [sessions, setSessions] = useState(String(item.weeklySessions || 3));
  return <form className="mt-5 space-y-4" onSubmit={e => { e.preventDefault(); save({ goal, deadline, benchmarkKey: benchmark || undefined, target: benchmark && target ? Number(target) : undefined, weeklyMinutes: Number(minutes), weeklySessions: Number(sessions) }); }}>
    <label className={label}>What do you want to achieve?<textarea required value={goal} onChange={e => setGoal(e.target.value)} maxLength={1200} className={"mt-1.5 min-h-24 " + field}/></label>
    <div className="grid gap-3 sm:grid-cols-2"><label className={label}>Target date (IST)<input required type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className={"mt-1.5 " + field}/></label><label className={label}>Measured benchmark<select value={benchmark} onChange={e => { setBenchmark(e.target.value); setTarget(""); }} className={"mt-1.5 " + field}><option value="">Choose after assessment</option>{benchmark && !item.options.some(a => a.key === benchmark) && <option value={benchmark}>Previous benchmark (reassess to restore)</option>}{item.options.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}</select></label></div>
    {benchmark && <label className={label}>{benchmark === "chess-rapid" ? "Rapid rating target" : "Target benchmark score (1–100)"}<input required type="number" min={benchmark === "chess-rapid" ? 100 : 1} max={benchmark === "chess-rapid" ? 3500 : 100} step="1" value={target} onChange={e => setTarget(e.target.value)} className={"mt-1.5 " + field}/></label>}
    <div className="grid gap-3 sm:grid-cols-2"><label className={label}>Minutes available per week<input required type="number" min={5} max={600} value={minutes} onChange={e => setMinutes(e.target.value)} className={"mt-1.5 " + field}/></label><label className={label}>Sessions per week<input required type="number" min={1} max={7} value={sessions} onChange={e => setSessions(e.target.value)} className={"mt-1.5 " + field}/></label></div>
    <p className="text-xs leading-5 text-white/50">Choose a repeatable benchmark that meaningfully relates to the goal. A score does not certify overall proficiency. Changing a benchmark or deadline establishes a new checkpoint baseline.</p>
    <button className={action} disabled={busy} type="submit">Save goal and timeline</button>
  </form>;
}
