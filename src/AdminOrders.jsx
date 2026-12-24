import {CopyReference} from "./ShipmentDetails.jsx";
import {orderMessage} from "./order-references.js";
import {whatsappNumber} from "../api/enquiry-contact.js";
import {usePages} from "./AdminPages.jsx";
import React,{useMemo,useState} from "react";
import {statusTransitions} from "../api/order-workflow.js";
import {orderHistory,publicDispatch} from "../api/order-detail.js";

const money=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(value)||0);
const dateTime=value=>value?new Date(value).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";
const statuses=["New","Confirmed","Packed","Shipped","Delivered","Cancelled"];
const whatsappUrl=o=>{
 const phone=whatsappNumber(o.phone);
 if(phone.length<11||phone.length>15)return null;
 const text=orderMessage(o);
 if(!text)return null;
 return "https://wa.me/"+phone+"?text="+encodeURIComponent(text);
};
const draftFrom=o=>({
 estimatedDispatchDate:o.dispatch?.estimatedDispatchDate||"",
 courier:o.dispatch?.courier||"",trackingNumber:o.dispatch?.trackingNumber||"",trackingUrl:o.dispatch?.trackingUrl||""
});
function OrderCard({order,disabled,onStatus,onDispatch,onRetryEmail,pending,updateDraft}){
 const courierUrl=publicDispatch(order.dispatch)?.trackingUrl;
 const [expanded,setExpanded]=useState(Boolean(pending)),[editing,setEditing]=useState(Boolean(pending));
 const original=pending?.original||draftFrom(order);
 const draft=pending?.draft||original;
 const changed=!!pending&&JSON.stringify(draftFrom(order))!==JSON.stringify(original);
 function setDraft(change){
  const value=change(draft);
  updateDraft(order.id,JSON.stringify(original)===JSON.stringify(value)?null:{original,draft:value});
 }
 function closeEditor(){
  updateDraft(order.id,null);
  setEditing(false);
 }
 function cancel(){
  if(!pending||window.confirm("Discard unsaved dispatch changes for this order?"))closeEditor();
 }
 const canEdit=order.cancellation?.status!=="Requested"&&["Confirmed","Packed","Shipped"].includes(order.status);
 const history=orderHistory(order);
 const wa=whatsappUrl({...order,dispatch:order.status==="Cancelled"?null:publicDispatch(order.dispatch)});
 function save(e){e.preventDefault();if(!disabled&&canEdit&&!changed&&pending)onDispatch(order.id,draft,closeEditor)}
 return <article className="sv-order-card">
  <div className="sv-order-card-top">
   <div className="sv-order-reference"><small>ORDER ENDING IN</small><strong>#{order.id.slice(-8).toUpperCase()}</strong><span>{dateTime(order.createdAt)}</span></div>
   <span className={"sv-status sv-status-"+order.status.toLowerCase()}>{order.status}</span>
  </div>
  <div className="sv-order-summary-grid">
   <div><small>CUSTOMER</small><strong>{order.name}</strong><span>{order.phone}</span></div>
   <div><small>ORDER AMOUNT</small><strong>{money(order.total)}</strong><span>Cash on delivery · {order.paymentStatus||"Unpaid"}</span></div>
   <div><small>ITEMS</small><strong>{(order.items||[]).reduce((n,i)=>n+i.quantity,0)} units</strong><span>{(order.items||[]).length} selections</span></div>
  </div>
  <div className="sv-order-controls">
   {order.cancellation?.status==="Requested"?<div className="sv-cancel-review">
    <strong>Cancellation requested · {dateTime(order.cancellation.requestedAt)}</strong>
    <button className="sv-primary" disabled={disabled||!!pending} onClick={()=>onStatus(order.id,"approveCancellation")}>Approve cancellation</button>
    <button className="sv-secondary" disabled={disabled||!!pending} onClick={()=>onStatus(order.id,"declineCancellation")}>Decline request</button>
   </div>:<label>Update order status
    <select disabled={disabled||!!pending} value={order.status} onChange={e=>onStatus(order.id,e.target.value)}>
     {[order.status,...(statusTransitions[order.status]||[])].map(s=><option key={s} value={s}>{s}</option>)}
    </select>
   </label>}
   {pending&&<span className="sv-draft-status">Unsaved dispatch</span>}
   <button type="button" className="sv-secondary" aria-expanded={expanded} onClick={()=>setExpanded(x=>!x)}>{expanded?"Hide details":"View order details"}</button>
   {["Confirmed","Packed","Shipped","Delivered"].includes(order.status)&&<a className="sv-secondary sv-invoice-action" href={"/api/admin/orders/"+order.id+"/invoice"} target="_blank" rel="noopener noreferrer">Print order copy ↗</a>}
   {wa&&<a className="sv-mini-action" href={wa} rel="noopener noreferrer" target="_blank" title="Opens a prepared message; you choose whether to send it">Message on WhatsApp ↗</a>}
  </div>
  {expanded&&<div className="sv-order-expanded">
   {order.emailUpdates&&<section className="sv-notice-result"><h3>Order emails</h3><p>{order.emailNotice?.event} · {({accepted:"Accepted by email service",pending:"Pending",sending:"Sending",failed:"Delivery unconfirmed"})[order.emailNotice?.state]||"Status unavailable"}</p>
    {order.emailNotice?.state==="failed"&&<button className="sv-secondary" type="button" disabled={disabled} onClick={()=>onRetryEmail(order.id,order.emailNotice.key)}>Retry order email</button>}</section>}
   <section><h3>Order reference</h3><div className="sv-reference-line"><span>{order.id}</span><CopyReference value={order.id}/></div></section>
   <section><h3>Delivery details</h3><p>{order.address}, {order.city}, {order.state} – {order.pincode}</p>{order.notes&&<p>Customer note: {order.notes}</p>}</section>
   <section><h3>Fragrance selection</h3>
    {(order.items||[]).map((line,i)=><div className="sv-order-line" key={i}><span>{line.quantity} × {line.name} · {line.size}</span><strong>{money(line.lineTotal)}</strong></div>)}
    <div className="sv-order-line"><span>Product subtotal</span><strong>{money(order.subtotal??order.total)}</strong></div>
    {Number(order.discount)>0&&<div className="sv-order-line"><span>Coupon discount</span><strong>−{money(order.discount)}</strong></div>}<div className="sv-order-line"><span>COD shipping</span><strong>{money(order.shipping)}</strong></div>
    <div className="sv-order-total"><span>{["Cancelled","Delivered"].includes(order.status)?"Order total":"Total to collect on delivery"}</span><strong>{money(order.total)}</strong></div>
   </section>
   <section><h3>Status history</h3><ol className="sv-admin-history">{history.map((entry,i)=><li key={i}><span>{entry.status}</span><time>{dateTime(entry.at)}</time></li>)}</ol>
    {history.length===1&&order.status!=="New"&&<p className="sv-order-legacy-note">Older status-change timestamps were not recorded. New changes will appear here.</p>}
   </section>
   <section><div className="sv-order-section-head"><h3>Dispatch information</h3>{canEdit&&!editing&&<button type="button" className="sv-secondary" onClick={()=>setEditing(true)}>Edit dispatch</button>}</div>
    {editing?<form className="sv-dispatch-form" onSubmit={save}>
      <label>Estimated dispatch date (optional)<input type="date" disabled={disabled} value={draft.estimatedDispatchDate} onChange={e=>setDraft(v=>({...v,estimatedDispatchDate:e.target.value}))}/></label>
      <label>Courier (optional)<input maxLength={100} disabled={disabled} value={draft.courier} onChange={e=>setDraft(v=>({...v,courier:e.target.value}))} placeholder="Courier name"/></label>
      <label>Tracking number (optional)<input disabled={disabled} maxLength={100} value={draft.trackingNumber} onChange={e=>setDraft(v=>({...v,trackingNumber:e.target.value}))}/></label>
      <label>Courier tracking URL (optional)<input type="url" maxLength={500} disabled={disabled} value={draft.trackingUrl} onChange={e=>setDraft(v=>({...v,trackingUrl:e.target.value}))} placeholder="https://..."/></label>
      {(changed||!canEdit)&&<p role="alert">This order has changed. Copy any edits you need, then cancel this draft and review the latest details.</p>}
      <div className="sv-form-actions"><button className="sv-primary" disabled={disabled||!pending||changed||!canEdit}>Save dispatch details</button><button type="button" className="sv-secondary" disabled={disabled} onClick={cancel}>Cancel</button></div>
    </form>:<div className="sv-order-dispatch-values">
      <p>Expected dispatch: <strong>{order.dispatch?.estimatedDispatchDate||"Not provided"}</strong></p>
      <p>Courier: <strong>{order.dispatch?.courier||"Not provided"}</strong></p>
      <p>Tracking number: <strong>{order.dispatch?.trackingNumber||"Not provided"}</strong></p>
      {order.status!=="Cancelled"&&courierUrl&&<a href={courierUrl} target="_blank" rel="noopener noreferrer">Open courier tracking ↗</a>}
      {!canEdit&&<small>Dispatch details are editable after confirmation and before delivery.</small>}
    </div>}
   </section>
  </div>}
 </article>;
}
export default function AdminOrders({api,source,orders,busy,onStatus,onDispatch,onRetryEmail,guard}){
 // The order list can unmount individual cards during search, paging or a retry.
 // Keep draft fields only in memory, indexed by order, until a confirmed save or discard.
 const [drafts,setDrafts]=useState(()=>new Map());
 function updateDraft(id,entry){
  setDrafts(previous=>{
   const next=new Map(previous);
   if(entry)next.set(id,entry);else next.delete(id);
   return next;
  });
 }
 React.useLayoutEffect(()=>{
  guard.current=()=>({busy,dirty:drafts.size>0,label:"dispatch"});
  return()=>{guard.current=null};
 },[guard,busy,drafts.size]);
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("All");
 const visible=useMemo(()=>orders.filter(o=>(filter==="All"||o.status===filter||(filter==="Cancellation requests"&&o.cancellation?.status==="Requested"))&&[o.id,o.name,o.phone,...(o.items||[]).map(i=>i.name)].join(" ").toLowerCase().includes(query.toLowerCase().trim())),[orders,query,filter]);
 const records=usePages({rows:visible,source,kind:"orders",api,filters:{query,status:filter}});
 const counts=source?.counts;
 return <section className="sv-admin-orders">
  <div className="sv-page-title sv-orders-fixed-heading"><div><small>COMMERCE OPERATIONS</small><h1>COD order management</h1><p>Review requests, dispatch details and recorded status changes.</p></div><a className="sv-secondary" href="/api/admin/orders/export" download="sugandh-virasat-orders.csv">↓ Export order history (CSV)</a></div>
  <div className="sv-metric-grid sv-metric-grid-three">
   <div className="sv-metric sv-metric-accent"><span>Total order requests</span><strong>{source?.total??orders.length}</strong><small>Cancellation requests first</small></div>
   <div className="sv-metric"><span>Awaiting confirmation</span><strong>{counts?counts.New||0:orders.filter(o=>o.status==="New").length}</strong><small>New requests</small></div>
   <div className="sv-metric"><span>In fulfilment</span><strong>{counts?["Confirmed","Packed","Shipped"].reduce((n,k)=>n+(counts[k]||0),0):orders.filter(o=>["Confirmed","Packed","Shipped"].includes(o.status)).length}</strong><small>Accepted orders</small></div>
  </div>
  <div className="sv-panel">
   <div className="sv-panel-heading"><div><small>ORDER WORKSPACE</small><h2>Customer orders</h2></div></div>
   <div className="sv-filters"><label className="sv-search"><span>⌕</span><input type="search" aria-label="Search orders" value={query} placeholder="Order reference, customer or fragrance" onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filter order status" value={filter} onChange={e=>setFilter(e.target.value)}>{["All","Cancellation requests",...statuses].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
   {drafts.size>0&&<p role="status" className="sv-draft-status">{drafts.size} unsaved dispatch {drafts.size===1?"draft":"drafts"}. Changes are kept while you browse orders.</p>}
   {records.controls}
   {records.items.map(o=><OrderCard key={o.id} pending={drafts.get(o.id)} updateDraft={updateDraft} order={o} disabled={busy} onStatus={onStatus} onDispatch={onDispatch} onRetryEmail={onRetryEmail}/>)}{records.empty&&<p className="sv-empty">No orders match your search and filters.</p>}
  </div>
 </section>;
}
