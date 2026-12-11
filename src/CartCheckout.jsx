import React,{useEffect,useMemo,useRef,useState} from "react";
import {cartUnits,MAX_CART_UNITS,MAX_CART_LINES} from "./cart-utils.js";
import {readReferences,addReference,writeReferences} from "./order-references.js";
const money=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(value);
export default function CartCheckout({cart,products,onChange,onCompleted}){
 const sending=useRef(false);
 const [account,setAccount]=useState({state:"checking",email:null});
 const [requestId]=useState(()=>{
  try{
   const saved=sessionStorage.getItem("sv_checkout_request_id");
   if(saved&&/^[0-9a-f-]{36}$/i.test(saved))return saved;
   const value=crypto.randomUUID();sessionStorage.setItem("sv_checkout_request_id",value);return value;
  }catch{return crypto.randomUUID()}
 });
 const [form,setForm]=useState({name:"",phone:"",address:"",city:"",state:"",pincode:"",notes:"",website:""});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState(null),[shipping,setShipping]=useState(null),[checkingPin,setCheckingPin]=useState(false);
 useEffect(()=>{let active=true;
  fetch("/api/customer/session",{cache:"no-store",credentials:"same-origin"}).then(async response=>{
   if(response.status===401){if(active)setAccount({state:"signed-out",email:null});return}
   if(!response.ok)throw Error("Unable to check sign-in status");
   const data=await response.json();
   if(active)setAccount({state:"signed-in",email:data.email});
  }).catch(()=>{if(active)setAccount({state:"error",email:null})});
  return()=>{active=false};
 },[]);
 const catalog=useMemo(()=>new Map(products.map(p=>[p.code,p])),[products]);
 const rows=cart.map(line=>{const p=catalog.get(line.code);const valid=p?.showPrice===true&&p.sizes?.includes(line.size)&&typeof p.prices?.[line.size]==="number"&&p.prices[line.size]>0&&p.trackInventory===true&&p.availability?.[line.size]===true;return {...line,name:p?.name||line.code,price:valid?p.prices[line.size]:null}});
 const total=rows.reduce((sum,r)=>sum+(r.price??0)*r.quantity,0);
 const tooMany=cartUnits(cart)>MAX_CART_UNITS||cart.length>MAX_CART_LINES;
 const complete=rows.length>0&&!tooMany&&rows.every(r=>r.price!==null);
 useEffect(()=>{let active=true;setShipping(null);if(!complete||!/^[1-9][0-9]{5}$/.test(form.pincode)){setCheckingPin(false);return()=>{active=false}}setCheckingPin(true);fetch("/api/shipping/check?pincode="+encodeURIComponent(form.pincode)+"&subtotal="+encodeURIComponent(total.toFixed(2))).then(r=>r.json()).then(q=>{if(active)setShipping(q)}).catch(()=>{if(active)setShipping({available:false,reason:"Delivery verification is temporarily unavailable"})}).finally(()=>{if(active)setCheckingPin(false)});return()=>{active=false}},[form.pincode,total,complete]);
 function qty(code,size,value){const others=cart.filter(l=>l.code!==code||l.size!==size);const available=Math.min(10,MAX_CART_UNITS-cartUnits(others));if(value<1||value>available)return;onChange(cart.map(l=>l.code===code&&l.size===size?{...l,quantity:value}:l))}
 function drop(code,size){onChange(cart.filter(l=>l.code!==code||l.size!==size))}
 async function submit(e){
  e.preventDefault();if(!complete||!shipping?.available||sending.current||account.state!=="signed-in")return;
  sending.current=true;
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,items:cart,requestId})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok){if(response.status===401)setAccount({state:"signed-out",email:null});throw Error(result.error||"Order request failed")}
   setReceipt(result);try{writeReferences(localStorage,addReference(readReferences(localStorage),result.orderId))}catch{}try{sessionStorage.removeItem("sv_checkout_request_id")}catch{}onCompleted();
  }catch(err){setError(err.message||"Unable to submit order request")}finally{sending.current=false;setBusy(false)}
 }
 if(receipt)return <section className="sv-cart-page"><div className="sv-cart-success" role="status"><span>✓</span><h1>Order request received</h1><p>Thank you. Your cash-on-delivery request is awaiting confirmation. No online payment was taken.</p><p><strong>Reference:</strong> {receipt.orderId}</p><p><strong>Order total:</strong> {money(receipt.total)}</p><p>We will contact you to confirm availability, shipping and final delivery arrangements.</p><a className="btn" href="#track-order">Track order status ↗</a><a className="outline" href="#my-orders">View My Orders ↗</a><a className="outline" href="#shop">Continue shopping ↗</a></div></section>;
 return <section className="sv-cart-page"><div className="page-heading"><p className="eyebrow">YOUR SHOPPING BAG</p><h1>Review your <em>cart.</em></h1><p>Browse and add fragrances freely. Sign in with Google or verified email before placing a Cash on Delivery order.</p></div>
 {!cart.length?<div className="empty-feature"><h2>Your bag is empty</h2><p>Choose a fragrance with a visible price to add it to your bag.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>:
 <div className="sv-cart-layout"><div className="sv-cart-list"><h2>Shopping bag ({rows.length})</h2>{rows.map(r=><div className="sv-cart-line" key={r.code+"|"+r.size}><div><strong>{r.name}</strong><small>{r.code} · {r.size}</small><span>{r.price!==null?money(r.price):"Currently unavailable for checkout"}</span></div><div className="sv-cart-qty"><label>Quantity<select aria-label={"Quantity for "+r.name+" "+r.size} value={r.quantity} onChange={e=>qty(r.code,r.size,Number(e.target.value))}>{Array.from({length:Math.max(1,Math.min(10,MAX_CART_UNITS-cartUnits(cart.filter(l=>l.code!==r.code||l.size!==r.size))))},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label><button className="outline" type="button" onClick={()=>drop(r.code,r.size)}>Remove</button></div></div>)}<a className="outline" href="#shop">+ Continue shopping</a></div>
 <div className="sv-cart-checkout"><h2>Delivery details</h2>{account.state==="checking"&&<div className="sv-checkout-gate" role="status"><strong>Checking your account…</strong><p>Verified sign-in is required to place a COD order.</p></div>}{account.state==="error"&&<div className="sv-checkout-gate" role="alert"><strong>Unable to verify customer sign-in</strong><p>Check your connection and reload your shopping bag before ordering.</p><button type="button" className="outline" onClick={()=>window.location.reload()}>Retry account check</button></div>}{account.state==="signed-out"&&<div className="sv-checkout-gate"><span className="sv-checkout-gate-icon" aria-hidden="true">♙</span><div><strong>Sign in to complete your order</strong><p>Google Sign-In or email verification is required before placing a COD order. Your shopping bag stays saved during sign-in.</p><a className="btn" href="#account">Sign in / Create account ↗</a></div></div>}{account.state==="signed-in"&&<p className="sv-checkout-identity">✓ Signed in as <strong>{account.email}</strong> · <a href="#account">Manage account</a></p>}{tooMany&&<p className="form-error" role="alert">A COD request can contain at most 30 bottles across 20 selections. Reduce your quantities to continue.</p>}<form onSubmit={submit}><fieldset className="sv-checkout-fields" disabled={account.state!=="signed-in"}><div className="sv-cart-fields"><label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Mobile number<input required type="tel" minLength={10} maxLength={24} autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label className="wide">Delivery address<textarea required minLength={10} maxLength={300} autoComplete="street-address" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>City<input required minLength={2} maxLength={100} autoComplete="address-level2" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>State<input required minLength={2} maxLength={100} autoComplete="address-level1" value={form.state} onChange={e=>setForm({...form,state:e.target.value})}/></label><label>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={form.pincode} onChange={e=>setForm({...form,pincode:e.target.value})}/></label><label>Notes (optional)<input maxLength={500} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><input className="hidden-honeypot" tabIndex={-1} name="website" aria-hidden="true" autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/><div className="sv-cart-total"><span>Product subtotal</span><strong>{complete?money(total):"Unavailable"}</strong></div><div className="sv-cart-total"><span>COD shipping</span><strong>{shipping?.available?money(shipping.shipping):"Enter delivery PIN"}</strong></div>{shipping?.available&&<div className="sv-cart-total"><span>Total on delivery</span><strong>{money(total+shipping.shipping)}</strong></div>}{checkingPin&&<p role="status">Checking COD delivery coverage…</p>}{shipping&&!shipping.available&&<p className="form-error" role="status">{shipping.reason}</p>}<p className="sv-cart-caveat">Cash on Delivery only. No online payment is collected. The order request remains subject to merchant confirmation. Please read our <a href="#shipping-policy">shipping policy</a>, <a href="#return-policy">return policy</a> and <a href="#privacy-policy">privacy policy</a>.</p>{error&&<p className="form-error" role="alert">{error}</p>}</fieldset><button className="btn" disabled={account.state!=="signed-in"||busy||!complete||!shipping?.available||checkingPin}>{busy?"Submitting…":"Place COD order request ↗"}</button></form></div></div>}
 </section>;
}
