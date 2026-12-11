"use client";
import {useCallback,useEffect,useState} from "react";
import {operationsApi} from "./CorporateOperations";

type Brand="8lete"|"frayto";
type Money={currency:string;receivedMinor:string;refundedMinor:string;netMinor:string};
type Totals={leads:number;qualified:number;won:number;revenue:Money[]};
type Delivery=Totals&{deliveryId:string;campaignId:string;channel:string;title:string};
type Report={configured:boolean;model:string;events:number;total:Totals;matched:Totals;unattributed:Totals;pending:Totals;deliveries:Delivery[];campaigns:(Totals&{campaignId:string})[];channels:(Totals&{channel:string})[];campaignNames:Record<string,string>;recent:{type:string;occurredAt:string;receivedAt:string;match?:string;currency?:string;amountMinor?:number}[]};
const panel="rounded-2xl border border-white/10 bg-white/[0.025] p-5 space-y-4";
const btn="rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/10 disabled:opacity-40";
function amount(minor:string,currency:string){
  const negative=minor.startsWith("-"),digits=minor.replace(/^-/,"").padStart(3,"0");
  return `${currency} ${negative?"-":""}${digits.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,",")}.${digits.slice(-2)}`;
}
function Counts({value}:{value:Totals}){
  return <div className="grid grid-cols-3 gap-3">{([["Leads",value.leads],["Qualified",value.qualified],["Customers won",value.won]] as const).map(([label,n])=><div key={label}><p className="text-xs text-white/55">{label}</p><p className="text-xl font-bold tabular-nums">{n.toLocaleString()}</p></div>)}</div>;
}
function Revenue({value}:{value:Money[]}){
  return value.length?<div className="space-y-2">{value.map(m=><div key={m.currency} className="rounded-xl bg-white/[0.035] p-3"><p className="text-xs text-white/55">Net collected · {m.currency}</p><p className="font-semibold tabular-nums">{amount(m.netMinor,m.currency)}</p><p className="text-xs text-white/55">Received {amount(m.receivedMinor,m.currency)} · Refunded {amount(m.refundedMinor,m.currency)}</p></div>)}</div>:<p className="text-sm text-white/50">No payment or refund events recorded in this group.</p>;
}
function Summary({title,value,description}:{title:string;value:Totals;description:string}){
 return <div className={panel}><h3 className="font-bold">{title}</h3><p className="text-xs text-white/55">{description}</p><Counts value={value}/><Revenue value={value.revenue}/></div>;
}
export default function CorporateAttribution({brand}:{brand:Brand}){
  const [report,setReport]=useState<Report|null>(null),[error,setError]=useState(""),[loading,setLoading]=useState(true);
  const load=useCallback(async(signal?:AbortSignal)=>{
    setLoading(true);setError("");
    try{const data=await operationsApi<Report>(brand,"/attribution","GET",undefined,signal);if(!signal?.aborted)setReport(data);}
    catch(e){if(!signal?.aborted){setReport(null);setError(e instanceof Error?e.message:String(e));}}
    finally{if(!signal?.aborted)setLoading(false);}
  },[brand]);
  useEffect(()=>{const controller=new AbortController();void load(controller.signal);return()=>controller.abort();},[load]);
  const campaignName=(id:string)=>id==="evergreen"?"Evergreen":report?.campaignNames[id]||id;
  return <div className="space-y-5">
    <div className={panel}><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Lead &amp; revenue attribution</h3><p className="text-sm text-white/55">All-time company-reported outcomes, not estimates or social engagement.</p></div><button type="button" className={btn} disabled={loading} onClick={()=>void load()}>Refresh attribution</button></div>
      <p className="text-sm text-white/60">Model: first recorded lead UTM matched to a company distribution record. Later milestones and payments inherit that match. This is association, not proof that marketing caused a sale. Currencies are never combined.</p>
      {report&&<p className="text-sm">{report.configured?"Company intake configured; actual data requires the company backend to send events.":"Company intake not configured. Set the server-side attribution flag and a separate company token."}</p>}
      <code className="block break-all text-xs text-white/65">POST /api/v1/corporate-content/{brand}/attribution/events</code>
      <p className="text-xs text-white/55">Use a backend-to-backend request with x-brand-attribution-token. Never expose the secret in a browser. Capture the four UTM values from a tracked link when the lead is created.</p>
    </div>
    {error&&<p className="text-sm text-amber-200" role="alert">{error}</p>}
    {loading&&<p className="text-sm text-white/55">Loading attribution…</p>}
    {report&&<>{report.events===0&&<div className={panel}><p className="font-semibold">Waiting for company events</p><p className="text-sm text-white/55">No business results have been received. Zero recorded events is not evidence that marketing generated zero leads or revenue.</p></div>}
      <Summary title="All linked lead outcomes" value={report.total} description={`${report.events.toLocaleString()} ledger events received (includes unresolved events). Counts are recorded milestones, not necessarily sequential funnel stages.`}/>
      <div className="grid gap-4 lg:grid-cols-2"><Summary title="Matched marketing outcomes" value={report.matched} description="Lead had a complete UTM tuple matching this brand's stored distribution link."/><Summary title="Unattributed outcomes" value={report.unattributed} description="No complete or matching UTM at lead creation. Not counted as marketing-attributed."/></div>
      <Summary title="Unresolved events" value={report.pending} description="Events without a corresponding lead, or dated earlier than lead creation. Excluded from all linked outcome totals."/>
      <div className={panel}><h3 className="font-bold">By campaign</h3>{report.campaigns.length?report.campaigns.map(c=><div key={c.campaignId} className="space-y-2 border-t border-white/10 pt-3"><p className="font-semibold">{campaignName(c.campaignId)}</p><Counts value={c}/><Revenue value={c.revenue}/></div>):<p className="text-sm text-white/50">No matched campaigns yet.</p>}</div>
      <div className={panel}><h3 className="font-bold">By channel</h3>{report.channels.length?report.channels.map(c=><div key={c.channel} className="space-y-2 border-t border-white/10 pt-3"><p className="font-semibold">{c.channel}</p><Counts value={c}/><Revenue value={c.revenue}/></div>):<p className="text-sm text-white/50">No matched channels yet.</p>}</div>
      <div className={panel}><h3 className="font-bold">By content</h3>{report.deliveries.length?report.deliveries.map(d=><div key={d.deliveryId} className="space-y-2 border-t border-white/10 pt-3"><p className="font-semibold">{d.title}</p><p className="text-xs text-white/55">{d.channel} · {campaignName(d.campaignId)}</p><Counts value={d}/><Revenue value={d.revenue}/></div>):<p className="text-sm text-white/50">No matched content yet.</p>}</div>
      <div className={panel}><h3 className="font-bold">Recent event receipts</h3><p className="text-xs text-white/55">Last 30 receipts. No customer identifiers or contact details are displayed here.</p>{report.recent.length?report.recent.map((e,i)=><div key={`${e.receivedAt}-${i}`} className="flex flex-wrap gap-x-3 gap-y-1 text-sm border-t border-white/10 pt-2"><span>{e.type.replaceAll("_"," ")}</span><span className="text-white/55">{new Date(e.occurredAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</span>{e.match&&<span>{e.match}</span>}{e.currency&&e.amountMinor!==undefined&&<span>{amount(String(e.amountMinor),e.currency)}</span>}</div>):<p className="text-sm text-white/50">No events received.</p>}</div>
    </>}
  </div>;
}
