import React,{useEffect,useState} from "react";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
const initial=()=>({code:"",type:"percent",value:"10",minimumSubtotal:"0",maxUses:"50",startsAt:"",expiresAt:"",active:false,listed:false});
export default function AdminCoupons({guard}){
 const [items,setItems]=useState([]),[draft,setDraft]=useState(initial),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[retry,setRetry]=useState(0);
 const [loadFailed,setLoadFailed]=useState(false);
 const dirty=JSON.stringify(draft)!==JSON.stringify(initial());
 React.useLayoutEffect(()=>{
  guard.current=()=>({dirty,busy,label:"coupon"});
  return()=>{guard.current=null};
 },[guard,dirty,busy]);
 function reset(){
  if(dirty&&!window.confirm("Discard unsaved coupon changes?"))return;
  setDraft(initial());setError("");setNotice("");
 }
 useEffect(()=>{let live=true;setLoading(true);setLoadFailed(false);setError("");
  fetch("/api/admin/coupons",{credentials:"same-origin",cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Unable to load coupons");return d}).then(d=>{if(!Array.isArray(d?.items)||!d.items.every(row=>row&&typeof row==="object"&&!Array.isArray(row)))throw Error("Incomplete coupons data. Please refresh.");if(live)setItems(d.items)}).catch(e=>{if(live){setLoadFailed(true);setError(e.message)}}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[retry]);
 async function send(path,method,body){
  setBusy(true);setError("");setNotice("");
  try{const r=await fetch(path,{method,credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   const result=await r.json().catch(()=>({}));if(!r.ok)throw Error(result?.error||"Unable to save coupon");
   if(result?.ok!==true)throw Error("Could not confirm the coupon update. Refresh the list before retrying.");
   setNotice("Coupon settings updated.");setRetry(i=>i+1);return true;
  }catch(e){setError(e.message);return false}finally{setBusy(false)}
 }
 async function create(e){
  e.preventDefault();if(!items)return;
  const ok=await send("/api/admin/coupons","POST",{...draft,code:draft.code.toUpperCase().trim(),value:Number(draft.value),minimumSubtotal:Number(draft.minimumSubtotal),maxUses:Number(draft.maxUses),startsAt:new Date(draft.startsAt).toISOString(),expiresAt:new Date(draft.expiresAt).toISOString()});
  if(ok)setDraft(initial());
 }
 return <section className="sv-admin-coupons">
  <div className="sv-page-title"><div><small>OFFERS & DISCOUNTS</small><h1>Coupon Management</h1><p>Create genuine COD offers and enforce redemption limits. Discounts apply to products only; shipping remains separately calculated.</p></div><button type="button" className="sv-secondary" onClick={()=>setRetry(n=>n+1)} disabled={loading||busy}>Refresh</button></div>
  {error&&<div className="sv-alert error" role="alert">{error}</div>}{notice&&<div className="sv-alert success" role="status">{notice}</div>}
  <div className="sv-panel"><div className="sv-panel-heading"><div><small>MANAGED OFFERS</small><h2>Existing coupons</h2></div></div>
   {loading?<p role="status">Loading coupons…</p>:loadFailed?null:items.length?<div className="sv-coupon-table"><table><thead><tr><th>Coupon</th><th>Discount</th><th>Minimum</th><th>Usage</th><th>Expiry</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map(c=><tr key={c.code}><td><strong>{c.code}</strong></td><td>{c.type==="percent"?c.value+"%":money(c.value)}</td><td>{money(c.minimumSubtotal)}</td><td>{c.usedCount||0} / {c.maxUses}</td><td>{new Date(c.expiresAt).toLocaleDateString("en-IN")}</td><td>{c.active?"Enabled":"Disabled"}</td><td><button className="sv-secondary" type="button" disabled={busy} onClick={()=>send("/api/admin/coupons/"+encodeURIComponent(c.code),"PATCH",{active:!c.active})}>{c.active?"Disable":"Enable"}</button></td></tr>)}</tbody></table></div>:<p className="sv-muted">No coupon campaigns have been created yet.</p>}
  </div>
  <form className="sv-panel sv-coupon-create" onSubmit={create} aria-busy={busy}><div className="sv-panel-heading"><div><small>NEW OFFER</small><h2>Create coupon</h2></div>{dirty&&<span className="sv-draft-status" role="status">Unsaved coupon</span>}</div>
   <label>Coupon code<input disabled={busy} required minLength={4} maxLength={20} pattern="[A-Za-z0-9][A-Za-z0-9_-]{3,19}" value={draft.code} onChange={e=>setDraft(d=>({...d,code:e.target.value.toUpperCase()}))} placeholder="WELCOME10"/></label>
   <label>Discount type<select disabled={busy} value={draft.type} onChange={e=>setDraft(d=>({...d,type:e.target.value}))}><option value="percent">Percentage</option><option value="fixed">Fixed amount (₹)</option></select></label>
   <label>{draft.type==="percent"?"Percentage (%)":"Discount (₹)"}<input disabled={busy} type="number" required min="0.01" max={draft.type==="percent"?100:10000} step="0.01" value={draft.value} onChange={e=>setDraft(d=>({...d,value:e.target.value}))}/></label>
   <label>Minimum product subtotal (₹)<input disabled={busy} type="number" required min="0" step="0.01" value={draft.minimumSubtotal} onChange={e=>setDraft(d=>({...d,minimumSubtotal:e.target.value}))}/></label>
   <label>Total redemption limit<input disabled={busy} type="number" required min="1" max="100000" step="1" value={draft.maxUses} onChange={e=>setDraft(d=>({...d,maxUses:e.target.value}))}/></label>
   <label>Starts<input disabled={busy} required type="datetime-local" value={draft.startsAt} onChange={e=>setDraft(d=>({...d,startsAt:e.target.value}))}/></label>
   <label>Expires<input disabled={busy} required type="datetime-local" value={draft.expiresAt} onChange={e=>setDraft(d=>({...d,expiresAt:e.target.value}))}/></label>
   <label className="sv-coupon-checkbox"><input disabled={busy} type="checkbox" checked={draft.active} onChange={e=>setDraft(d=>({...d,active:e.target.checked}))}/> Enable on creation</label><label className="sv-coupon-checkbox"><input disabled={busy} type="checkbox" checked={!!draft.listed} onChange={e=>setDraft(d=>({...d,listed:e.target.checked}))}/> Show to eligible customers at checkout</label>
   <p className="sv-muted">Each verified customer can redeem a particular coupon once. Usage is recorded when a COD order is placed, not at preview. Offers cannot be edited after creation; they may be disabled. No coupons are published automatically.</p>
   {dirty&&<button type="button" className="sv-secondary" disabled={busy} onClick={reset}>Discard draft</button>}
   <button type="submit" className="sv-primary" disabled={busy||loading||loadFailed}>{busy?"Creating…":"Create coupon"}</button>
  </form>
 </section>;
}
