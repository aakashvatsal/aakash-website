"use client";

import { useMemo, useState } from "react";
import { Archive, Boxes, Heart, PackageCheck, Plus, Trash2, X } from "lucide-react";
import { AdminStatCard } from "@/components/admin/AdminStatCard";
import {
  archiveProduct,
  consumeProduct,
  createProduct,
  getAllEditableProducts,
  deleteProduct,
  setProductStatus,
  restoreProduct,
  toggleProductFavourite,
  updateProduct,
} from "@/lib/api/health-extended";
import type {
  PersonalProduct,
  ProductCategory,
  ProductPayload,
  ProductStatus,
  ProductType,
  ProductUnit,
} from "@/types/health-extended";

import { CurrentCareImport } from "./CurrentCareImport";
type Props = { initialProducts: PersonalProduct[]; scope?: ProductCategory[] };

type FormState = {
  name: string;
  brand: string;
  variant: string;
  subCategory: string;
  ingredients: string;
  purposes: string;
  usageInstructions: string;
  benefitsObserved: string;
  sideEffectsObserved: string;
  category: ProductCategory;
  productType: ProductType;
  status: ProductStatus;
  initialQuantity: string;
  remainingQuantity: string;
  unit: ProductUnit;
  expiresAt: string;
  tags: string;
  notes: string;
};

const inputClass = "min-h-11 w-full rounded-[14px] border border-white/10 bg-[#080b0d] px-3 text-sm text-white outline-none placeholder:text-white/20 focus:border-[#C6FF32]/50";
const categories: ProductCategory[] = ["skincare","haircare","supplement","medicine","fitness","meditation","personal_care","food","electronics","office","content_creation","clothing","footwear","home","other"];
const statuses: ProductStatus[] = ["want_to_buy","ordered","available","in_use","low","finished","expired","discontinued","replaced","not_suitable","lost","damaged"];
const types: ProductType[] = ["consumable","durable","subscription","digital"];
const units: ProductUnit[] = ["ml","litre","gram","kg","tablet","capsule","scoop","serving","piece","pack","bottle","tube","sachet","unit"];

function label(value: string) { return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
function num(value: string) { if (!value.trim()) return undefined; const parsed = Number(value); return Number.isFinite(parsed) ? parsed : undefined; }
function emptyForm(category: ProductCategory = "other"): FormState { return { name:"", brand:"", variant:"", subCategory:"", ingredients:"", purposes:"", usageInstructions:"", benefitsObserved:"", sideEffectsObserved:"", category, productType:"consumable", status:"available", initialQuantity:"", remainingQuantity:"", unit:"unit", expiresAt:"", tags:"", notes:"" }; }

export function ProductsManager({ initialProducts, scope }: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [form, setForm] = useState<FormState>(() => emptyForm(scope?.[0]));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => products.filter(p=>!scope || (!p.isArchived && scope.includes(p.category))), [products,scope]);
  const active = useMemo(() => visible.filter((p) => !["finished","discontinued","expired","lost","damaged"].includes(p.status)).length, [visible]);
  const low = useMemo(() => visible.filter((p) => p.status === "low").length, [visible]);
  const favourites = useMemo(() => visible.filter((p) => p.isFavourite).length, [visible]);

  function reset() { setForm(emptyForm(scope?.[0])); setEditingId(null); setShowForm(false); }
  function edit(product: PersonalProduct) {
    setEditingId(product._id);
    setForm({
      name: product.name,
      brand: product.brand ?? "",
      variant: product.variant ?? "",
      subCategory: product.subCategory ?? "",
      ingredients: (product.ingredients ?? []).join("\n"),
      purposes: (product.purposes ?? []).join("\n"),
      usageInstructions: (product.usageInstructions ?? []).join("\n"),
      benefitsObserved: (product.benefitsObserved ?? []).join("\n"),
      sideEffectsObserved: (product.sideEffectsObserved ?? []).join("\n"),
      category: product.category,
      productType: product.productType,
      status: product.status,
      initialQuantity: product.usage?.initialQuantity?.toString() ?? "",
      remainingQuantity: product.usage?.remainingQuantity?.toString() ?? "",
      unit: product.usage?.unit ?? "unit",
      expiresAt: product.expiresAt?.slice(0,10) ?? "",
      tags: (product.tags ?? []).join(", "),
      notes: product.notes ?? "",
    });
    setShowForm(true);
  }

  async function save() {
    if (!form.name.trim()) return;
    setBusy(true); setError(null);
    try {
      const initialQuantity = num(form.initialQuantity);
      const remainingQuantity = num(form.remainingQuantity);
      const lines = (value: string) => value.split(/\n/).map(v=>v.trim()).filter(Boolean);
      const payload: ProductPayload = {
        name: form.name.trim(),
        brand: form.brand.trim(),
        variant: form.variant.trim(),
        subCategory: form.subCategory.trim(),
        ingredients: lines(form.ingredients),
        purposes: lines(form.purposes),
        usageInstructions: lines(form.usageInstructions),
        benefitsObserved: lines(form.benefitsObserved),
        sideEffectsObserved: lines(form.sideEffectsObserved),
        category: form.category,
        productType: form.productType,
        status: form.status,
        usage: {
          ...(initialQuantity !== undefined ? { initialQuantity } : {}),
          ...(remainingQuantity !== undefined ? { remainingQuantity } : {}),
          unit: form.unit,
        },
        ...(form.expiresAt ? { expiresAt: new Date(`${form.expiresAt}T12:00:00+05:30`).toISOString() } : {}),
        tags: form.tags.split(",").map((v) => v.trim()).filter(Boolean),
        notes: form.notes.trim(),
      };
      const saved = editingId ? await updateProduct(editingId, payload) : await createProduct(payload);
      setProducts((current) => current.some((p) => p._id === saved._id) ? current.map((p) => p._id === saved._id ? saved : p) : [saved, ...current]);
      reset();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save product."); }
    finally { setBusy(false); }
  }

  async function mutate(productId: string, action: () => Promise<PersonalProduct>) {
    setBusy(true); setError(null);
    try { const saved = await action(); setProducts((current) => current.map((p) => p._id === productId ? saved : p)); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to update product."); }
    finally { setBusy(false); }
  }

  async function remove(productId: string) {
    if (!window.confirm("Delete this product?")) return;
    setBusy(true); setError(null);
    try { await deleteProduct(productId); setProducts((current) => current.filter((p) => p._id !== productId)); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to delete product."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-6">
    {!scope ? <CurrentCareImport products={products} onSaved={async () => setProducts(await getAllEditableProducts())} /> : null}
    {!scope ? <div className="grid gap-4 md:grid-cols-3">
      <AdminStatCard label="Tracked" value={visible.length} description="Products in Personal OS." icon={Boxes} />
      <AdminStatCard label="Active" value={active} description="Available, ordered, in-use or wanted." icon={PackageCheck} />
      <AdminStatCard label="Low / favourites" value={`${low} / ${favourites}`} description="Restock and preferred products." icon={Heart} />
    </div> : null}
    {error ? <div className="rounded-[18px] border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200">{error}</div> : null}
    <section className="rounded-[24px] border border-white/10 bg-white/[0.025] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-black">Product inventory</h2><p className="mt-1 text-sm text-white/40">Edit your actual products, concentrations, labels and tolerance. Saved changes inform the next automatic plan refresh.</p></div><button type="button" onClick={() => { reset(); setShowForm(true); }} className="inline-flex min-h-11 items-center gap-2 rounded-[14px] bg-[#C6FF32] px-4 text-sm font-black text-[#030608]"><Plus className="h-4 w-4"/> Add product</button></div>
      {showForm ? <div className="mt-5 rounded-[20px] border border-[#C6FF32]/15 p-4">
        <div className="flex items-center justify-between"><h3 className="font-black">{editingId ? "Edit product" : "Add product"}</h3><button onClick={reset} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10"><X className="h-4 w-4"/></button></div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <input className={inputClass} placeholder="Name" value={form.name} onChange={(e)=>setForm(c=>({...c,name:e.target.value}))}/>
          <input className={inputClass} placeholder="Brand" value={form.brand} onChange={(e)=>setForm(c=>({...c,brand:e.target.value}))}/>
          <input className={inputClass} placeholder="Variant / concentration (e.g. 0.3%)" value={form.variant} onChange={(e)=>setForm(c=>({...c,variant:e.target.value}))}/>
          <input className={inputClass} placeholder="Role (e.g. face cleanser)" value={form.subCategory} onChange={(e)=>setForm(c=>({...c,subCategory:e.target.value}))}/>
          {([['ingredients','Label ingredients / active strengths (one per line)'],['purposes','Goals / intended purposes'],['usageInstructions','Label or clinician instructions'],['benefitsObserved','Benefits you noticed'],['sideEffectsObserved','Irritation or other side effects']] as const).map(([field,title])=><label key={field} className="text-xs text-white/60 lg:col-span-2">{title}<textarea className={`${inputClass} mt-1 py-2`} rows={2} value={form[field]} onChange={e=>setForm(c=>({...c,[field]:e.target.value}))}/></label>)}
          <select className={inputClass} value={form.category} onChange={(e)=>setForm(c=>({...c,category:e.target.value as ProductCategory}))}>{(scope ?? categories).map(v=><option key={v} value={v}>{label(v)}</option>)}</select>
          <select className={inputClass} value={form.productType} onChange={(e)=>setForm(c=>({...c,productType:e.target.value as ProductType}))}>{types.map(v=><option key={v} value={v}>{label(v)}</option>)}</select>
          <select className={inputClass} value={form.status} onChange={(e)=>setForm(c=>({...c,status:e.target.value as ProductStatus}))}>{statuses.map(v=><option key={v} value={v}>{label(v)}</option>)}</select>
          <input className={inputClass} type="number" min="0" placeholder="Initial quantity" value={form.initialQuantity} onChange={(e)=>setForm(c=>({...c,initialQuantity:e.target.value}))}/>
          <input className={inputClass} type="number" min="0" placeholder="Remaining quantity" value={form.remainingQuantity} onChange={(e)=>setForm(c=>({...c,remainingQuantity:e.target.value}))}/>
          <select className={inputClass} value={form.unit} onChange={(e)=>setForm(c=>({...c,unit:e.target.value as ProductUnit}))}>{units.map(v=><option key={v} value={v}>{label(v)}</option>)}</select>
          <input className={inputClass} type="date" value={form.expiresAt} onChange={(e)=>setForm(c=>({...c,expiresAt:e.target.value}))}/>
          <input className={`${inputClass} lg:col-span-2`} placeholder="Tags, comma separated" value={form.tags} onChange={(e)=>setForm(c=>({...c,tags:e.target.value}))}/>
          <input className={`${inputClass} lg:col-span-2`} placeholder="Notes" value={form.notes} onChange={(e)=>setForm(c=>({...c,notes:e.target.value}))}/>
        </div>
        <div className="mt-4 flex gap-2"><button onClick={save} disabled={busy || !form.name.trim()} className="min-h-11 rounded-[14px] bg-[#C6FF32] px-5 text-sm font-black text-[#030608] disabled:opacity-50">{editingId ? "Save" : "Create"}</button><button onClick={reset} className="min-h-11 rounded-[14px] border border-white/10 px-5 text-sm font-bold text-white/55">Cancel</button></div>
      </div> : null}
      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {visible.map((product) => <article key={product._id} className="rounded-[18px] border border-white/10 bg-black/20 p-4">
          <div className="flex items-start justify-between gap-3"><div><p className="font-black">{product.name}</p><p className="mt-1 text-xs uppercase tracking-[0.14em] text-white/35">{product.brand ? `${product.brand} · `:""}{label(product.category)} · {label(product.status)}{product.isArchived ? " · Archived" : ""}</p></div><button onClick={()=>edit(product)} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-white/55">Edit</button></div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-white/45"><span>{product.usage?.initialQuantity ? `${Math.round(product.usage?.remainingPercentage ?? 0)}% left` : "Stock not measured"}</span>{product.expiresAt ? <span>· Expires {product.expiresAt.slice(0,10)}</span>:null}</div>
          {product.variant || product.subCategory ? <p className="mt-2 text-xs text-white/55">{[product.variant,product.subCategory].filter(Boolean).join(" · ")}</p> : null}
          {product.ingredients?.length ? <p className="mt-2 text-xs text-white/55">Label: {product.ingredients.join(" · ")}</p> : <p className="mt-2 text-xs text-amber-200">Exact label not recorded</p>}
          {product.sideEffectsObserved?.length ? <p className="mt-2 text-xs text-amber-200">Review: {product.sideEffectsObserved.join(" · ")}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <button disabled={busy} onClick={()=>mutate(product._id,()=>toggleProductFavourite(product._id))} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-white/55">{product.isFavourite ? "Unfavourite" : "Favourite"}</button>
            {product.productType === "consumable" && (product.usage?.initialQuantity ?? 0)>0 ? <button disabled={busy} onClick={()=>mutate(product._id,()=>consumeProduct(product._id,1))} className="rounded-xl border border-[#C6FF32]/20 px-3 py-2 text-xs font-bold text-[#C6FF32]">Use 1</button>:null}
            <select aria-label="Product status" disabled={busy} value={product.status} onChange={(e)=>mutate(product._id,()=>setProductStatus(product._id,e.target.value as ProductStatus))} className="rounded-xl border border-white/10 bg-[#080b0d] px-3 py-2 text-xs font-bold text-white/55">{statuses.map(v=><option key={v} value={v}>{label(v)}</option>)}</select>
            <button disabled={busy} aria-label={product.isArchived?"Restore product":"Archive product"} title={product.isArchived?"Restore product":"Archive product"} onClick={()=>mutate(product._id,()=>product.isArchived?restoreProduct(product._id):archiveProduct(product._id))} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-white/45">{product.isArchived ? "↻" : <Archive className="h-4 w-4"/>}</button>
            <button disabled={busy} onClick={()=>remove(product._id)} className="grid h-9 w-9 place-items-center rounded-xl border border-red-400/20 text-red-300"><Trash2 className="h-4 w-4"/></button>
          </div>
        </article>)}
        {!visible.length ? <div className="rounded-[18px] border border-dashed border-white/10 p-6 text-sm text-white/35">No products tracked yet.</div>:null}
      </div>
    </section>
  </div>;
}
