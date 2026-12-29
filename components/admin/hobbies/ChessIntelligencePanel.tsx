"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Brain, RefreshCw, Target, TrendingUp, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { analyzeChess, analyzeChessGame, getChessDashboard, syncChess } from "@/lib/api/chess-intelligence";
import type { ChessDashboard, CriticalPosition, ResultStats } from "@/types/chess-intelligence";

function date(value: string | null | undefined) {
  return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "Not yet synced";
}
const fmt = (value?: number | null) => value == null ? "—" : String(value);
function Score({ label, data }: { label: string; data: ResultStats }) {
  return <div className="rounded-xl border border-white/10 p-3">
    <p className="text-xs text-white/50">{label}</p>
    <p className="mt-1 text-lg font-semibold text-white">{data.score == null ? "—" : data.score + "%"}</p>
    {data.total > 0 && <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/10">
      <span className="bg-[#C6FF32]" style={{ width: 100 * data.wins / data.total + "%" }} />
      <span className="bg-white/40" style={{ width: 100 * data.draws / data.total + "%" }} />
      <span className="bg-red-400/70" style={{ width: 100 * data.losses / data.total + "%" }} />
    </div>}
    <p className="mt-2 text-[11px] text-white/50">{data.wins}W · {data.draws}D · {data.losses}L</p>
  </div>;
}

const pieces: Record<string, string> = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙", k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
function evaluation(value:number|undefined){if(value===undefined)return "—";if(Math.abs(value)>=9000)return (value>0?"Mate for you":"Mate against you")+" in "+(10000-Math.abs(value));return (value>=0?"+":"")+(value/100).toFixed(2);}
function Position({position}:{position:CriticalPosition}){
  const [line,setLine]=useState<"played"|"best">("played");
  const [ply,setPly]=useState(0);
  const steps=(line==="played"?position.playedLine:position.bestLine)||[];
  const current=ply>0?steps[ply-1]:undefined;
  const fen=current?.fen||position.fen;
  const rows=fen.split(" ")[0].split("/").map(rank=>rank.split("").flatMap(c=>/^[1-8]$/.test(c)?Array.from({length:Number(c)},()=>""):[c]));
  const squares=position.color==="black"?rows.slice().reverse().map(rank=>rank.slice().reverse()):rows;
  const files=position.color==="black"?"hgfedcba":"abcdefgh";
  const ranks=position.color==="black"?"12345678":"87654321";
  return <article className="rounded-2xl border border-white/10 bg-black/15 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><span className={"rounded-md px-2 py-1 text-xs font-semibold "+(position.lossCp>=200?"bg-red-400/10 text-red-300":"bg-amber-400/10 text-amber-300")}>{position.lossCp>=200?"Blunder":"Mistake"}</span><p className="mt-2 text-lg font-semibold text-white">Move {position.move} · {position.phase}</p><p className="text-xs text-white/45">vs {position.opponent} · {position.color} to move</p></div><a href={position.url} target="_blank" rel="noreferrer" className="text-xs text-white/45">Original game <ArrowUpRight className="inline h-3 w-3"/></a></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(220px,320px)_minmax(0,1fr)]">
      <div className="min-w-0"><div className="grid grid-cols-8 overflow-hidden rounded-lg border border-white/20" aria-label="Completed-game chess position">{squares.map((rank,r)=>rank.map((piece,c)=>{const square=files[c]+ranks[r];return <div key={square} className={"relative flex aspect-square items-center justify-center text-2xl sm:text-3xl "+((r+c)%2?"bg-[#76916d]":"bg-[#e2e6ca]")+(current?.from===square||current?.to===square?" ring-2 ring-inset ring-yellow-400":"")} aria-label={square+" "+(piece||"empty")}><span className={piece===piece.toUpperCase()?"text-white [text-shadow:_0_1px_2px_#000]":"text-[#1b241e]"}>{pieces[piece]||""}</span>{c===0&&<small className="absolute left-0.5 top-0.5 text-[9px] text-black/70">{ranks[r]}</small>}{r===7&&<small className="absolute bottom-0.5 right-0.5 text-[9px] text-black/70">{files[c]}</small>}</div>;}))}</div>
      <div className="mt-2 flex items-center justify-between gap-2"><button className="rounded-lg border border-white/10 p-2 disabled:opacity-30" aria-label="Previous move" disabled={ply===0} onClick={()=>setPly(n=>n-1)}><ChevronLeft className="h-4 w-4"/></button><button className="rounded-lg border border-white/10 p-2" aria-label="Reset position" onClick={()=>setPly(0)}><RotateCcw className="h-4 w-4"/></button><p className="text-xs text-white/60">{ply===0?"Starting position":current?.san} · {ply}/{steps.length}</p><button className="rounded-lg border border-white/10 p-2 disabled:opacity-30" aria-label="Next move" disabled={ply>=steps.length} onClick={()=>setPly(n=>n+1)}><ChevronRight className="h-4 w-4"/></button></div></div>
      <div className="min-w-0 space-y-3"><div className="grid grid-cols-2 gap-2"><button onClick={()=>{setLine("played");setPly(0);}} className={"rounded-xl border p-3 text-left "+(line==="played"?"border-red-400/40 bg-red-400/5":"border-white/10")}><p className="text-xs text-red-300">You played</p><p className="mt-1 text-xl font-semibold">{position.played}</p><p className="text-xs text-white/55">{evaluation(position.playedEval)}</p></button><button onClick={()=>{setLine("best");setPly(0);}} className={"rounded-xl border p-3 text-left "+(line==="best"?"border-[#C6FF32]/40 bg-[#C6FF32]/5":"border-white/10")}><p className="text-xs text-[#C6FF32]">Better move</p><p className="mt-1 text-xl font-semibold">{position.alternative}</p><p className="text-xs text-white/55">{evaluation(position.bestEval)}</p></button></div>
        {steps.length>0?<><p className="text-xs font-medium text-white/65">{line==="played"?"Engine continuation after your move":"Engine recommended continuation"}</p><div className="flex flex-wrap gap-1.5">{steps.map((step,i)=><button key={i} onClick={()=>setPly(i+1)} className={"rounded-md px-2 py-1 text-sm "+(ply===i+1?"bg-[#C6FF32] font-semibold text-black":"bg-white/5 text-white/80")}>{step.san}</button>)}</div><p className="min-h-10 text-sm text-white/65">{current?.description||"Click a move or use the arrows to replay the line."}</p></>:<p className="rounded-lg bg-white/5 p-3 text-sm text-white/60">This older engine review contains only the original and better moves. Re-analyze this game to generate the continuations.</p>}
        <div className="rounded-xl border border-white/10 p-3"><p className="font-semibold text-sm">Why it matters</p><p className="mt-2 text-sm leading-6 text-white/70">{position.explanation||"The saved engine evaluation dropped by approximately "+(position.lossCp===1000?"10 or more":(position.lossCp/100).toFixed(2))+" pawn equivalents. A new review is needed for a position-specific explanation."}</p>{position.lesson&&<p className="mt-3 text-sm leading-6 text-[#DFFF87]">{position.lesson}</p>}</div>
      </div>
    </div>
    <p className="mt-3 text-xs text-white/40">Stockfish’s limited-search continuation is a plausible engine line, not a prediction of what the opponent actually played. Evaluations are from your side’s perspective.</p>
  </article>;
}
function RatingTrend({ data }: { data: ChessDashboard["trend"] }) {
  if (data.length < 2) return <p className="text-xs text-white/45">Rating history needs at least two rated rapid games.</p>;
  const low = Math.min(...data.map(d => d.rating)) - 5;
  const high = Math.max(...data.map(d => d.rating)) + 5;
  const points = data.map((d, i) => (12 + i / (data.length - 1) * 276) + "," + (72 - (d.rating - low) / (high - low) * 62)).join(" ");
  const change = data[data.length - 1].rating - data[0].rating;
  return <div>
    <div className="flex justify-between text-xs text-white/50"><span>Last {data.length} rated rapid games</span><span className={change >= 0 ? "text-[#C6FF32]" : "text-red-300"}>{change >= 0 ? "+" : ""}{change} rating</span></div>
    <svg viewBox="0 0 300 84" className="mt-2 w-full" aria-label="Rating trend for imported rapid games" role="img">
      {[12,42,72].map(y => <line key={y} x1="12" x2="288" y1={y} y2={y} stroke="currentColor" className="text-white/10" />)}
      <polyline points={points} fill="none" stroke="#C6FF32" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
    <div className="flex justify-between text-[11px] text-white/40"><span>{data[0].rating}</span><span>{data[data.length - 1].rating}</span></div>
  </div>;
}

export function ChessIntelligencePanel() {
  const [data, setData] = useState<ChessDashboard | null>(null);
  const [busy, setBusy] = useState<"load" | "sync" | "analysis" | "game" | null>("load");
  const [message, setMessage] = useState("");
  const [bad, setBad] = useState(false);
  const [showPositions, setShowPositions] = useState(false);
  const [selectedGame,setSelectedGame]=useState("");
  const [displayCount,setDisplayCount]=useState(5);
  useEffect(()=>{if(selectedGame)document.getElementById("chess-game-review")?.scrollIntoView({behavior:"smooth",block:"start"});},[selectedGame]);
  useEffect(() => {
    let mounted = true;
    getChessDashboard().then(value => { if (mounted) setData(value); }).catch(error => {
      if (mounted) { setMessage(error instanceof Error ? error.message : "Unable to load chess data."); setBad(true); }
    }).finally(() => { if (mounted) setBusy(null); });
    return () => { mounted = false; };
  }, []);
  async function run(action: "load" | "sync" | "analysis" | "game", gameUrl?:string) {
    setBusy(action); setMessage(""); setBad(false);
    try {
      if (action === "load") setData(await getChessDashboard());
      else {
        const response = await (action === "sync" ? syncChess() : action === "game" && gameUrl ? analyzeChessGame(gameUrl) : analyzeChess());
        setData(response.dashboard);
        setBad(response.status === "error" || response.status === "partial");
        setMessage(response.reason || (action === "sync" ? `${response.created ?? 0} new · ${response.updated ?? 0} refreshed.` : "Completed game reviewed."));
      }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Chess request failed."); setBad(true); }
    finally { setBusy(null); }
  }
  const selected=data?.recent.find(g=>g.url===selectedGame);
  const rating = data?.ratings.rapid?.rating;
  const actionBusy = !!busy || data?.state === "sync" || data?.state === "analysis";
  const waiting = !!data && [data.retryAt, data.nextSyncAllowedAt].some(v => v && new Date(v).getTime() > Date.now());
  return <section className="mt-5 space-y-4 rounded-2xl border border-[#C6FF32]/20 bg-[#C6FF32]/[0.035] p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="flex items-center gap-2 text-xs font-medium text-[#C6FF32]"><Brain className="h-4 w-4" /> Chess Intelligence</p>
        <h3 className="mt-1 text-lg font-semibold text-white">Your path to {data?.targetRapid ?? 1600}</h3>
        <a href={"https://www.chess.com/member/" + encodeURIComponent(data?.username ?? "aakashvatsal")} target="_blank" rel="noreferrer" className="text-xs text-white/50">Chess.com · {data?.username ?? "aakashvatsal"} <ArrowUpRight className="inline h-3 w-3" /></a>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={actionBusy || waiting} onClick={() => void run("sync")} className="rounded-lg bg-[#C6FF32] px-3 py-2 text-xs font-semibold text-black disabled:opacity-40"><RefreshCw className={"mr-1 inline h-3.5 w-3.5 " + (busy === "sync" ? "animate-spin" : "")}/>{busy === "sync" ? "Syncing…" : "Sync games"}</button>
        <button type="button" disabled={!!busy} onClick={() => void run("load")} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70 disabled:opacity-40">{busy === "load" ? "Loading…" : "Refresh"}</button>
      </div>
    </div>
    <p className="text-[11px] text-white/45">Last sync: {date(data?.syncedAt)} {data?.autoSyncEnabled === false ? "· automatic sync disabled." : "· automatic at 8:15 AM and 8:15 PM IST."}</p>
    {message && <p role="status" className={"rounded-lg p-2 text-xs " + (bad ? "bg-red-400/10 text-red-200" : "bg-white/5 text-white/70")}>{message}</p>}
    {data?.error && <p role="alert" className="text-xs text-red-200">{data.error}{data.retryAt && " Retry after " + date(data.retryAt) + "."}</p>}
    {data?.state === "sync" || data?.state === "analysis" ? <p className="text-xs text-[#C6FF32]">Background {data.state === "sync" ? "sync" : "review"} in progress. Refresh to check status.</p> : null}
    {data && !data.syncedAt && !data.importedGames ? <p className="rounded-xl border border-white/10 p-3 text-sm text-white/55">Sync your public Chess.com history to unlock real performance insights. No password or API key needed.</p> : null}
    {data && (data.syncedAt || data.importedGames > 0) && <>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/10 p-3">
          <p className="text-xs text-white/50">Rapid rating</p>
          <p className="mt-1 text-2xl font-semibold text-white">{fmt(rating)}</p>
          <p className="text-[11px] text-white/50">{rating == null ? "No rapid rating" : rating >= data.targetRapid ? "Target reached" : `${data.targetRapid - rating} points to target`}</p>
        </div>
        <div className="rounded-xl border border-white/10 p-3">
          <p className="text-xs text-white/50">Games · 90 days</p>
          <p className="mt-1 text-2xl font-semibold text-white">{data.importedGames}</p>
          <p className="text-[11px] text-white/50">{data.reviewedGames} engine reviews in rapid sample</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/55">
        {["blitz", "bullet", "daily"].map(kind => <span key={kind} className="capitalize">{kind}: <b className="text-white/80">{fmt(data.ratings[kind]?.rating)}</b></span>)}
      </div>
      <RatingTrend data={data.trend} />
      <div>
        <p className="mb-2 text-xs font-semibold text-white/70">Rated rapid · last {data.overall.total} games · score (draw = half)</p>
        <div className="grid grid-cols-3 gap-2"><Score label="Overall" data={data.overall} /><Score label="White" data={data.white} /><Score label="Black" data={data.black} /></div>
      </div>
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-white"><Target className="h-4 w-4 text-[#C6FF32]" /> Your next improvement</p>
        {data.advice.map(a => <div key={a.title} className="rounded-xl border border-white/10 p-3"><p className="text-sm font-medium text-white">{a.title}</p><p className="mt-1 text-xs leading-5 text-white/55">{a.reason}</p><p className="mt-2 text-xs leading-5 text-[#DFFF87]">{a.exercise}</p></div>)}
      </div>
      <div className="rounded-xl border border-white/10 p-3">
        <p className="text-sm font-semibold text-white">Next 30-minute practice</p>
        {data.plan.map(p => <div key={p.task} className="mt-2 flex gap-2 text-xs leading-5 text-white/65"><b className="w-12 shrink-0 text-[#C6FF32]">{p.minutes}m</b><span>{p.task}</span></div>)}
        <p className="mt-2 text-[11px] text-white/40">Use your existing hobby timer to log completed practice.</p>
      </div>
      {data.openingStats.length > 0 && <div>
        <p className="mb-2 text-sm font-semibold text-white">Opening performance</p>
        {data.openingStats.slice(0, 5).map(opening => <div key={opening.name} className="flex justify-between gap-3 border-b border-white/10 py-2 text-xs"><span className="text-white/65">{opening.name}</span><span className="shrink-0 text-white">{opening.score}% · {opening.total}g</span></div>)}
      </div>}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-white"><TrendingUp className="h-4 w-4 text-[#C6FF32]" /> Completed-game review</p>
          <button type="button" disabled={!data.engineEnabled || actionBusy || !data.pendingReviews} onClick={() => void run("analysis")} className="rounded-lg border border-[#C6FF32]/30 px-3 py-2 text-xs text-[#C6FF32] disabled:opacity-40">{busy === "analysis" ? "Reviewing…" : "Analyze next game"}</button>
        </div>
        <p className="text-xs text-white/50">{data.engineEnabled ? `${data.pendingReviews} eligible games awaiting review.` : "Stockfish is not configured on the server. Game-result coaching still works."} Post-game only.</p>
        {data.analysisError && <p role="alert" className="text-xs text-red-200">{data.analysisError}</p>}
        {data.criticalPositions.length > 0 && <button type="button" onClick={() => setShowPositions(v => !v)} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/80">{showPositions ? "Hide" : "Practice"} {data.criticalPositions.length} critical positions</button>}
        {showPositions && data.criticalPositions.map(p => <Position key={p.url + p.move} position={p} />)}
      </div>
      {data.recent.length > 0 && <div className="space-y-1">
        <p className="mb-2 text-sm font-semibold text-white">Recent completed games</p>
        {data.recent.slice(0,20).map(g=><button key={g.url} type="button" onClick={()=>{setSelectedGame(g.url);setDisplayCount(5);}} className={"w-full flex items-start justify-between gap-2 rounded-xl border p-3 text-left "+(selectedGame===g.url?"border-[#C6FF32]/35 bg-[#C6FF32]/5":"border-white/10 hover:bg-white/5")}><div className="min-w-0"><p className="truncate font-medium text-white">vs {g.opponent}</p><p className="mt-1 text-xs capitalize text-white/45">{g.color} · {g.timeClass} · {g.rated?"rated":"unrated"} · {date(g.endedAt)}</p>{g.opening&&<p className="text-xs text-white/50">{g.opening}</p>}{g.analysis&&<p className="mt-2 text-xs text-white/70"><b className="text-red-300">{g.analysis.blunders} blunders</b> · <b className="text-amber-300">{g.analysis.mistakes} mistakes</b> · {g.analysis.reviewedMoves} moves reviewed</p>}</div><div className="shrink-0 text-right"><p className={"text-sm font-semibold capitalize "+(g.result==="win"?"text-[#C6FF32]":g.result==="loss"?"text-red-300":"text-white/60")}>{g.result}</p><p className="mt-1 text-xs text-white/50">{fmt(g.rating)}</p><p className="mt-2 text-xs text-[#C6FF32]">Open review →</p></div></button>)}
        {selected&&<section id="chess-game-review" className="mt-4 scroll-mt-24 space-y-3 rounded-2xl border border-white/10 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-semibold text-white">Game review · vs {selected.opponent}</h4><p className="mt-1 text-xs text-white/50">{date(selected.endedAt)} · {selected.color} · {selected.result}</p></div><a href={selected.url} target="_blank" rel="noreferrer" className="text-xs text-white/50">View original game <ArrowUpRight className="inline h-3 w-3"/></a></div>
        {selected.analysisFailure&&<p className="text-xs text-amber-300">{selected.analysisFailure}</p>}
        <button className="rounded-xl bg-[#C6FF32] px-3 py-2 text-sm font-semibold text-black disabled:opacity-40" disabled={actionBusy||!data.engineEnabled||selected.timeClass!=="rapid"||!selected.rated} onClick={()=>void run("game",selected.url)}>{busy==="game"?"Analyzing completed game…":selected.analysis?"Re-analyze with explanations":"Analyze this game"}</button>
        {selected.analysis&&!selected.analysis.version&&<p className="text-sm text-amber-200">This game has an older summary. Re-analyze it to see all critical positions, explanations and engine lines.</p>}
        {selected.analysis?.positions?.slice(0,displayCount).map(p=><Position key={selected.url+p.move} position={{...p,url:selected.url,color:selected.color,opponent:selected.opponent}}/>)}
        {selected.analysis&&selected.analysis.positions?.length===0&&<p className="text-sm text-white/60">No mistakes or blunders met the review threshold in the sampled moves.</p>}
        {!!selected.analysis?.positions&&selected.analysis.positions.length>displayCount&&<button className="rounded-xl border border-white/15 px-3 py-2 text-sm text-white/80" onClick={()=>setDisplayCount(n=>n+5)}>Show more critical positions ({selected.analysis.positions.length-displayCount} left)</button>}
        {!selected.analysis&&<p className="text-sm text-white/55">Analyze this completed rated rapid game to see the mistakes and better sequences inside HSAKAA.</p>}</section>}
      </div>}
    </>}
  </section>;
}
