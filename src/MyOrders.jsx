import "./secondary-pages.css";
import {ShipmentDetails} from "./ShipmentDetails.jsx";
import React,{useState} from "react";
import {cleanReference,readReferences,addReference,removeReference,writeReferences} from "./order-references.js";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n)||0);
export default function MyOrders(){
 const [refs,setRefs]=useState(()=>readReferences(localStorage));
 const [newRef,setNewRef]=useState("");
 const [phone,setPhone]=useState("");
 const [selected,setSelected]=useState(null);
 const [details,setDetails]=useState({});
 const [loading,setLoading]=useState(false),[error,setError]=useState("");
 function persist(values){setRefs(values);writeReferences(localStorage,values)}
 function add(e){
  e.preventDefault();const valid=cleanReference(newRef);
  if(!valid){setError("Enter a valid 24-character order reference.");return}
  persist(addReference(refs,valid));setNewRef("");setError("");
 }
 async function lookup(e){
  e.preventDefault();if(!selected||loading)return;
  setError("");setLoading(true);
  try{
   const response=await fetch("/api/orders/track",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderId:selected,phone})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok||!data.order)throw Error(data.error||"Unable to verify this order");
   setDetails(current=>({...current,[selected]:data.order}));
   setPhone("");setSelected(null);
  }catch(err){setError(err.message||"Verification failed")}finally{setLoading(false)}
 }
 function forget(id){
  persist(removeReference(refs,id));
  setDetails(current=>{const next={...current};delete next[id];return next});
  if(selected===id){setSelected(null);setPhone("")}
 }
 return <section className="section-block sv-my-orders">
  <div className="page-heading"><h1>Saved order <em>references.</em></h1><p>Find COD orders saved on this device using the reference and checkout phone number. For your private purchase history across devices, use your customer account.</p></div>
  <nav className="sv-order-navigation" aria-label="Order history options"><a className="btn" href="#account">Account purchase history ↗</a><a className="outline" href="#track-order">Track by order reference</a></nav>
  <div className="sv-panel sv-my-orders-add"><h2>Add an existing order</h2><p>Have an earlier order reference? Save it here to make it easier to find next time.</p><form onSubmit={add}><label>24-character order reference<input value={newRef} maxLength={24} autoComplete="off" placeholder="Paste your order reference" onChange={e=>setNewRef(e.target.value)}/></label><button className="btn" type="submit">Save reference</button></form></div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  {refs.length===0?<div className="empty-feature"><h2>No saved order references yet</h2><p>Orders placed on this device will appear here automatically. Existing orders can be added by reference.</p><a className="btn" href="#shop">Browse fragrances ↗</a></div>:
  <div className="sv-my-orders-list"><h2>Saved references ({refs.length})</h2>{refs.map(id=><article key={id} className="sv-my-orders-card"><div><strong>#{id.slice(-8).toUpperCase()}</strong><small>{details[id]?("Status: "+details[id].status):"Order status not verified"}</small>{details[id]&&<p>{new Date(details[id].createdAt).toLocaleDateString("en-IN")} · {money(details[id].total)} · {details[id].items?.map(line=>line.quantity+" × "+line.name).join(", ")}</p>}{details[id]&&<ShipmentDetails order={details[id]}/>}</div><div className="sv-my-orders-actions"><button className="outline" type="button" disabled={loading} onClick={()=>{setSelected(id);setPhone("");setError("")}}>Verify & view</button><button className="outline" type="button" disabled={loading} onClick={()=>forget(id)} aria-label={"Forget order "+id.slice(-8)}>Forget</button></div></article>)}</div>}
  {selected&&<form className="sv-panel sv-my-orders-verify" onSubmit={lookup}><h2>Verify order #{selected.slice(-8).toUpperCase()}</h2><p>Enter the phone number used at checkout. The store checks the reference and phone together before showing order details.</p><label>Checkout phone<input required type="tel" autoComplete="tel" maxLength={24} placeholder="Phone number on the order" value={phone} disabled={loading} onChange={e=>setPhone(e.target.value)}/></label><div className="sv-my-orders-actions"><button className="btn" disabled={loading}>{loading?"Verifying…":"Check order status"}</button><button className="outline" type="button" disabled={loading} onClick={()=>{setSelected(null);setPhone("");setError("")}}>Cancel</button></div></form>}
  <p className="sv-my-orders-note">Only order references are saved on this device. Order details are temporarily displayed after verification and are not saved to browser storage. Clearing browser data erases your saved references. For courier progress, use the <a href="#track-order">Track Order</a> page.</p>
 </section>;
}
