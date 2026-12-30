"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { studioRequest, type LifeCalendar, type LifeCalendarEvent, type LifeEventKind, type TravelCategory, type TravelCompanion, type TravelStay } from "@/lib/api/media-studio";

import { TravelPlannerFields, groupLabel, permissionLabel } from "./TravelPlannerFields";

type Draft = {title:string;kind:LifeEventKind;startDate:string;endDate:string;category:TravelCategory;destination:string;notes:string;publicTheme:string;contentMode:'theme'|'private';replaces?:string;companions?:TravelCompanion[];stays:TravelStay[]};
const dateToday=()=>new Date(Date.now()+330*60_000).toISOString().slice(0,10);
const blank=(date:string):Draft=>({title:"",kind:"travel",startDate:date,endDate:date,category:"leisure",destination:"",notes:"",publicTheme:"",contentMode:"theme",stays:[]});
const categories:TravelCategory[]=["business","leisure","romantic","family","adventure","other"];
const label=(x:string)=>x.charAt(0).toUpperCase()+x.slice(1);
const field="w-full rounded-lg border border-white/15 bg-[#171a21] px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6FF32]";
const secondary="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10 disabled:opacity-40";
const formatDate=(date:string)=>new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
const dateRange=(month:string)=>{
  const [year,m]=month.split("-").map(Number);
  const last=new Date(Date.UTC(year,m,0)).toISOString().slice(0,10);
  return {from:month+"-01",to:last};
};
const monthShift=(month:string,offset:number)=>{const [year,m]=month.split("-").map(Number);return new Date(Date.UTC(year,m-1+offset,1)).toISOString().slice(0,7);};

export function MediaLifeCalendar({onChanged,disabled=false,today:todayProp}:{onChanged:()=>void;disabled?:boolean;today?:string}){
  const today=todayProp??dateToday();
  const [month,setMonth]=useState(today.slice(0,7));
  const [range,setRange]=useState<"month"|"year">("year");
  const [calendar,setCalendar]=useState<LifeCalendar|null>(null);
  const [loading,setLoading]=useState(true);
  const [working,setWorking]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [editing,setEditing]=useState<string|null>(null);
  const [draft,setDraft]=useState<Draft>(()=>blank(today));
  const requestNumber=useRef(0);
  const [filter,setFilter]=useState<"all"|"personal"|"automatic">("all");
  const refresh=useCallback(async()=>{
    const request=++requestNumber.current;
    setLoading(true);setError("");
    const dates=range==="month"?dateRange(month):{from:today,to:new Date(Date.parse(today+"T00:00:00Z")+365*86400000).toISOString().slice(0,10)};
    try{const next=await studioRequest<LifeCalendar>(`studio/life-calendar?from=${dates.from}&to=${dates.to}`);if(request===requestNumber.current)setCalendar(next);}
    catch(e){if(request===requestNumber.current)setError(e instanceof Error?e.message:String(e));}
    finally{if(request===requestNumber.current)setLoading(false);}
  },[month,range,today]);
  useEffect(()=>{void refresh();},[refresh]);
  const reset=()=>{setEditing(null);setDraft(blank(today));};
  const edit=(event:LifeCalendarEvent)=>{
    setEditing(event.source==="personal"?event.id:null);
    setDraft({title:event.title,kind:event.kind,startDate:event.startDate,endDate:event.endDate,category:event.category??"leisure",destination:event.destination??"",notes:event.notes??"",publicTheme:event.publicTheme??"",contentMode:event.contentMode,companions:event.companions,stays:event.stays??[],replaces:event.source==="automatic"?event.id:event.replaces});
    setNotice("");setError("");
  };
  const save=async(e:FormEvent)=>{
    e.preventDefault();setError("");setNotice("");
    if(draft.kind==="travel"&&draft.companions===undefined){setError("Choose who is travelling with you (Solo or one or more groups).");return;}
    setWorking(true);
    try{
      const result=await studioRequest<{id:string;refresh?:{queued:boolean;dates?:string[]}}>(editing?`studio/life-calendar/${editing}`:"studio/life-calendar",editing?"PATCH":"POST",draft);
      setNotice(result.refresh?.queued?"Saved. Refreshing affected unapproved drafts now. Follow progress in the 7-Day Calendar.":"Saved. Future writing follows this calendar; use Complete Missing to refresh any remaining affected drafts.");
      const savedMonth=draft.startDate.slice(0,7);
      const sameView=range==="month"&&month===savedMonth;
      setMonth(savedMonth);setRange("month");reset();if(sameView)await refresh();onChanged();
    }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setWorking(false);}
  };
  const remove=async(event:LifeCalendarEvent)=>{
    if(!window.confirm(event.replaces?"Reset the date to the automatic calendar?":"Remove this calendar entry?"))return;
    setWorking(true);setError("");setNotice("");
    try{const result=await studioRequest<{id:string;refresh?:{queued:boolean}}>(`studio/life-calendar/${event.id}`,"DELETE");if(editing===event.id)reset();setNotice(result.refresh?.queued?"Calendar updated. Refreshing affected drafts.":"Calendar updated.");await refresh();onChanged();}
    catch(e){setError(e instanceof Error?e.message:String(e));}finally{setWorking(false);}
  };
  const locked=disabled||working;
  const visible=(calendar?.events??[]).filter(e=>filter==="all"||e.source===filter);
  return <section className="space-y-4">
    <header className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <h2 className="text-xl font-black">Life &amp; occasions calendar</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-white/65">Festivals and your personal plans guide every new daily content plan. When travel is theme-enabled, most eligible slots become Travel Diary content researched around your approved stay locations. Pets and companions appear only with permission. Private trips adjust availability only. Existing unapproved affected drafts refresh automatically; approved and production-linked work stays protected.</p>
      <p className="mt-2 text-xs text-white/50">Fixed dates recur yearly. Movable festivals are preloaded through {calendar?.movableCalendarYear??2027} using the India/Maharashtra holiday calendars; add or adjust dates for later years and moon-sighting changes.</p>
      {disabled&&<p className="mt-2 text-xs text-amber-200">Writing is running. Editing is available after the job completes.</p>}
    </header>
    {error&&<div role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{error}<button className="ml-3 underline" onClick={()=>void refresh()}>Retry</button></div>}
    {notice&&<p role="status" className="rounded-xl border border-lime-300/30 bg-lime-300/5 p-3 text-sm text-lime-200">{notice}</p>}
    <div className="grid gap-4 xl:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.4fr)]">
      <form onSubmit={save} className="h-fit space-y-4 rounded-2xl border border-white/10 bg-white/[0.025] p-5">
        <div className="flex items-center justify-between"><h3 className="font-bold">{editing||draft.replaces?"Edit calendar entry":"Add a calendar entry"}</h3>{(editing||draft.replaces)&&<button type="button" onClick={reset} className={secondary}>Cancel</button>}</div>
        <fieldset disabled={locked} className="space-y-3 disabled:opacity-60">
          <label className="block space-y-1 text-xs font-semibold text-white/75">Type<select value={draft.kind} disabled={!!draft.replaces} className={field} onChange={e=>{const kind=e.target.value as LifeEventKind;setDraft(d=>({...d,kind,contentMode:kind==="holiday"?"private":"theme"}));}}><option value="travel">Travel</option><option value="holiday">Personal holiday / time off</option><option value="occasion">Festival / important date</option></select></label>
          <label className="block space-y-1 text-xs font-semibold text-white/75">Name<input required maxLength={120} value={draft.title} onChange={e=>setDraft(d=>({...d,title:e.target.value}))} className={field} placeholder={draft.kind==="travel"?"e.g. Business trip to Singapore":draft.kind==="holiday"?"e.g. Annual break":"e.g. Family celebration / festival"}/></label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs font-semibold text-white/75">Start date<input required type="date" className={field} value={draft.startDate} onChange={e=>setDraft(d=>({...d,startDate:e.target.value,endDate:d.endDate<e.target.value?e.target.value:d.endDate}))}/></label>
            <label className="block space-y-1 text-xs font-semibold text-white/75">End date<input required type="date" min={draft.startDate} className={field} value={draft.endDate} onChange={e=>setDraft(d=>({...d,endDate:e.target.value}))}/></label>
          </div>
          {draft.kind==="travel"&&<>
            <label className="block space-y-1 text-xs font-semibold text-white/75">Travel category<select value={draft.category} onChange={e=>setDraft(d=>({...d,category:e.target.value as TravelCategory}))} className={field}>{categories.map(c=><option key={c} value={c}>{label(c)}</option>)}</select></label>
            <label className="block space-y-1 text-xs font-semibold text-white/75">Private trip summary (optional)<input maxLength={160} value={draft.destination} onChange={e=>setDraft(d=>({...d,destination:e.target.value}))} className={field} placeholder="e.g. Sikkim road trip"/></label>
            <TravelPlannerFields companions={draft.companions} stays={draft.stays} startDate={draft.startDate} endDate={draft.endDate} privateTrip={draft.contentMode==="private"} onCompanions={companions=>setDraft(d=>({...d,companions}))} onStays={stays=>setDraft(d=>({...d,stays}))}/>
          </>}
          <label className="block space-y-1 text-xs font-semibold text-white/75">Private notes (optional)<textarea maxLength={1000} value={draft.notes} onChange={e=>setDraft(d=>({...d,notes:e.target.value}))} className={field} rows={3} placeholder="Itinerary, reminders, plans…"/></label>
          <label className="block space-y-1 text-xs font-semibold text-white/75">Media use<select value={draft.contentMode} onChange={e=>setDraft(d=>({...d,contentMode:e.target.value as Draft["contentMode"]}))} className={field}><option value="theme">{draft.kind==="travel"?"Travel-first content":"Use as a content theme"}</option><option value="private">{draft.kind==="occasion"?"Exclude from content":"Private · adjust workload only"}</option></select></label>
          {draft.kind!=="occasion"&&draft.contentMode==="theme"&&<label className="block space-y-1 text-xs font-semibold text-white/75">Optional public content angle<input className={field} maxLength={240} value={draft.publicTheme} onChange={e=>setDraft(d=>({...d,publicTheme:e.target.value}))} placeholder="e.g. Mountain scenery, remote work, local food"/><span className="block text-xs font-normal text-white/50">Only enter ideas you want the AI to use in public-facing drafts, not personal itinerary details.</span></label>}
          <p className="text-xs leading-5 text-white/55">{draft.kind==="occasion"?"A theme-enabled occasion shares its name and date with the writer. Use private for personal or confidential occasions.":"Only approved public locations, permitted companion groups and content themes inform writing. Accommodation, trip name, private notes and unapproved groups stay private. Share place-specific content after leaving; no real-time itinerary."}</p>
          <button type="submit" disabled={locked} className="w-full rounded-xl bg-[#C6FF32] px-4 py-3 font-bold text-black disabled:opacity-40">{working?"Saving…":editing||draft.replaces?"Save changes":"Add to calendar"}</button>
        </fieldset>
      </form>
      <div className="space-y-3 rounded-2xl border border-white/10 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold">{range==="year"?"Upcoming 12 months":"Monthly calendar"}</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={()=>setRange(range==="year"?"month":"year")}>{range==="year"?"Browse by month":"Next 12 months"}</button>
            <select aria-label="Filter calendar entries" value={filter} onChange={e=>setFilter(e.target.value as typeof filter)} className="rounded-lg border border-white/15 bg-[#171a21] px-2 text-xs text-white"><option value="all">All entries</option><option value="personal">My entries</option><option value="automatic">Automatic dates</option></select>
          </div>
        </div>
        {range==="month"&&<div className="flex items-center gap-2">
          <button type="button" className={secondary} aria-label="Previous month" onClick={()=>setMonth(m=>monthShift(m,-1))}>←</button>
          <input type="month" aria-label="Calendar month" value={month} onChange={e=>{if(e.target.value)setMonth(e.target.value);}} className={field}/>
          <button type="button" className={secondary} aria-label="Next month" onClick={()=>setMonth(m=>monthShift(m,1))}>→</button>
        </div>}
        {loading?<p role="status" className="py-4 text-sm text-white/55">Loading calendar…</p>:visible.length===0?<p className="py-4 text-sm text-white/55">No entries in this view. Add a personal plan or change the date range.</p>:<ul className="max-h-[720px] space-y-2 overflow-y-auto pr-1">
          {visible.map(event=><li key={event.id} className="rounded-xl border border-white/10 bg-white/[0.025] p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-white/50">{formatDate(event.startDate)}{event.endDate!==event.startDate?` – ${formatDate(event.endDate)}`:""}</p>
                <div className="mt-1 break-words font-bold">{event.title}</div>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-full border border-white/15 px-2 py-0.5 text-white/65">{event.kind==="travel"?label(event.category??"other")+" travel":event.kind==="holiday"?"Personal holiday":event.source==="automatic"?"Automatic occasion":"Custom occasion"}</span>
                  <span className={`rounded-full px-2 py-0.5 ${event.contentMode==="theme"?"bg-lime-300/10 text-lime-200":"bg-white/10 text-white/60"}`}>{event.contentMode==="theme"?"Content theme":"Private"}</span>
                  {event.tentative&&<span className="rounded-full bg-amber-400/10 px-2 py-0.5 text-amber-200">Tentative</span>}
                </div>
                {event.kind==="travel"&&<div className="mt-2 space-y-1 text-xs text-white/65">
                  <p>{event.totalPeople===undefined?"Companions not configured":`${event.totalPeople} people including you`}{event.companions?.find(c=>c.kind==="pets")?` · ${event.companions.find(c=>c.kind==="pets")!.count} pets`:""}</p>
                  {event.companions?.map(c=><p key={c.kind}>{groupLabel(c.kind)} · {c.count} · {permissionLabel(c.media)}</p>)}
                  {event.stays?.map((stay,i)=><p key={i} className="break-words">{[stay.publicPlace,stay.city,stay.region,stay.country].filter(Boolean).join(", ")} · {formatDate(stay.startDate)} – {formatDate(stay.endDate)} · {event.contentMode==="theme"&&stay.researchAllowed?"Research enabled":"Private"}</p>)}
                </div>}
                {event.destination&&<p className="mt-2 break-words text-xs text-white/60">Private destination: {event.destination}</p>}
                {event.publicTheme&&event.contentMode==="theme"&&<p className="mt-1 break-words text-xs text-lime-200">Content angle: {event.publicTheme}</p>}
                {event.notes&&<p className="mt-1 whitespace-pre-wrap break-words text-xs text-white/55">{event.notes}</p>}
                {event.sourceUrl&&<a target="_blank" rel="noreferrer" href={event.sourceUrl} className="mt-2 inline-block text-xs text-white/55 underline">Calendar source</a>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={locked} className={secondary} onClick={()=>edit(event)}>{event.source==="automatic"?"Adjust":"Edit"}</button>
                {event.source==="personal"&&<button type="button" disabled={locked} className={secondary} onClick={()=>void remove(event)}>{event.replaces?"Reset":"Delete"}</button>}
              </div>
            </div>
          </li>)}
        </ul>}
      </div>
    </div>
  </section>;
}
