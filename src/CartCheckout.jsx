import {deliveryTiming,keepPin,readDraft,saveDraft,clearDraft} from "./delivery.js";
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
 const [form,setForm]=useState(readDraft);
 const [offers,setOffers]=useState([]);
 const attempt=useRef(0);
 useEffect(()=>{keepPin(form.pincode);saveDraft(form)},[form]);

 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState(null),[shipping,setShipping]=useState(null),[checkingPin,setCheckingPin]=useState(false);
 const [couponInput,setCouponInput]=useState(""),[appliedCoupon,setAppliedCoupon]=useState(null),[couponError,setCouponError]=useState(""),[couponBusy,setCouponBusy]=useState(false);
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
 const rows=cart.map(line=>{const p=catalog.get(line.code);const valid=p?.showPrice===true&&p.sizes?.includes(line.size)&&typeof p.prices?.[line.size]==="number"&&p.prices[line.size]>0&&p.trackInventory===true&&p.availability?.[line.size]===true;return {...line,name:p?.name||line.code,price:valid?p.prices[line.size]:null,maxQuantity:Math.max(0,Math.min(10,p?.maxOrderQuantity?.[line.size]??10))}});
 const total=rows.reduce((sum,r)=>sum+(r.price??0)*r.quantity,0);
 const tooMany=cartUnits(cart)>MAX_CART_UNITS||cart.length>MAX_CART_LINES;
 const complete=rows.length>0&&!tooMany&&rows.every(r=>r.price!==null&&r.quantity<=r.maxQuantity);
 useEffect(()=>{
  setOffers([]);
  if(!complete||account.state!=="signed-in")return;
  const controller=new AbortController();
  fetch("/api/customer/coupon/offers?subtotal="+total.toFixed(2),{signal:controller.signal,cache:"no-store"})
   .then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted&&Array.isArray(data?.items))setOffers(data.items)}).catch(()=>{});
  return()=>controller.abort();
 },[total,complete,account.state]);
 useEffect(()=>{attempt.current++;setCouponBusy(false);setAppliedCoupon(null);setCouponError("");},[total,cart]);
 useEffect(()=>{let active=true;setShipping(null);if(!complete||!/^[1-9][0-9]{5}$/.test(form.pincode)){setCheckingPin(false);return()=>{active=false}}setCheckingPin(true);fetch("/api/shipping/check?pincode="+encodeURIComponent(form.pincode)+"&subtotal="+encodeURIComponent(total.toFixed(2))).then(r=>r.json()).then(q=>{if(active){
  setShipping(q);
  if(q.available&&q.city&&q.state)setForm(prev=>prev.pincode===form.pincode?{...prev,city:prev.city||q.city,state:prev.state||q.state}:prev);
 }}).catch(()=>{if(active)setShipping({available:false,reason:"Delivery verification is temporarily unavailable"})}).finally(()=>{if(active)setCheckingPin(false)});return()=>{active=false}},[form.pincode,total,complete]);
 async function applyCoupon(e,code=couponInput){
  e.preventDefault();if(!complete||account.state!=="signed-in"||couponBusy)return;
  const id=++attempt.current;setCouponBusy(true);setCouponError("");setAppliedCoupon(null);
  try{
   const response=await fetch("/api/customer/coupon/preview",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,subtotal:Math.round(total*100)/100})});
   const value=await response.json().catch(()=>({}));if(!response.ok)throw Error(value.error||"Coupon unavailable");
   if(id===attempt.current)setAppliedCoupon({code:value.code,discount:value.discount,subtotal:total});
  }catch(e){if(id===attempt.current)setCouponError(e.message||"Could not apply coupon")}finally{if(id===attempt.current)setCouponBusy(false)}
 }
 function qty(code,size,value){const others=cart.filter(l=>l.code!==code||l.size!==size);const product=catalog.get(code);const available=Math.min(10,MAX_CART_UNITS-cartUnits(others),Math.max(0,product?.maxOrderQuantity?.[size]??10));if(!Number.isInteger(value)||value<1||value>available)return;onChange(cart.map(l=>l.code===code&&l.size===size?{...l,quantity:value}:l))}
 function drop(code,size){onChange(cart.filter(l=>l.code!==code||l.size!==size))}
 async function submit(e){
  e.preventDefault();if(couponBusy||!complete||!shipping?.available||sending.current||account.state!=="signed-in")return;
  sending.current=true;
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,items:cart,requestId,couponCode:appliedCoupon?.code||""})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok){if(response.status===401)setAccount({state:"signed-out",email:null});throw Error(result.error||"Order request failed")}
   clearDraft();setReceipt(result);try{writeReferences(localStorage,addReference(readReferences(localStorage),result.orderId))}catch{}try{sessionStorage.removeItem("sv_checkout_request_id")}catch{}onCompleted();
  }catch(err){setError(err.message||"Unable to submit order request")}finally{sending.current=false;setBusy(false)}
 }
 if(receipt)return <section className="sv-cart-page"><div className="sv-cart-success" role="status"><span>✓</span><h1>Order request received</h1><p>Thank you. Your cash-on-delivery request is awaiting confirmation. No online payment was taken.</p><p><strong>Reference:</strong> {receipt.orderId}</p>{receipt.discount>0&&<p><strong>Coupon discount:</strong> −{money(receipt.discount)}</p>}<p><strong>Order total:</strong> {money(receipt.total)}</p><p>We will contact you to confirm availability, shipping and final delivery arrangements.</p><a className="btn" href="#track-order">Track order status ↗</a><a className="outline" href="#my-orders">View My Orders ↗</a><a className="outline" href="#shop">Continue shopping ↗</a></div></section>;
 return <section className="sv-cart-page"><div className="page-heading"><p className="eyebrow">YOUR SHOPPING BAG</p><h1>Review your <em>cart.</em></h1><p>Browse and add products freely. Sign in with Google or verified email before placing a Cash on Delivery order.</p></div>
 <ol className="sv-checkout-progress" aria-label="Checkout progress"><li className="is-current" aria-current="step"><span>1</span> Shopping bag</li><li className={account.state==="signed-in"?"is-current":""}><span>2</span> Delivery details</li><li className={complete&&shipping?.available&&account.state==="signed-in"?"is-current":""}><span>3</span> Place COD order</li></ol>
 {!cart.length?<div className="empty-feature"><h2>Your bag is empty</h2><p>Choose an available product with a visible price to add it to your bag.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>:
 <div className="sv-cart-layout"><div className="sv-cart-list"><h2>Shopping bag ({rows.length} {rows.length===1?"item":"items"} · {cartUnits(cart)} {cartUnits(cart)===1?"unit":"units"})</h2><p className="sv-cart-quantity-note">Adjust the quantity of each product below. Totals and delivery charges update automatically.</p>{rows.map(r=><div className="sv-cart-line" key={r.code+"|"+r.size}><div><strong>{r.name}</strong><small>{r.code} · {r.size}</small><span>{r.price!==null?money(r.price):"Currently unavailable for checkout"}</span></div><div className="sv-cart-qty"><span className="sv-qty-label">Quantity{r.maxQuantity<10&&<small> (up to {r.maxQuantity} available)</small>}</span><div className="sv-quantity-stepper"><button type="button" aria-label={"Decrease quantity for "+r.name+" "+r.size} disabled={r.quantity<=1||busy} onClick={()=>qty(r.code,r.size,r.quantity-1)}>−</button><output aria-label={"Quantity for "+r.name+" "+r.size}>{r.quantity}</output><button type="button" aria-label={"Increase quantity for "+r.name+" "+r.size} disabled={r.quantity>=Math.min(r.maxQuantity,MAX_CART_UNITS-cartUnits(cart.filter(l=>l.code!==r.code||l.size!==r.size)))||busy} onClick={()=>qty(r.code,r.size,r.quantity+1)}>+</button></div><strong className="sv-line-total">{r.price===null?"Unavailable":money(Math.round(r.price*r.quantity*100)/100)}</strong>{r.quantity>r.maxQuantity&&<p className="form-error" role="status">Only {r.maxQuantity} available. Reduce quantity to continue.</p>}<button className="outline" type="button" disabled={busy} onClick={()=>{if(window.confirm("Remove "+r.name+" ("+r.size+") from your bag?"))drop(r.code,r.size)}}>Remove</button></div></div>)}<a className="outline" href="#shop">+ Continue shopping</a></div>
 <div className="sv-cart-checkout"><h2>Delivery details</h2>{account.state==="checking"&&<div className="sv-checkout-gate" role="status"><strong>Checking your account…</strong><p>Verified sign-in is required to place a COD order.</p></div>}{account.state==="error"&&<div className="sv-checkout-gate" role="alert"><strong>Unable to verify customer sign-in</strong><p>Check your connection and reload your shopping bag before ordering.</p><button type="button" className="outline" onClick={()=>window.location.reload()}>Retry account check</button></div>}{account.state==="signed-out"&&<div className="sv-checkout-gate"><span className="sv-checkout-gate-icon" aria-hidden="true">♙</span><div><strong>Sign in to complete your order</strong><p>Google Sign-In or email verification is required before placing a COD order. Your shopping bag stays saved during sign-in.</p><a className="btn" href="#account">Sign in / Create account ↗</a></div></div>}{account.state==="signed-in"&&<p className="sv-checkout-identity">✓ Signed in as <strong>{account.email}</strong> · <a href="#account">Manage account</a></p>}{tooMany&&<p className="form-error" role="alert">A COD request can contain at most 30 units across 20 selections. Reduce quantities to continue.</p>}<form onSubmit={submit}><label>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={form.pincode} onChange={e=>setForm({...form,pincode:e.target.value.replace(/\D/g,""),city:"",state:""})}/></label>{shipping?.available&&<p role="status">{deliveryTiming(shipping)}</p>}<fieldset className="sv-checkout-fields" disabled={account.state!=="signed-in"}><div className="sv-cart-fields"><label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Mobile number<input required type="tel" minLength={10} maxLength={24} autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label className="wide">Delivery address<textarea required minLength={10} maxLength={300} autoComplete="street-address" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>City<input required minLength={2} maxLength={100} autoComplete="address-level2" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>State<input required minLength={2} maxLength={100} autoComplete="address-level1" value={form.state} onChange={e=>setForm({...form,state:e.target.value})}/></label><label>Notes (optional)<input maxLength={500} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><input className="hidden-honeypot" tabIndex={-1} name="website" aria-hidden="true" autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/><div className="sv-cart-total"><span>Product subtotal</span><strong>{complete?money(total):"Unavailable"}</strong></div><div className="sv-coupon-box">{offers.length>0&&!appliedCoupon&&<section className="sv-offers"><strong>Eligible offers</strong>{offers.map(o=><button key={o.code} type="button" disabled={couponBusy||busy} onClick={e=>{setCouponInput(o.code);applyCoupon(e,o.code)}}>Apply {o.code} · Save {money(o.discount)}</button>)}</section>}<label htmlFor="sv-coupon-code">Have a coupon?</label><div><input id="sv-coupon-code" disabled={busy||couponBusy} type="text" autoComplete="off" maxLength={20} placeholder="Enter coupon code" value={couponInput} onChange={e=>{setCouponInput(e.target.value.toUpperCase());setAppliedCoupon(null);setCouponError("")}}/><button className="outline" type="button" disabled={!complete||couponBusy||account.state!=="signed-in"||couponInput.trim().length<4} onClick={applyCoupon}>{couponBusy?"Checking…":"Apply"}</button></div>{appliedCoupon&&<p className="sv-coupon-valid" role="status">Coupon {appliedCoupon.code} applied: −{money(appliedCoupon.discount)}. Final eligibility is verified on order placement. <button type="button" onClick={()=>{setAppliedCoupon(null);setCouponInput("")}}>Remove</button></p>}{couponError&&<p className="form-error" role="alert">{couponError}</p>}</div>{appliedCoupon&&<div className="sv-cart-total"><span>Coupon discount</span><strong>−{money(appliedCoupon.discount)}</strong></div>}<div className="sv-cart-total"><span>COD shipping</span><strong>{shipping?.available?money(shipping.shipping):"Enter delivery PIN"}</strong></div>{shipping?.available&&<div className="sv-cart-total sv-payable" aria-live="polite"><span>Total payable on delivery</span><strong>{money(Math.round((total-(appliedCoupon?.discount||0)+shipping.shipping)*100)/100)}</strong></div>}{checkingPin&&<p role="status">Checking COD delivery coverage…</p>}{shipping&&!shipping.available&&<p className="form-error" role="status">{shipping.reason}</p>}<p className="sv-cart-caveat">Cash on Delivery only. No online payment is collected. The order request remains subject to merchant confirmation. Please read our <a href="#shipping-policy">shipping policy</a>, <a href="#return-policy">return policy</a> and <a href="#privacy-policy">privacy policy</a>.</p>{error&&<p className="form-error" role="alert">{error}</p>}</fieldset><button className="btn" disabled={account.state!=="signed-in"||busy||couponBusy||!complete||!shipping?.available||checkingPin}>{busy?"Submitting…":"Place COD order request ↗"}</button></form></div></div>}
 </section>;
}
