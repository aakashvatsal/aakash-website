"use client";

import type { TravelCompanion, TravelCompanionKind, TravelStay, TravelMediaPermission } from "@/lib/api/media-studio";

const groups: {kind:TravelCompanionKind;label:string}[]=[
  {kind:"partner",label:"Partner"},{kind:"friends",label:"Friends"},{kind:"family",label:"Family"},
  {kind:"colleagues",label:"Colleagues"},{kind:"other",label:"Others"},{kind:"pets",label:"Pets"},
];
export const groupLabel=(kind:TravelCompanionKind)=>groups.find(g=>g.kind===kind)?.label??kind;
export const permissionLabel=(permission:TravelMediaPermission)=>permission==="consented"?"May feature":permission==="anonymous"?"Anonymous only":"Keep private";
const field="w-full rounded-lg border border-white/15 bg-[#171a21] px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6FF32]";
const secondary="rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10 disabled:opacity-40";
type Props={companions?:TravelCompanion[];stays:TravelStay[];startDate:string;endDate:string;privateTrip:boolean;onCompanions:(value:TravelCompanion[])=>void;onStays:(value:TravelStay[])=>void};
export function TravelPlannerFields({companions,stays,startDate,endDate,privateTrip,onCompanions,onStays}:Props){
  const selected=companions??[];
  const people=1+selected.reduce((total,c)=>total+(c.kind==="pets"?0:c.count),0);
  const pets=selected.find(c=>c.kind==="pets")?.count??0;
  const updateGroup=(kind:TravelCompanionKind,patch:Partial<TravelCompanion>)=>onCompanions(selected.map(c=>c.kind===kind?{...c,...patch}:c));
  const updateStay=(index:number,patch:Partial<TravelStay>)=>onStays(stays.map((stay,i)=>i===index?{...stay,...patch}:stay));
  return <div className="space-y-4">
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/10 p-3">
      <div><h4 className="font-bold text-sm">Who are you travelling with?</h4><p className="mt-1 text-xs text-white/55">Choose all that apply. Set the count and media permission for each group.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={companions!==undefined&&selected.length===0} onClick={()=>onCompanions([])} className={companions!==undefined&&selected.length===0?"rounded-lg border border-lime-300 bg-lime-300/10 px-3 py-2 text-xs font-bold text-lime-200":secondary}>Solo</button>
        {groups.map(g=>{const checked=selected.some(c=>c.kind===g.kind);return <button type="button" key={g.kind} aria-pressed={checked} onClick={()=>onCompanions(checked?selected.filter(c=>c.kind!==g.kind):[...selected,{kind:g.kind,count:1,media:"private"}])} className={checked?"rounded-lg border border-lime-300 bg-lime-300/10 px-3 py-2 text-xs font-bold text-lime-200":secondary}>{checked?"✓ ":""}{g.label}</button>;})}
      </div>
      {companions===undefined?<p className="text-xs text-amber-200">Choose Solo or a companion group.</p>:<div className="rounded-lg bg-white/5 p-3 text-sm"><span className="font-black text-lime-200">{people} {people===1?"person":"people"}</span><span className="text-white/60"> including you{pets? ` · ${pets} ${pets===1?"pet":"pets"}`:""}</span></div>}
      {selected.map(c=><div key={c.kind} className="space-y-2 rounded-lg border border-white/10 p-3">
        <h5 className="text-sm font-semibold">{groupLabel(c.kind)}</h5>
        <div className="grid gap-2 sm:grid-cols-[90px_minmax(0,1fr)]">
          <label className="text-xs text-white/65">Number<input type="number" required min={1} max={100} step={1} className={field} value={Number.isFinite(c.count)?c.count:""} onChange={e=>updateGroup(c.kind,{count:e.target.valueAsNumber})}/></label>
          <label className="text-xs text-white/65">Media permission<select className={field} value={c.media} onChange={e=>updateGroup(c.kind,{media:e.target.value as TravelMediaPermission})}><option value="private">No — keep private</option><option value="anonymous">Mention only — no identity</option><option value="consented">Yes — may appear with consent</option></select></label>
        </div>
        <p className="text-xs text-white/50">{c.media==="private"?"Do not mention or feature this group.":c.media==="anonymous"?"Generic mention only; no face, voice, names or tags.":"Only feature individuals who agree before recording or sharing. If anyone has not agreed, use a solo alternative."}</p>
      </div>)}
    </section>
    <section className="space-y-3 rounded-xl border border-white/10 bg-black/10 p-3">
      <div><h4 className="font-bold text-sm">Where will you stay?</h4><p className="mt-1 text-xs text-white/55">Add each city with its dates. Media Studio researches public attractions, culture, food and local stories for the matching days.</p></div>
      {stays.map((stay,index)=><div key={index} className="space-y-3 rounded-lg border border-white/15 p-3">
        <div className="flex items-center justify-between gap-2"><h5 className="text-sm font-semibold">{stay.city||"New stay"}</h5><button type="button" className={secondary} onClick={()=>onStays(stays.filter((_,i)=>i!==index))}>Remove</button></div>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-xs text-white/65">City / town<input required maxLength={100} className={field} value={stay.city} onChange={e=>updateStay(index,{city:e.target.value})} placeholder="e.g. Gangtok"/></label>
          <label className="text-xs text-white/65">State / region<input maxLength={100} className={field} value={stay.region} onChange={e=>updateStay(index,{region:e.target.value})} placeholder="e.g. Sikkim"/></label>
          <label className="text-xs text-white/65 sm:col-span-2">Country<input required maxLength={100} className={field} value={stay.country} onChange={e=>updateStay(index,{country:e.target.value})} placeholder="e.g. India"/></label>
          <label className="text-xs text-white/65">From<input required type="date" min={startDate} max={endDate} className={field} value={stay.startDate} onChange={e=>updateStay(index,{startDate:e.target.value,endDate:stay.endDate<e.target.value?e.target.value:stay.endDate})}/></label>
          <label className="text-xs text-white/65">Until<input required type="date" min={stay.startDate} max={endDate} className={field} value={stay.endDate} onChange={e=>updateStay(index,{endDate:e.target.value})}/></label>
        </div>
        <label className="block text-xs text-white/65">Public landmark / area (optional)<input maxLength={140} className={field} value={stay.publicPlace} onChange={e=>updateStay(index,{publicPlace:e.target.value})} placeholder="e.g. MG Marg"/></label>
        <label className="block text-xs text-white/65">Hotel / accommodation (private, optional)<input maxLength={200} className={field} value={stay.lodging} onChange={e=>updateStay(index,{lodging:e.target.value})} placeholder="Never sent to research or writing"/></label>
        <label className="flex items-start gap-2 text-xs text-white/75"><input type="checkbox" className="mt-0.5 accent-lime-300" checked={stay.researchAllowed} onChange={e=>updateStay(index,{researchAllowed:e.target.checked})}/> Use this city and public place for content research and public draft ideas.</label>
      </div>)}
      <button type="button" disabled={stays.length>=12} className={secondary} onClick={()=>onStays([...stays,{city:"",region:"",country:"",publicPlace:"",lodging:"",startDate,endDate,researchAllowed:true}])}>+ Add stay location</button>
      {!stays.length&&<p className="text-xs text-white/50">Without locations, travel writing stays general. Add a city for researched local ideas.</p>}
      {privateTrip&&<p className="text-xs text-amber-200">This trip is private; location research and companion media permissions will not be used for writing.</p>}
    </section>
  </div>;
}
