import React,{useEffect,useState} from "react";
const money=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(value)||0);
const statuses={Requested:["Approved","Rejected"],Approved:["Received"],Received:["Refunded"]};
export default function AdminReturns(){
 const [items,setItems]=useState([]),[busy,setBusy]=useState(""),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState(""),[refresh,setRefresh]=useState(0);
 const [draft,setDraft]=useState({});
 const [loadFailed,setLoadFailed]=useState(false);
 useEffect(()=>{let alive=true;setLoading(true);setLoadFailed(false);setError("");
  fetch("/api/admin/returns",{credentials:"same-origin",cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Could not load returns");return d}).then(d=>{if(!Array.isArray(d?.items)||!d.items.every(row=>row&&typeof row==="object"&&!Array.isArray(row)))throw Error("Incomplete returns data. Please refresh.");if(alive)setItems(d.items)}).catch(e=>{if(alive){setLoadFailed(true);setError(e.message)}}).finally(()=>{if(alive)setLoading(false)});
  return()=>{alive=false};
 },[refresh]);
 function field(id,name,value){setDraft(d=>({...d,[id]:{...(d[id]||{}),[name]:value}}))}
 async function update(record,status){
  const values=draft[record.id]||{};
  if(status==="Refunded"&&!window.confirm("Confirm money was already refunded outside this website? This only records a manual COD refund; it does not send payment."))return;
  if(status==="Received"&&!window.confirm("Confirm returned merchandise has been physically received and inspected? Restocking will be applied to the full order only if the restock checkbox is selected."))return;
  const body={status};
  if(status==="Received")body.restock=Boolean(values.restock);
  if(status==="Refunded")Object.assign(body,{refundAmount:Number(values.refundAmount),refundMethod:values.refundMethod||"UPI",refundReference:values.refundReference||""});
  setBusy(record.id);setError("");setNotice("");
  try{
   const r=await fetch("/api/admin/returns/"+record.id,{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   const result=await r.json().catch(()=>({}));if(!r.ok)throw Error(result.error||"Unable to update return");
   setNotice("Return status updated. Any selected stock restoration is recorded transactionally.");setRefresh(i=>i+1);
  }catch(e){setError(e.message)}finally{setBusy("")}
 }
 return <section className="sv-admin-returns">
  <div className="sv-page-title"><div><small>CUSTOMER AFTER-SALES</small><h1>Returns & Refunds</h1><p>Review delivered-order returns, record physical receipt, and log externally completed COD refunds. This system never sends money automatically.</p></div><button className="sv-secondary" type="button" disabled={!!busy||loading} onClick={()=>setRefresh(i=>i+1)}>Refresh</button></div>
  {error&&<p className="sv-alert error" role="alert">{error}</p>}{notice&&<p className="sv-alert success" role="status">{notice}</p>}
  {loading?<div className="sv-panel" role="status">Loading return requests…</div>:loadFailed?null:!items.length?<div className="sv-panel"><p>No customer return requests yet.</p></div>:<div className="sv-returns-grid">{items.map(record=><article className="sv-panel sv-return-card" key={record.id}>
   <div className="sv-return-heading"><div><small>ORDER {record.orderId.slice(-8).toUpperCase()}</small><h2>Return request</h2><span>{new Date(record.createdAt).toLocaleDateString("en-IN")}</span></div><strong>{record.status}</strong></div>
   <p><strong>Customer reason:</strong> {record.reason}</p><p><strong>Original COD order total:</strong> {money(record.orderTotal)}</p>
   {record.status==="Requested"&&<div className="sv-return-actions"><button className="sv-primary" disabled={!!busy} type="button" onClick={()=>update(record,"Approved")}>Approve return</button><button className="sv-secondary" disabled={!!busy} type="button" onClick={()=>update(record,"Rejected")}>Reject</button></div>}
   {record.status==="Approved"&&<div className="sv-return-form"><label><input type="checkbox" checked={Boolean(draft[record.id]?.restock)} onChange={e=>field(record.id,"restock",e.target.checked)}/> Return all items to sellable stock after inspection</label><p className="sv-muted">Leave unchecked if returned items are damaged or unsuitable for resale. Stock is restored at most once.</p><button className="sv-primary" disabled={!!busy} type="button" onClick={()=>update(record,"Received")}>Mark physically received</button></div>}
   {record.status==="Received"&&<div className="sv-return-form"><p>Stock restored: <strong>{record.restocked?"Yes":"No"}</strong></p><p className="sv-muted">Record a refund only after an external payment or cash settlement has actually been completed. Do not enter bank account or UPI ID details.</p><label>Amount refunded (₹)<input type="number" required min="0.01" step="0.01" max={record.orderTotal} value={draft[record.id]?.refundAmount||""} onChange={e=>field(record.id,"refundAmount",e.target.value)}/></label><label>Refund method<select value={draft[record.id]?.refundMethod||"UPI"} onChange={e=>field(record.id,"refundMethod",e.target.value)}><option>UPI</option><option>Bank transfer</option><option>Cash</option></select></label><label>External payment reference<input type="text" minLength={4} maxLength={100} placeholder="Reference from completed transfer" value={draft[record.id]?.refundReference||""} onChange={e=>field(record.id,"refundReference",e.target.value)}/></label><button type="button" className="sv-primary" disabled={!!busy||!draft[record.id]?.refundReference||!draft[record.id]?.refundAmount} onClick={()=>update(record,"Refunded")}>Record completed manual refund</button></div>}
   {record.status==="Refunded"&&<p className="sv-return-done">Manual refund recorded: {money(record.refundAmount)} via {record.refundMethod}. Reference: {record.refundReference}</p>}
   {record.status==="Rejected"&&<p className="sv-muted">This request was rejected. No refund or inventory adjustment was made.</p>}
  </article>)}</div>}
 </section>;
}
