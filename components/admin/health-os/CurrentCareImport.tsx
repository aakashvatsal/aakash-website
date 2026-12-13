"use client";
import { useState } from "react";
import { createProduct, getAllEditableProducts } from "@/lib/api/health-extended";
import { createHealthOwnerUpdate } from "@/lib/api/health-planner";
import type { PersonalProduct, ProductPayload } from "@/types/health-extended";

// Import the owner-provided setup locally. Personal health details are not bundled with public client JavaScript.
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
const matched=(p:ProductPayload, existing:PersonalProduct[])=>existing.some(e=>normalize(e.name)===normalize(p.name)||normalize(`${e.brand??""} ${e.name}`)===normalize(p.name));
export function CurrentCareImport({products,onSaved}:{products:PersonalProduct[];onSaved:()=>Promise<void>}) {
  const [open,setOpen]=useState(false); const [selected,setSelected]=useState<string[]>([]); const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
  const [preset,setPreset]=useState<ProductPayload[]>([]); const [context,setContext]=useState("");
  async function loadFile(file:File|undefined){
    if(!file)return;setMessage("");setSelected([]);setPreset([]);setContext("");
    try{if(file.size>128*1024)throw new Error("Setup file is too large.");const data=JSON.parse(await file.text());if(data.version!==1||!Array.isArray(data.products)||data.products.length>50)throw new Error("Invalid care setup file.");
      const rows:ProductPayload[]=data.products.map((p:Record<string,unknown>)=>{if(typeof p.name!=="string"||!p.name.trim()||p.name.length>200||!["skincare","haircare","personal_care"].includes(String(p.category)))throw new Error("Invalid care product.");return {name:p.name.trim(),category:p.category as ProductPayload["category"],brand:typeof p.brand==="string"?p.brand:undefined,variant:typeof p.variant==="string"?p.variant:undefined,subCategory:typeof p.subCategory==="string"?p.subCategory:undefined,ingredients:Array.isArray(p.ingredients)?p.ingredients.filter((v):v is string=>typeof v==="string"):undefined,notes:typeof p.notes==="string"?p.notes:undefined};});
      setPreset(rows);setContext(typeof data.skinContext==="string"?data.skinContext.slice(0,4000):"");setOpen(true);
    }catch(e){setMessage(e instanceof Error?e.message:"Unable to open care setup.");}
  }
  async function importSelected(){
    setBusy(true);setMessage("");let added=0;
    try {const current=await getAllEditableProducts();for(const p of preset){if(!selected.includes(p.name)||matched(p,current))continue;const saved=await createProduct({...p,status:"in_use",productType:"consumable"});current.push(saved);added++;}setSelected([]);setMessage(`${added} products added. Existing records left unchanged.`);}
    catch(e){setMessage(`${added} products added before an error: ${e instanceof Error?e.message:"Unable to import"}. Refresh before retrying.`);}
    finally{try{await onSaved();}catch{setMessage(m=>m+" Inventory refresh failed; reload the page.");}setBusy(false);}
  }
  async function saveContext(){setBusy(true);setMessage("");try{await createHealthOwnerUpdate("skincare",context.trim(),false);setMessage("Skin goals and current feedback saved. Future planning will use this update.");}catch(e){setMessage(e instanceof Error?e.message:"Unable to save context.");}finally{setBusy(false);}}
  return <section className="rounded-[20px] border border-[#C6FF32]/20 p-4"><h3 className="font-black">Your current care products</h3><p className="mt-1 text-sm text-white/50">Load your private care-setup JSON once, then review possible duplicates and select only products you still own. Unknown formulations remain unconfirmed.</p><label className="mt-3 block text-sm text-white/60">Load care setup file<input type="file" accept="application/json,.json" disabled={busy} className="mt-2 block text-sm" onChange={e=>loadFile(e.target.files?.[0])}/></label>{preset.length?<button type="button" className="mt-3 rounded-xl border border-white/10 px-4 py-2 text-sm font-bold" onClick={()=>setOpen(v=>!v)}>{open?"Close setup":`Review my ${preset.length} products`}</button>:null}{open?<div className="mt-3 space-y-3"><div className="grid gap-2 md:grid-cols-2">{preset.map(p=>{const exists=matched(p,products);return <label key={p.name} className="flex items-start gap-2 rounded-xl border border-white/10 p-3 text-sm"><input type="checkbox" disabled={busy||exists} checked={exists||selected.includes(p.name)} onChange={e=>setSelected(old=>e.target.checked?[...old,p.name]:old.filter(n=>n!==p.name))}/><span>{p.name}<span className="block text-xs text-white/40">{exists?"Existing name found — not overwritten":p.subCategory}</span></span></label>;})}</div><button type="button" disabled={busy} onClick={()=>setSelected(preset.filter(p=>!matched(p,products)).map(p=>p.name))} className="mr-2 rounded-xl border border-white/10 px-3 py-2 text-sm">Select missing</button><button type="button" disabled={busy||!selected.length} onClick={importSelected} className="rounded-xl bg-[#C6FF32] px-3 py-2 text-sm font-black text-black disabled:opacity-40">Add selected ({selected.length})</button><label className="block text-sm text-white/60">Skin goals and current feedback<textarea value={context} onChange={e=>setContext(e.target.value)} rows={4} className="mt-1 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white"/></label><button type="button" disabled={busy||!context.trim()} onClick={saveContext} className="rounded-xl border border-white/10 px-3 py-2 text-sm">Save skin goals & feedback</button></div>:null}{message?<p role="status" className="mt-3 text-sm text-white/65">{message}</p>:null}</section>;
}
