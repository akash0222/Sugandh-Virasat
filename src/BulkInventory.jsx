import React,{useMemo,useState} from "react";
import {BULK_INVENTORY_LIMIT} from "../api/bulk-inventory.js";

const draftFor=p=>({
 id:p.id,expectedUpdatedAt:p.updatedAt??null,trackInventory:p.trackInventory===true,
 stock:Object.fromEntries((p.sizes||[]).map(size=>[size,String(p.stock?.[size]??0)]))
});
const isWholeNumber=value=>/^(?:0|[1-9]\d*)$/.test(String(value))&&Number(value)<=1000000;
export default function BulkInventory({products,onRefresh,guard}){
 const [open,setOpen]=useState(false),[selected,setSelected]=useState([]),[drafts,setDrafts]=useState({}),[filter,setFilter]=useState(""),[review,setReview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [status,setStatus]=useState("all");
 const visible=useMemo(()=>products.filter(p=>{
  if(!(p.name+" "+p.code+" "+p.category).toLowerCase().includes(filter.toLowerCase().trim()))return false;
  if(status==="selected")return selected.includes(p.id);
  if(status==="untracked")return !p.trackInventory;
  if(status==="all")return true;
  return p.active&&p.trackInventory&&(p.sizes||[]).some(size=>{
   const units=p.stock?.[size]??0;
   return status==="out"?units===0:units>0&&units<=5;
  });
 }),[products,filter,status,selected]);
 const selectedProducts=useMemo(()=>products.filter(p=>selected.includes(p.id)),[products,selected]);
 const changes=useMemo(()=>selectedProducts.filter(p=>{
  const d=drafts[p.id];return d&&(d.trackInventory!==(p.trackInventory===true)||
   (d.trackInventory&&(p.sizes||[]).some(size=>Number(d.stock?.[size])!==Number(p.stock?.[size]??0))));
 }),[selectedProducts,drafts]);
 const invalid=selectedProducts.some(p=>{
  const d=drafts[p.id];return !d||(d.trackInventory&&(p.sizes||[]).some(size=>!isWholeNumber(d.stock?.[size])));
 });
 const dirty=invalid||changes.length>0;
 React.useEffect(()=>{
  guard.current={busy,dirty};
  return()=>{guard.current=null};
 },[guard,busy,dirty]);
 function allowDeselect(ids){
  return !ids.some(id=>changes.some(p=>p.id===id)||drafts[id]?.trackInventory&&Object.values(drafts[id].stock).some(v=>!isWholeNumber(v)))||
   window.confirm("Discard unsaved stock edits for the products being deselected?");
 }
 function toggle(p){
  setError("");setNotice("");setReview(false);
  if(selected.includes(p.id)){if(!allowDeselect([p.id]))return;setSelected(old=>old.filter(id=>id!==p.id));return}
  if(selected.length>=BULK_INVENTORY_LIMIT){setError("Select a maximum of 50 products per bulk update.");return}
  setDrafts(old=>({...old,[p.id]:draftFor(p)}));setSelected(old=>[...old,p.id]);
 }
 function toggleVisible(){
  setError("");setNotice("");setReview(false);
  const ids=visible.map(p=>p.id);
  if(ids.length&&ids.every(id=>selected.includes(id))){if(!allowDeselect(ids))return;setSelected(old=>old.filter(id=>!ids.includes(id)));return}
  const next=visible.filter(p=>!selected.includes(p.id)).slice(0,Math.max(0,BULK_INVENTORY_LIMIT-selected.length));
  setDrafts(old=>({...old,...Object.fromEntries(next.map(p=>[p.id,draftFor(p)]))}));
  setSelected(old=>[...old,...next.map(p=>p.id)]);
  if(next.length<visible.filter(p=>!selected.includes(p.id)).length)setError("Maximum 50 products selected. Use search to update the remaining products in another batch.");
 }
 function modify(id,patch){
  setReview(false);setError("");setNotice("");
  setDrafts(current=>({...current,[id]:{...current[id],...patch}}));
 }
 function reset(){setSelected([]);setDrafts({});setReview(false);setError("");setNotice("")}
 async function save(){
  if(invalid||!changes.length||busy)return;
  setBusy(true);setError("");setNotice("");
  try{
   const items=changes.map(p=>{const d=drafts[p.id];return {
    id:d.id,expectedUpdatedAt:d.expectedUpdatedAt,trackInventory:d.trackInventory,
    stock:Object.fromEntries((p.sizes||[]).map(size=>[size,Number(d.stock[size])]))
   }});
   const response=await fetch("/api/admin/products/bulk-stock",{
    method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({items})
   });
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(data.error||"Bulk inventory update failed (HTTP "+response.status+")");
   if(data?.ok!==true||data.updated!==items.length)throw Error("Could not confirm all updates. Check current stock before retrying.");
   await onRefresh();
   reset();setNotice(data.updated+" products updated successfully. All changes were saved together.");
  }catch(e){setError(e.message||"Unable to update inventory. No changes were made.");setReview(false)}
  finally{setBusy(false)}
 }
 return <div className="sv-bulk-inventory">
  <div className="sv-bulk-inventory-toolbar"><div><strong>Bulk stock update</strong><p>Choose products and update multiple pack quantities in one operation.</p></div><button type="button" className="sv-secondary" aria-expanded={open} aria-controls="sv-bulk-inventory-panel" disabled={busy} onClick={()=>{setOpen(v=>!v);setReview(false)}}>{open?"Close bulk editor":"Bulk edit inventory"}</button></div>
  {notice&&<p className="sv-alert success" role="status">{notice}</p>}
  {open&&<div id="sv-bulk-inventory-panel" className="sv-bulk-inventory-panel">
   {error&&<p className="sv-alert error" role="alert">{error}</p>}
   <div className="sv-bulk-inventory-tools"><label>Stock filter<select value={status} onChange={e=>setStatus(e.target.value)}>
   <option value="all">All products</option><option value="out">Sold-out packs · active</option><option value="low">1–5 left · active</option>
   <option value="untracked">Tracking off</option><option value="selected">Selected products</option></select></label>
   <label>Find product<input type="search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Product name, code or category"/></label><button type="button" className="sv-secondary" disabled={busy||!visible.length} onClick={toggleVisible}>Select / deselect filtered</button><span role="status">{visible.length} shown · {selected.filter(id=>!visible.some(p=>p.id===id)).length} selected outside filter · {selected.length} of {BULK_INVENTORY_LIMIT} selected · {changes.length} with changes</span><button type="button" className="sv-secondary" disabled={busy||!selected.length} onClick={()=>allowDeselect(selected)&&reset()}>Clear selection</button></div>
   <div className="sv-bulk-inventory-table"><table><thead><tr><th>Select</th><th>Product / pack</th><th>Track stock</th><th>Available quantity</th></tr></thead><tbody>{visible.map(p=>{
    const d=drafts[p.id],checked=selected.includes(p.id);
    return <React.Fragment key={p.id}><tr className={checked?"sv-bulk-inventory-selected":""}><td><input type="checkbox" aria-label={"Select "+p.name} checked={checked} disabled={busy} onChange={()=>toggle(p)}/></td><td><strong>{p.name}</strong><small>{p.code} · {p.category}</small></td><td>{checked?<label className="sv-bulk-tracking"><input type="checkbox" checked={d.trackInventory} disabled={busy} onChange={e=>modify(p.id,{trackInventory:e.target.checked})}/> Enabled</label>:p.trackInventory===true?"Enabled":"Off"}</td><td>{!checked?<span className="sv-stock-summary">{(p.sizes||[]).map(s=>s+": "+(p.trackInventory===true?p.stock?.[s]??0:"—")).join(" · ")}</span>:<div className="sv-bulk-pack-inputs">{(p.sizes||[]).map(size=><label key={size}>{size}<input aria-label={p.name+" "+size+" stock"} type="number" inputMode="numeric" step="1" min="0" max="1000000" value={d.stock[size]??""} disabled={busy||!d.trackInventory} onChange={e=>modify(p.id,{stock:{...d.stock,[size]:e.target.value}})}/></label>)}</div>}</td></tr></React.Fragment>;
   })}</tbody></table>{!visible.length&&<p className="sv-muted">No products match this search.</p>}</div>
   <div className="sv-bulk-inventory-footer"><p>Stock changes use absolute quantities, not additions. Checkout reservations are protected: if inventory changes during editing, the entire batch is rejected.</p>{invalid&&<p className="sv-alert error" role="alert">Enter whole numbers from 0 to 1,000,000 for every enabled pack size.</p>}{!review?<button type="button" className="sv-primary" disabled={busy||invalid||!changes.length} onClick={()=>setReview(true)}>Review {changes.length} changes</button>:<div className="sv-bulk-inventory-review"><h3>Review before saving</h3><p>The following products will be updated together. Nothing has been saved yet.</p><ul>{changes.map(p=><li key={p.id}><strong>{p.name}</strong>: {drafts[p.id].trackInventory?(p.sizes||[]).map(size=>size+" "+(p.stock?.[size]??0)+" → "+drafts[p.id].stock[size]).join("; "):"Stock tracking will be disabled"}</li>)}</ul><div className="sv-form-actions"><button type="button" className="sv-primary" disabled={busy} onClick={save}>{busy?"Saving…":"Confirm & save "+changes.length+" products"}</button><button type="button" className="sv-secondary" disabled={busy} onClick={()=>setReview(false)}>Back to editing</button></div></div>}</div>
  </div>}
 </div>;
}
