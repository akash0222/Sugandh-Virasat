import React,{useState} from "react";
const steps=["New","Confirmed","Packed","Shipped","Delivered"];
const money=amount=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(amount||0);
export default function OrderTracking({initialReference=""}){
 const [reference,setReference]=useState(initialReference),[phone,setPhone]=useState("");
 const [order,setOrder]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function lookup(event){
  event.preventDefault();setOrder(null);setError("");setBusy(true);
  try{
   const res=await fetch("/api/orders/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:reference,phone})});
   const json=await res.json().catch(()=>({}));
   if(!res.ok)throw Error(json.error||"Order tracking unavailable");
   setOrder(json.order);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className="sv-tracking-page"><div className="page-heading"><p className="eyebrow">SUGANDH VIRASAT · CASH ON DELIVERY</p><h1>Track your <em>order.</em></h1><p>Use the order reference from your confirmation and the phone number supplied at checkout.</p></div>
 <div className="sv-tracking-panel"><form onSubmit={lookup}><label>Order reference<input value={reference} required maxLength={24} autoComplete="off" placeholder="24-character order reference" onChange={e=>setReference(e.target.value)}/></label><label>Checkout phone number<input value={phone} required type="tel" autoComplete="tel" maxLength={24} placeholder="Phone number" onChange={e=>setPhone(e.target.value)}/></label><button className="btn" disabled={busy}>{busy?"Checking…":"Track order ↗"}</button></form>{error&&<p className="form-error" role="alert">{error}</p>}
 {order&&<article className="sv-tracking-result" aria-live="polite"><div className="sv-tracking-summary"><div><small>ORDER REFERENCE</small><h2>#{order.id.slice(-8).toUpperCase()}</h2><p>Placed {new Date(order.createdAt).toLocaleString("en-IN")}</p></div><span className="sv-tracking-status">{order.status}</span></div>
 {order.status==="Cancelled"?<p className="sv-tracking-cancel">This order was cancelled. Contact us if you need assistance.</p>:<ol className="sv-tracking-steps">{steps.map((step,i)=><li key={step} className={steps.indexOf(order.status)>=i?"complete":""}><span>{steps.indexOf(order.status)>=i?"✓":i+1}</span><strong>{step}</strong></li>)}</ol>}
 <div className="sv-tracking-items">{order.items.map((item,i)=><div key={i}><span>{item.quantity} × {item.name} · {item.size}</span></div>)}</div>
 <div className="sv-tracking-totals"><p>Product subtotal <strong>{money(order.subtotal)}</strong></p><p>COD shipping <strong>{money(order.shipping)}</strong></p><p>Total on delivery <strong>{money(order.total)}</strong></p></div><p className="sv-tracking-note">Only cash on delivery is supported. Order status is updated by our team; this is not live courier tracking.</p></article>}
 </div><p className="sv-tracking-help">Need help? <a href="#contact">Contact Sugandh Virasat</a>.</p></section>;
}
