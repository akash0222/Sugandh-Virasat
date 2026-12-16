import React,{useState} from "react";
const steps=["New","Confirmed","Packed","Shipped","Delivered"];
const money=amount=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(amount||0);
const eventTime=value=>value?new Date(value).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):null;
export default function OrderTracking({initialReference=""}){
 const [reference,setReference]=useState(initialReference),[phone,setPhone]=useState("");
 const [order,setOrder]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function lookup(event){
  event.preventDefault();if(busy)return;setOrder(null);setError("");setBusy(true);
  try{
   const res=await fetch("/api/orders/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:reference,phone})});
   const json=await res.json().catch(()=>({}));
   if(!res.ok||!json.order)throw Error(json.error||"Order tracking unavailable");
   setOrder(json.order);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className="sv-tracking-page"><div className="page-heading"><p className="eyebrow">SUGANDH VIRASAT · CASH ON DELIVERY</p><h1>Track your <em>order.</em></h1><p>Use the order reference from your confirmation and the phone number supplied at checkout.</p></div>
 <div className="sv-tracking-panel"><form onSubmit={lookup}><label>Order reference<input value={reference} disabled={busy} required maxLength={24} autoComplete="off" placeholder="24-character order reference" onChange={e=>{setReference(e.target.value);setOrder(null);setError("")}}/></label><label>Checkout phone number<input value={phone} disabled={busy} required type="tel" autoComplete="tel" maxLength={24} placeholder="Phone number" onChange={e=>{setPhone(e.target.value);setOrder(null);setError("")}}/></label><button className="btn" disabled={busy}>{busy?"Checking…":"Track order ↗"}</button></form>{error&&<p className="form-error" role="alert">{error}</p>}
 {order&&<article className="sv-tracking-result" aria-live="polite"><div className="sv-tracking-summary"><div><small>ORDER REFERENCE</small><h2>#{order.id.slice(-8).toUpperCase()}</h2><p>Placed {new Date(order.createdAt).toLocaleString("en-IN")}</p></div><span className="sv-tracking-status">{order.status}</span></div>
 {order.status==="Cancelled"?<p className="sv-tracking-cancel">This order was cancelled. Contact us if you need assistance.</p>:<ol className="sv-tracking-steps">{steps.map((step,i)=>{const event=(order.statusHistory||[]).find(v=>v.status===step);return <li key={step} className={steps.indexOf(order.status)>=i?"complete":""}><span>{steps.indexOf(order.status)>=i?"✓":i+1}</span><strong>{step}</strong>{event?.at&&<time className="sv-tracking-event-time">{eventTime(event.at)}</time>}</li>})}</ol>}
 {(order.statusHistory||[]).length>0&&<section className="sv-tracking-history"><h3>Recorded updates</h3><ol>{order.statusHistory.map((e,i)=><li key={i}><strong>{e.status}</strong><time>{eventTime(e.at)}</time></li>)}</ol></section>}
 {order.dispatch&&<section className="sv-tracking-dispatch"><h3>Dispatch details</h3>{order.dispatch.estimatedDispatchDate&&<p>Estimated dispatch date: <strong>{order.dispatch.estimatedDispatchDate}</strong></p>}{order.dispatch.courier&&<p>Courier: <strong>{order.dispatch.courier}</strong></p>}{order.dispatch.trackingNumber&&<p>Tracking number: <strong>{order.dispatch.trackingNumber}</strong></p>}{order.dispatch.trackingUrl&&<a href={order.dispatch.trackingUrl} target="_blank" rel="noopener noreferrer">Track with courier ↗</a>}<small>Dispatch dates are estimates provided by the store and may change.</small></section>}
 <div className="sv-tracking-items">{order.items.map((item,i)=><div key={i}><span>{item.quantity} × {item.name} · {item.size}</span></div>)}</div>
 <div className="sv-tracking-totals"><p>Product subtotal <strong>{money(order.subtotal)}</strong></p><p>COD shipping <strong>{money(order.shipping)}</strong></p><p>Total on delivery <strong>{money(order.total)}</strong></p></div><p className="sv-tracking-note">Only cash on delivery is supported. Order status is updated by our team; this is not live courier tracking.</p></article>}
 </div><p className="sv-tracking-help">Need help? <a href="#contact">Contact Sugandh Virasat</a>.</p></section>;
}
