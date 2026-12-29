"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AudioLines, CheckCircle2, Mic, RefreshCw, ShieldCheck, Target, Upload, LockKeyhole } from "lucide-react";
import { assessSkill, getSkill, listSkills } from "@/lib/api/skill-intelligence";
import type { SkillAction, SkillAssessment, SkillDetail, SkillHobby, SkillSource } from "@/types/skill-intelligence";

const sourceLabels: Record<SkillSource, string> = {
  recording_measured: "Measured audio", answer_key: "Answer-key test",
  ai_review: "AI rubric judgment", owner_reported: "Self-reported target attainment", chess_com: "Official Chess.com rapid rating",
};
const sourceStyles: Record<SkillSource,string> = {
  recording_measured:"border-[#C6FF32]/20 text-[#DFFF87]", answer_key:"border-[#C6FF32]/20 text-[#DFFF87]",
  ai_review:"border-sky-400/25 text-sky-200", owner_reported:"border-amber-400/25 text-amber-200", chess_com:"border-[#C6FF32]/20 text-[#DFFF87]",
};
const card = "rounded-[24px] border border-white/10 bg-white/[0.025] p-4 md:p-6";
const field = "w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-sm text-white placeholder:text-white/30";
const button = "rounded-xl bg-[#C6FF32] px-4 py-2.5 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40";
const outline = "rounded-xl border border-white/15 px-3 py-2 text-sm text-white/80 hover:bg-white/5 disabled:opacity-40";
const date = (v:string) => new Date(v).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"});
const errorMessage = (e:unknown) => e instanceof Error ? e.message : "Assessment could not be completed.";

export function SkillIntelligence() {
  const [hobbies,setHobbies]=useState<SkillHobby[]>([]);
  const [selected,setSelected]=useState("");
  const [detail,setDetail]=useState<SkillDetail|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  const [showArchived,setShowArchived]=useState(false);
  useEffect(()=>{
    let live=true;
    listSkills().then(data=>{if(live){setHobbies(data);setSelected(s=>{const requested=new URLSearchParams(window.location.search).get("hobby");return data.some(h=>h.id===s)?s:data.some(h=>h.id===requested&&!h.archived)?requested!:(data.find(h=>!h.archived && h.status==="active") ?? data.find(h=>!h.archived) ?? data[0])?.id||"";});}})
      .catch(e=>{if(live)setError(errorMessage(e));}).finally(()=>{if(live)setLoading(false);});
    return ()=>{live=false;};
  },[]);
  useEffect(()=>{
    if(!selected)return;
    let live=true;
    getSkill(selected).then(data=>{if(live){setDetail(data);setError("");}}).catch(e=>{if(live){setError(errorMessage(e));setDetail(null);}});
    return ()=>{live=false;};
  },[selected,revision]);
  useEffect(()=>{const refresh=()=>{if(document.visibilityState==="visible")setRevision(v=>v+1)};document.addEventListener("visibilitychange",refresh);return()=>document.removeEventListener("visibilitychange",refresh);},[]);
  const visible=hobbies.filter(h=>showArchived||!h.archived);
  return <div className="space-y-5">
    <div className="flex flex-wrap justify-between gap-3">
      <Link href="/admin/hobbies" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-4 w-4"/> Hobbies</Link>
      <button className={outline} onClick={()=>setRevision(v=>v+1)}><RefreshCw className="mr-2 inline h-4 w-4"/> Refresh assessment history</button>
    </div>
    <div className="rounded-2xl border border-[#C6FF32]/20 bg-[#C6FF32]/[0.035] p-4">
      <p className="flex items-center gap-2 font-medium text-white"><ShieldCheck className="h-5 w-5 text-[#C6FF32]"/> Evidence before ratings</p>
      <p className="mt-1 text-sm leading-6 text-white/60">One assessment per hobby unlocks after every three confirmed practice sessions. Only specific benchmarks are scored. Practice time, self-rated skill level, and encouragement never increase a performance score. AI opinions and owner-reported measurements are labelled separately.</p>
    </div>
    {error&&<p role="alert" className="rounded-xl bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
    <div className="grid gap-5 lg:grid-cols-[235px_minmax(0,1fr)]">
      <aside className={card}>
        <div className="flex items-center justify-between gap-2"><h2 className="font-semibold text-white">Your hobbies</h2><span className="text-xs text-white/40">{hobbies.length}</span></div>
        <label className="my-3 flex items-center gap-2 text-xs text-white/60"><input type="checkbox" checked={showArchived} onChange={e=>{setShowArchived(e.target.checked);if(!e.target.checked && hobbies.find(h=>h.id===selected)?.archived){setSelected(hobbies.find(h=>!h.archived)?.id||"");setDetail(null);}}}/> Show archived</label>
        {loading&&<p className="text-sm text-white/50">Loading hobbies…</p>}
        {!loading&&!visible.length&&<p className="text-sm text-white/50">Add a hobby to begin assessing it.</p>}
        <div className="space-y-1">{visible.map(h=><button key={h.id} onClick={()=>{if(h.id!==selected){setSelected(h.id);setDetail(null);}}} className={"w-full rounded-xl border px-3 py-2.5 text-left "+(h.id===selected?"border-[#C6FF32]/30 bg-[#C6FF32]/10":"border-transparent hover:bg-white/5")}><span className="block font-medium text-white">{h.name}</span><span className="text-xs capitalize text-white/45">{h.archived?"Archived":h.status} · {h.adapter==="custom"?"Custom benchmark":h.adapter}</span></button>)}</div>
      </aside>
      <main className="min-w-0">
        {selected && (!detail || detail.id!==selected) && !error && <div className={card}><p className="text-white/50">Loading assessments…</p></div>}
        {detail?.id===selected&&<SkillDetailPanel key={selected} detail={detail} onSaved={()=>setRevision(v=>v+1)}/>}
      </main>
    </div>
  </div>;
}

function SkillDetailPanel({detail,onSaved}:{detail:SkillDetail;onSaved:()=>void}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [result,setResult]=useState<SkillAssessment|null>(null);
  const [showCustom,setShowCustom]=useState(detail.adapter==="custom");
  const [historyKey,setHistoryKey]=useState("");
  const [submittedCycle,setSubmittedCycle]=useState("");
  const ready=detail.cycle.ready && submittedCycle!==detail.cycle.cycleId;
  async function submit(kind:"pitch"|"spanish"|"story"|"benchmark"|"chess-checkpoint",body:unknown){
    if(!ready || !detail.cycle.cycleId)return;
    setBusy(true);setError("");setMessage("");setResult(null);
    try{
      const payload=body instanceof FormData?body:{...(body as Record<string,unknown>),cycleId:detail.cycle.cycleId};
      if(payload instanceof FormData)payload.set("cycleId",detail.cycle.cycleId);
      const response:SkillAction=await assessSkill(detail.id,kind,payload);
      if(response.status==="assessed")setSubmittedCycle(detail.cycle.cycleId);
      setResult(response.assessment);
      setMessage(response.status==="already_assessed"?"Identical evidence already assessed; duplicate result was not saved.":"Assessment saved. Complete three practice sessions to unlock the next one.");
      onSaved();
    }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  }
  const visibleHistory=historyKey?detail.history.filter(a=>a.benchmarkKey===historyKey):detail.history;
  return <div className="space-y-5">
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-semibold text-white">{detail.name}</h2><p className="max-w-xl text-sm text-white/50">{detail.goal}</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/60">{detail.archived?"Archived · read only":"Current ability: not rated globally"}</span></div>
      {!detail.benchmarks.length?<div className="mt-4 rounded-xl border border-white/10 bg-black/10 p-4"><p className="font-semibold text-white">Not yet assessed</p><p className="mt-1 text-sm text-white/50">Complete a benchmark to collect genuine evidence. No score is inferred from practice minutes.</p></div>:
        <div className="mt-5 grid gap-3 sm:grid-cols-2">{detail.benchmarks.map(b=><button key={b.benchmarkKey} className="rounded-xl border border-white/10 bg-black/15 p-3 text-left hover:border-white/25" onClick={()=>setHistoryKey(b.benchmarkKey)}><p className="text-sm font-medium text-white/80">{b.benchmarkLabel}</p><div className="mt-1 flex items-end gap-2"><span className="text-3xl font-semibold text-white">{b.score}<span className="text-sm font-normal text-white/40">{b.source==="chess_com"?" rating":"/100"}</span></span>{b.change!==null&&<span className={"pb-1 text-xs "+(b.change>0?"text-[#C6FF32]":b.change<0?"text-red-300":"text-white/45")}>{b.change>0?"+":""}{b.change} vs previous</span>}</div><p className={"mt-2 inline-block rounded-md border px-2 py-1 text-[11px] "+sourceStyles[b.source]}>{sourceLabels[b.source]}</p><p className="mt-1 text-[11px] text-white/35">{date(b.assessedAt)}</p></button>)}</div>}
    </section>
    {!detail.archived&&<section className={card}>
      <h3 className="flex items-center gap-2 text-lg font-semibold text-white">{ready?<Target className="h-5 w-5 text-[#C6FF32]"/>:<LockKeyhole className="h-5 w-5 text-amber-300"/>} {ready?"Assessment ready":"Next assessment locked"}</h3>
      {detail.cycle.latest && <div className="mt-3 rounded-xl border border-white/10 p-4"><div className="flex items-center justify-between"><p className="text-sm font-medium">Practice since last assessment</p><p className="font-semibold text-white">{submittedCycle===detail.cycle.cycleId?0:detail.cycle.completed}/3</p></div><div className="mt-3 grid grid-cols-3 gap-2">{[1,2,3].map(n=><div key={n} className={"h-2 rounded-full "+(n<=(submittedCycle===detail.cycle.cycleId?0:detail.cycle.completed)?"bg-[#C6FF32]":"bg-white/10")}/>)}</div></div>}
      {!ready && <p className="mt-3 text-sm leading-6 text-white/65">Complete {submittedCycle===detail.cycle.cycleId?3:detail.cycle.remaining} more real, confirmed practice session(s). Your current assessment remains in history and cannot be inflated by practice time. <Link href="/admin/hobbies" className="font-medium text-[#C6FF32]">Go to practice plan →</Link></p>}
      {detail.adapter==="spanish"&&detail.spanish&&<p className="mt-3 text-sm text-white/60">Next difficulty: <b className="text-white">Level {detail.spanish.level} · {detail.spanish.label}</b>. New forms rotate; 80%+ moves up, below 50% moves down, otherwise stay at the same level.</p>}
      {detail.adapter==="chess"&&<Link href="/admin/hobbies?view=manage&hobby=chess" className={"mt-3 inline-flex items-center gap-2 "+outline}>Open completed-game analysis <ArrowRight className="h-4 w-4"/></Link>}
      {ready&&<>
      {detail.adapter==="chess"&&<div className="mt-3 space-y-3"><p className="text-sm text-white/60">Sync Chess.com first. Save the official rapid rating from a new completed rated game. Your normal game analysis and sync remain available between checkpoints.</p><button disabled={busy} className={button} onClick={()=>void submit("chess-checkpoint",{})}>Record rapid rating checkpoint</button></div>}
      {detail.adapter==="guitar"||detail.adapter==="voice"?<PitchTest detail={detail} disabled={busy} submit={submit}/>:null}
      {detail.adapter==="spanish"&&<SpanishTest key={detail.cycle.cycleId} detail={detail} disabled={busy} submit={submit}/>}
      {detail.adapter==="storytelling"&&<StoryTest detail={detail} disabled={busy} submit={submit}/>}
      {detail.adapter==="custom"&&<p className="my-3 text-sm text-white/60">There is no calibrated automatic evaluator for this hobby yet. Define a repeatable test with a unit, target and actual measured value. It is labelled self-reported, not an independent skill rating.</p>}
      {detail.adapter!=="custom"&&detail.adapter!=="chess"&&<button onClick={()=>setShowCustom(v=>!v)} type="button" className={"mt-3 "+outline}>{showCustom?"Hide":"Define"} a custom benchmark</button>}
      {showCustom&&detail.adapter!=="chess"&&<CustomTest history={detail.history} disabled={busy} submit={submit}/>}
      </>}
      {busy&&<p role="status" className="mt-3 text-sm text-[#C6FF32]">Assessing evidence…</p>}
      {message&&<p role="status" className="mt-3 flex items-center gap-1 text-sm text-[#DFFF87]"><CheckCircle2 className="h-4 w-4"/>{message}</p>}
      {error&&<p role="alert" className="mt-3 rounded-lg bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
    </section>}
    {result&&<><section className={card}><p className="text-sm text-white/50">Latest result</p><p className="mt-1 text-3xl font-semibold text-white">{result.score}{result.source==="chess_com"?" rating":"/100"}</p>{(()=>{const previous=detail.history.find(a=>a._id!==result._id&&a.benchmarkKey===result.benchmarkKey);if(!previous)return <p className="mt-2 text-sm text-white/55">First result on this benchmark. Different difficulty or task scores are not directly comparable.</p>;const delta=result.score-previous.score;return <p className={"mt-2 text-sm "+(delta>0?"text-[#C6FF32]":delta<0?"text-red-300":"text-white/60")}>{delta>0?"+":""}{delta} points · {delta>0?"Improved":delta<0?"Declined":"Unchanged"} vs previous comparable attempt ({previous.score})</p>;})()}</section><AssessmentCard result={result}/></>}
    <section className={card}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-lg font-semibold text-white">Evidence history</h3><select value={historyKey} onChange={e=>setHistoryKey(e.target.value)} className="max-w-full rounded-lg border border-white/10 bg-[#171717] px-3 py-2 text-sm text-white"><option value="">All benchmarks</option>{detail.benchmarks.map(b=><option key={b.benchmarkKey} value={b.benchmarkKey}>{b.benchmarkLabel}</option>)}</select></div>
      {visibleHistory.length===0?<p className="mt-3 text-sm text-white/45">There are no saved assessments.</p>:<div className="mt-4 space-y-3">{visibleHistory.slice(0,30).map(a=><AssessmentCard key={a._id} result={a} compact/>)}</div>}
    </section>
  </div>;
}

function AssessmentCard({result,compact=false}:{result:SkillAssessment;compact?:boolean}){
  const [expanded,setExpanded]=useState(!compact);
  return <div className="rounded-2xl border border-white/10 bg-black/15 p-4">
    <div className="flex items-start justify-between gap-3"><div><p className="font-medium text-white">{result.benchmarkLabel}</p><span className={"mt-1 inline-block rounded-md border px-2 py-1 text-[11px] "+sourceStyles[result.source]}>{sourceLabels[result.source]}</span><p className="mt-1 text-xs text-white/40">{date(result.assessedAt)}</p></div><span className="shrink-0 text-2xl font-semibold text-white">{result.score}<span className="text-xs font-normal text-white/45">{result.source==="chess_com"?" rating":"/100"}</span></span></div>
    <p className="mt-3 text-sm leading-6 text-white/65">{result.nextPractice}</p>
    <p className="mt-2 text-xs leading-5 text-white/45">{result.limitation}</p>
    <button type="button" className="mt-2 text-xs font-medium text-[#C6FF32]" onClick={()=>setExpanded(v=>!v)}>{expanded?"Hide":"View"} evidence and criteria</button>
    {expanded&&<div className="mt-3 space-y-2"><p className="text-xs leading-5 text-white/45">{result.protocol}</p>{result.metrics.map(m=><div key={m.label} className="flex justify-between gap-2 border-b border-white/5 py-1 text-sm"><span className="text-white/55">{m.label}</span><span className="text-white">{m.value} {m.unit}</span></div>)}{result.findings.map((f,i)=><div key={i} className="rounded-lg border border-white/10 p-2.5"><p className="text-sm font-medium text-white">{f.label}{f.score!==undefined&&<span className="ml-2 text-white/45">{f.score}/{f.outOf}</span>}</p><p className="mt-1 whitespace-pre-line text-xs leading-5 text-white/60">{f.evidence}</p><p className="mt-1 text-xs leading-5 text-[#DFFF87]">{f.improvement}</p></div>)}</div>}
  </div>;
}

type Submit=(kind:"pitch"|"spanish"|"story"|"benchmark",body:unknown)=>Promise<void>;

async function toWav(blob:Blob):Promise<Blob>{
  if(blob.size>5_000_000)throw new Error("Choose a recording smaller than 5 MB.");
  const audio=new AudioContext();
  try{
    const decoded=await audio.decodeAudioData(await blob.arrayBuffer());
    if(decoded.duration<4||decoded.duration>12)throw new Error("Record or upload 4–12 seconds of audio.");
    const offline=new OfflineAudioContext(1,Math.round(decoded.duration*16000),16000);
    const source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start();
    const samples=(await offline.startRendering()).getChannelData(0);
    const bytes=new ArrayBuffer(44+samples.length*2);const v=new DataView(bytes);
    const str=(offset:number,value:string)=>{for(let i=0;i<value.length;i++)v.setUint8(offset+i,value.charCodeAt(i));};
    str(0,"RIFF");v.setUint32(4,bytes.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,samples.length*2,true);
    for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
    return new Blob([bytes],{type:"audio/wav"});
  }finally{await audio.close();}
}
function PitchTest({detail,disabled,submit}:{detail:SkillDetail;disabled:boolean;submit:Submit}){
  const [note,setNote]=useState(()=>detail.pitchNotes.find(n=>detail.history.some(a=>a.benchmarkKey===detail.cycle.latest?.benchmarkKey&&a.benchmarkKey.includes("-sustained-"+n.toLowerCase()+"-")))||detail.pitchNotes[0]||"");
  const [recording,setRecording]=useState(false);
  const [processing,setProcessing]=useState(false);
  const [blob,setBlob]=useState<Blob|null>(null);
  const [err,setErr]=useState("");
  const streamRef=useRef<MediaStream|null>(null), recorderRef=useRef<MediaRecorder|null>(null), timeout=useRef<ReturnType<typeof setTimeout>|null>(null);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(timeout.current)clearTimeout(timeout.current);if(recorderRef.current?.state==="recording")recorderRef.current.stop();streamRef.current?.getTracks().forEach(t=>t.stop());};},[]);
  async function process(blob:Blob){setErr("");setProcessing(true);setBlob(null);try{const wav=await toWav(blob);if(mounted.current)setBlob(wav);}catch(e){if(mounted.current)setErr(errorMessage(e));}finally{if(mounted.current)setProcessing(false);}}
  async function record(){
    setErr("");setBlob(null);setRecording(true);
    try{
      if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined")throw new Error("Microphone recording needs a supported browser over HTTPS. Upload a short recording instead.");
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,autoGainControl:false,noiseSuppression:false}});
      if(!mounted.current){stream.getTracks().forEach(t=>t.stop());return;}
      streamRef.current=stream;
      const rec=new MediaRecorder(stream);recorderRef.current=rec;
      const chunks:Blob[]=[];
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      rec.onerror=()=>{stream.getTracks().forEach(t=>t.stop());if(mounted.current){setRecording(false);setErr("Microphone recording failed.");}};
      rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());streamRef.current=null;if(timeout.current)clearTimeout(timeout.current);if(mounted.current){setRecording(false);void process(new Blob(chunks,{type:rec.mimeType}));}};
      rec.start();timeout.current=setTimeout(()=>{if(rec.state==="recording")rec.stop();},6500);
    }catch(e){streamRef.current?.getTracks().forEach(t=>t.stop());if(mounted.current){setRecording(false);setErr(errorMessage(e));}}
  }
  async function reference(){
    const m=/^([A-G])([2-4])$/.exec(note);if(!m)return;
    const notes:Record<string,number>={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
    const ctx=new AudioContext();try{await ctx.resume();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=440*2**(((Number(m[2])+1)*12+notes[m[1]]-69)/12);gain.gain.value=0.08;osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+0.9);osc.onended=()=>void ctx.close();}catch(e){void ctx.close();setErr(errorMessage(e));}
  }
  return <div className="mt-3 space-y-3"><p className="text-sm text-white/60">{detail.adapter==="guitar"?"Tune and play one selected open string clearly.":"Select a comfortable note. Hum or sing it gently; do not strain to reach a note."} Record about 6 seconds. This is a pitch benchmark, not an overall skill assessment.</p><div className="flex flex-wrap gap-2"><select value={note} disabled={recording||processing||disabled} onChange={e=>{setNote(e.target.value);setBlob(null);}} className="rounded-xl border border-white/10 bg-[#171717] px-3 py-2 text-sm text-white">{detail.pitchNotes.map(n=><option key={n}>{n}</option>)}</select><button type="button" disabled={recording||processing||disabled} className={outline} onClick={()=>void reference()}><AudioLines className="mr-1 inline h-4 w-4"/> Hear reference</button></div><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>void record()} className={outline} disabled={recording||processing||disabled}><Mic className="mr-1 inline h-4 w-4"/>{recording?"Recording 6.5s…":"Record sample"}</button><label className={outline+" cursor-pointer"}><Upload className="mr-1 inline h-4 w-4"/> Upload audio<input className="sr-only" type="file" accept="audio/*" disabled={recording||processing||disabled} onChange={e=>{const f=e.target.files?.[0];if(f)void process(f);e.target.value="";}}/></label></div>{processing&&<p className="text-sm text-white/50">Preparing sample…</p>}{blob&&<p className="text-xs text-[#DFFF87]">Sample ready. The server measures pitch; raw audio is not retained by Skill Intelligence.</p>}{err&&<p role="alert" className="text-xs text-red-200">{err}</p>}<button type="button" className={button} disabled={!blob||recording||processing||disabled} onClick={()=>{if(!blob)return;const form=new FormData();form.append("note",note);form.append("file",blob,"sample.wav");void submit("pitch",form);}}>Measure pitch</button></div>;
}

function SpanishTest({detail,disabled,submit}:{detail:SkillDetail;disabled:boolean;submit:Submit}){
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [index,setIndex]=useState(0);
  const q=detail.quiz[index];
  const count=Object.keys(answers).length;
  if(!q)return <p className="mt-3 text-sm text-white/50">No assessment questions available. Refresh your eligibility.</p>;
  return <form className="mt-4 space-y-4" onSubmit={e=>{e.preventDefault();if(count===detail.quiz.length)void submit("spanish",{answers});}}>
    <div className="flex justify-between text-sm text-white/60"><span>Question {index+1} of {detail.quiz.length}</span><span>{count} answered</span></div><div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-[#C6FF32]" style={{width:(count/detail.quiz.length*100)+"%"}}/></div>
    <fieldset key={q.id} disabled={disabled} className="rounded-xl border border-white/10 p-4"><legend className="px-1 font-semibold text-white">{q.prompt}</legend><div className="grid gap-2">{q.choices.map(c=><label key={c} className={"flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm "+(answers[q.id]===c?"border-[#C6FF32]/50 bg-[#C6FF32]/5 text-white":"border-white/10 text-white/70")}><input type="radio" name={q.id} checked={answers[q.id]===c} onChange={()=>setAnswers(prev=>({...prev,[q.id]:c}))}/>{c}</label>)}</div></fieldset>
    <div className="flex flex-wrap justify-between gap-2"><button type="button" className={outline} disabled={index===0||disabled} onClick={()=>setIndex(n=>n-1)}>Previous</button>{index<detail.quiz.length-1?<button type="button" className={button} disabled={!answers[q.id]||disabled} onClick={()=>setIndex(n=>n+1)}>Next question</button>:<button className={button} disabled={disabled||count!==detail.quiz.length}>Submit assessment</button>}</div>
    <div className="flex flex-wrap gap-1.5">{detail.quiz.map((question,i)=><button key={question.id} type="button" onClick={()=>setIndex(i)} disabled={disabled} className={"h-8 w-8 rounded-md text-xs "+(i===index?"bg-[#C6FF32] text-black":answers[question.id]?"bg-white/15 text-white":"bg-white/5 text-white/45")}>{i+1}</button>)}</div><p className="text-xs text-white/45">No feedback until submission. Scores are based only on correct answers.</p>
  </form>;
}
function StoryTest({detail,disabled,submit}:{detail:SkillDetail;disabled:boolean;submit:Submit}){
  const [text,setText]=useState("");
  const words=text.trim()?text.trim().split(/\s+/).length:0;
  return <form className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();void submit("story",{text});}}>
    <p className="text-sm text-white/60">Write a real or original 150–250 word scene. AI rates the written artifact against these criteria; it must cite your exact words, not flatter you.</p>
    <div className="space-y-1">{detail.storyCriteria.map(c=><p key={c.id} className="text-xs leading-5 text-white/55"><b className="text-white/80">{c.label}:</b> {c.anchor}</p>)}</div>
    <textarea maxLength={6000} rows={8} className={field} value={text} onChange={e=>setText(e.target.value)} placeholder="Write your scene here…" disabled={disabled}/><p className="text-xs text-white/45">{words} words · 150–250 required</p><button className={button} disabled={disabled||words<150||words>250}>Assess written scene</button>
  </form>;
}
function CustomTest({history,disabled,submit}:{history:SkillAssessment[];disabled:boolean;submit:Submit}){
  const previous=history.find(a=>a.customConfig)?.customConfig;
  const [name,setName]=useState(previous?.name||""),[protocol,setProtocol]=useState(previous?.protocol||""),[unit,setUnit]=useState(previous?.unit||""),[direction,setDirection]=useState<"higher"|"lower">(previous?.direction||"higher"),[target,setTarget]=useState(previous?String(previous.target):""),[measured,setMeasured]=useState(""),[evidence,setEvidence]=useState("");
  const ready=name.trim().length>=3&&protocol.trim().length>=10&&unit.trim()&&target!==""&&measured!==""&&Number(target)>0&&Number(measured)>=0&&evidence.trim().length>=10;
  return <form className="mt-3 space-y-3" onSubmit={e=>{e.preventDefault();if(ready)void submit("benchmark",{name,protocol,unit,direction,target:Number(target),measured:Number(measured),evidence});}}>
    {history.some(a=>a.customConfig)&&<label className="block text-xs text-white/60">Repeat a saved benchmark<select defaultValue="" className={"mt-1 "+field} onChange={e=>{const saved=history.find(a=>a.benchmarkKey===e.target.value)?.customConfig;if(saved){setName(saved.name);setProtocol(saved.protocol);setUnit(saved.unit);setDirection(saved.direction);setTarget(String(saved.target));setMeasured("");setEvidence("");}}}><option value="">Choose previous benchmark</option>{Array.from(new Map(history.filter(a=>a.customConfig).map(a=>[a.benchmarkKey,a.benchmarkLabel]))).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}
    <p className="text-xs leading-5 text-amber-200/80">Owner-reported only. Results compare one measured task with your chosen target; they are not independently verified.</p>
    <label className="block text-xs text-white/60">Benchmark name<input value={name} onChange={e=>setName(e.target.value)} maxLength={100} className={"mt-1 "+field} placeholder="e.g. Accuracy of 20 practice attempts" required/></label>
    <label className="block text-xs text-white/60">Repeatable test protocol<textarea value={protocol} onChange={e=>setProtocol(e.target.value)} rows={2} maxLength={500} className={"mt-1 "+field} placeholder="Same conditions, instructions, time and equipment every time" required/></label>
    <div className="grid grid-cols-2 gap-2"><label className="text-xs text-white/60">Unit<input value={unit} onChange={e=>setUnit(e.target.value)} className={"mt-1 "+field} maxLength={30} placeholder="seconds, %, reps" required/></label><label className="text-xs text-white/60">Improvement direction<select value={direction} onChange={e=>setDirection(e.target.value as "higher"|"lower")} className={"mt-1 "+field}><option value="higher">Higher is better</option><option value="lower">Lower is better</option></select></label><label className="text-xs text-white/60">Target<input type="number" min="0.000001" max="1000000000" step="any" value={target} onChange={e=>setTarget(e.target.value)} className={"mt-1 "+field} required/></label><label className="text-xs text-white/60">Actual measured result<input type="number" min="0" max="1000000000" step="any" value={measured} onChange={e=>setMeasured(e.target.value)} className={"mt-1 "+field} required/></label></div>
    <label className="block text-xs text-white/60">Evidence description<textarea className={"mt-1 "+field} value={evidence} onChange={e=>setEvidence(e.target.value)} rows={3} maxLength={500} placeholder="Describe the actual test, conditions, and evidence" required/></label>
    <button className={button} disabled={disabled||!ready}>Save target attainment</button>
  </form>;
}
