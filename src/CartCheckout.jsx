import "./secondary-pages.css";
import {checkoutOptIn} from "./field-performance.jsx";
import Addresses from "./Addresses.jsx";
import "./checkout-guide.css";
import {lifestyleConcept} from "./catalogue-media.js";
import {localImageProps} from "./responsive-images.js";
import {productPath} from "./shop-routing.js";
import manifest from "../public/products/manifest.json";
import {testPayment} from "./test-payment.js";
import {reviewInPaise} from "../api/checkout-review.js";
import {estimate,deliveryTiming,keepPin,readDraft,saveDraft,clearDraft} from "./delivery.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
import {cartUnits,MAX_CART_UNITS,MAX_CART_LINES} from "./cart-utils.js";
import {CopyReference} from "./ShipmentDetails.jsx";
import {prepareTracking,readReferences,addReference,writeReferences} from "./order-references.js";
const money=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:Number.isInteger(value)?0:2,maximumFractionDigits:2}).format(value);
function RemoveItem({row,busy,drop}){
 const dialog=useRef(null);
 return <>
  <button className="outline" type="button" disabled={busy} onClick={()=>dialog.current.showModal()}>Remove</button>
  <dialog ref={dialog} className="sv-remove-dialog" aria-label="Remove item from bag">
   <h2>Remove from your bag?</h2>
   <p>{row.name} · {row.size}</p>
   <div>
    <button type="button" className="outline" autoFocus onClick={()=>dialog.current.close()}>Keep in bag</button>
    <button type="button" className="btn" disabled={busy} onClick={()=>{dialog.current.close();drop(row.code,row.size)}}>Remove item</button>
   </div>
  </dialog>
 </>
}
function CartPicture({product,size}){
 const [failed,setFailed]=useState(false);
 if(!product||failed)return null;
 const src=product.imageUrl||lifestyleConcept(product)||(manifest.codes.includes(product.code)?"/products/"+product.code+".webp":null);
 if(!src)return null;
 return <a className="bag-picture" href={productPath(product.code,size)} aria-label={"View "+product.name}>
  <img src={src} {...localImageProps(src,"68px")} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>
 </a>;
}
function DeliveryFeedback({pin,shipping,checking,complete,retry,shippingPolicy}){
 if(!complete)return null;
 if(!pin)return <p className="pin-guide">Enter your six-digit PIN to check delivery charges and timing.</p>;
 if(!/^[1-9]\d{5}$/.test(pin))return <p className="pin-guide" role="status">Enter six digits starting with 1–9.</p>;
 if(checking||!shipping)return <p role="status">Checking COD delivery coverage…</p>;
 if(!shipping.available)return <div id="bag-pin-feedback" className="form-error sv-pin-feedback" role="status">{shipping.reason||"Delivery unavailable for this PIN."}
  {!shipping.retryable&&<p>Try another PIN or <a href="#contact">ask about delivery</a>.</p>}
  {shipping.retryable&&<button className="outline" type="button" onClick={retry}>Retry delivery check</button>}</div>;
 const destination=[shipping.city,shipping.state].filter(Boolean).join(", ");
 return <div className="pin-result" role="status">
  <strong>COD available for {pin}{destination&&" · "+destination}</strong>
  <span>{shipping.shipping===0?"Free delivery":"Delivery charge "+money(shipping.shipping)}</span>
  {shipping.freeShippingRemaining>0&&<span>Add {money(shipping.freeShippingRemaining)} more for free delivery.</span>}
  <span>{deliveryTiming(shipping,shippingPolicy)}</span>
  {!destination&&<span>Enter your city and state in the delivery details.</span>}
  {!estimate(shipping)&&<span><a href="#shipping-policy">Shipping policy</a> · <a href="#contact">Ask about delivery timing</a></span>}
 </div>;
}
export default function CartCheckout({shippingPolicy,testingStore=false,wishlist,toggleSaved,cart,products,onChange,onCompleted,onCheckoutSignIn}){
 const [emailUpdates,setEmailUpdates]=useState(false);
 const [testNotice,setTestNotice]=useState("");
 const sending=useRef(false),deliveryHeading=useRef(null);
 const [simulations,setSimulations]=useState([]);
 const [account,setAccount]=useState({state:"checking",email:null});
 const testing=account.testing||testingStore;
 const modeChanged=testingStore&&account.state==="signed-in"&&!account.testing;
 const [requestId]=useState(()=>{
  try{
   const saved=sessionStorage.getItem("sv_checkout_request_id");
   if(saved&&/^[0-9a-f-]{36}$/i.test(saved))return saved;
   const value=crypto.randomUUID();sessionStorage.setItem("sv_checkout_request_id",value);return value;
  }catch{return crypto.randomUUID()}
 });
 const [form,setForm]=useState(readDraft);
 const updateDraftField=(key,value)=>{const next={...form,[key]:value};saveDraft(next);setForm(next)};
 const [offers,setOffers]=useState([]);
 const attempt=useRef(0);
 useEffect(()=>{keepPin(form.pincode);saveDraft(form)},[form]);

 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState(null),[quote,setShipping]=useState(null),[checkingPin,setCheckingPin]=useState(false);
 const [couponInput,setCouponInput]=useState(""),[appliedCoupon,setAppliedCoupon]=useState(null),[couponError,setCouponError]=useState(""),[couponBusy,setCouponBusy]=useState(false);
 const [accountRetry,setAccountRetry]=useState(0);
 useEffect(()=>{let active=true;
  fetch("/api/customer/session",{signal:AbortSignal.timeout?.(30000),cache:"no-store",credentials:"same-origin"}).then(async response=>{
   if(response.status===401){if(active)setAccount({state:"signed-out",email:null});return}
   if(!response.ok)throw Error("Unable to check sign-in status");
   const data=await response.json();
   if(typeof data?.email!=="string"||!data.email.trim()||!data.email.includes("@"))throw Error("Invalid session");
   if(active){
    const testing=data.orderMode!=="live";
    setAccount({state:"signed-in",email:data.email,testing,paymentTest:!testing&&data.paymentTest===true,orderEmailAvailable:!testing&&data.orderEmailAvailable===true});
   }
  }).catch(()=>{if(active)setAccount({state:"error",email:null})});
  return()=>{active=false};
 },[accountRetry]);
 const catalog=useMemo(()=>new Map(products.map(p=>[p.code,p])),[products]);
 const rows=cart.map(line=>{const p=catalog.get(line.code);const valid=p?.showPrice===true&&p.sizes?.includes(line.size)&&typeof p.prices?.[line.size]==="number"&&p.prices[line.size]>0&&p.trackInventory===true&&p.availability?.[line.size]===true;return {...line,name:p?.name||line.code,price:valid?p.prices[line.size]:null,maxQuantity:Math.max(0,Math.min(10,p?.maxOrderQuantity?.[line.size]??10))}});
 const total=rows.reduce((sum,r)=>sum+Math.round((r.price??0)*100)*r.quantity,0)/100;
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
 const [retry,setRetry]=useState(0);
 const [priceChanged,setPriceChanged]=useState(false);
 const seen=useRef(new Set());
 function record(stage){
  if(!checkoutOptIn()||seen.current.has(stage))return;
  seen.current.add(stage);
  fetch("/api/checkout-stats",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",keepalive:true,
   headers:{"Content-Type":"application/json"},body:JSON.stringify({stage})}).catch(()=>{});
 }
 const pin=form.pincode;
 const shipping=complete&&quote?.pin===pin&&quote?.subtotal===total?quote:null;
 useEffect(()=>{
  if(cart.length)record("opened");
  if(cart.length&&shipping?.available)record("eligible");
 },[cart.length,shipping?.available]);
 const review=shipping?.available?reviewInPaise(total,shipping.shipping,appliedCoupon?.discount||0):null;
 useEffect(()=>{
  setShipping(null);
  if(!complete||!/^[1-9][0-9]{5}$/.test(pin)){setCheckingPin(false);return}
  const controller=new AbortController();
  const {signal}=controller;
  setCheckingPin(true);
  const timeout=setTimeout(()=>controller.abort(),12000);
  let active=true;
  fetch("/api/shipping/check?pincode="+pin+"&subtotal="+total.toFixed(2),{signal,cache:"no-store"})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(q=>{
    if(!active)return;
    if(typeof q?.available!=="boolean"||(q.available&&(!Number.isFinite(q.shipping)||q.shipping<0)))throw Error();
    setShipping({...q,pin,subtotal:total});
    if(q.available&&typeof q.city==="string"&&typeof q.state==="string"&&q.city.trim()&&q.state.trim()){
     setForm(prev=>prev.pincode===pin?{...prev,city:prev.city||q.city.trim(),state:prev.state||q.state.trim()}:prev);
    }
   }).catch(()=>{
    if(active)setShipping({pin,subtotal:total,available:false,retryable:true,reason:"Delivery check failed. Please try again."});
   }).finally(()=>{clearTimeout(timeout);if(active)setCheckingPin(false)});
  return()=>{active=false;clearTimeout(timeout);controller.abort()};
 },[pin,total,complete,retry]);
 async function applyCoupon(e,code=couponInput){
  e.preventDefault();if(!complete||account.state!=="signed-in"||couponBusy)return;
  code=code.trim().toUpperCase();
  const id=++attempt.current;setCouponBusy(true);setCouponError("");setAppliedCoupon(null);
  try{
   const response=await fetch("/api/customer/coupon/preview",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,subtotal:Math.round(total*100)/100})});
   const value=await response.json().catch(()=>({}));if(!response.ok)throw Error(value.error||"Coupon unavailable");
   if(typeof value.code!=="string"||!value.code.trim()||!Number.isFinite(value.discount)||value.discount<0||value.discount>total)throw Error("Could not verify the coupon discount. Please try again.");
   if(id===attempt.current)setAppliedCoupon({code:value.code,discount:value.discount,subtotal:total});
  }catch(e){if(id===attempt.current)setCouponError(e.message||"Could not apply coupon")}finally{if(id===attempt.current)setCouponBusy(false)}
 }
 function qty(code,size,value){const others=cart.filter(l=>l.code!==code||l.size!==size);const product=catalog.get(code);const available=Math.min(10,MAX_CART_UNITS-cartUnits(others),Math.max(0,product?.maxOrderQuantity?.[size]??10));if(!Number.isInteger(value)||value<1||(value>available&&value>=(cart.find(l=>l.code===code&&l.size===size)?.quantity??0)))return;onChange(cart.map(l=>l.code===code&&l.size===size?{...l,quantity:value}:l))}
 function drop(code,size){onChange(cart.filter(l=>l.code!==code||l.size!==size))}
 async function submit(e){
  e.preventDefault();if(modeChanged||priceChanged||checkingPin||couponBusy||!complete||!shipping?.available||sending.current||account.state!=="signed-in")return;
  sending.current=true;
  setBusy(true);setError("");setTestNotice("");
  try{
   const payload={...form,items:cart,requestId,review,emailUpdates:account.orderEmailAvailable===true&&emailUpdates,couponCode:appliedCoupon?.code||""};
   if(e.nativeEvent.submitter?.value==="test"){
    if(!account.paymentTest)return;
    await testPayment(payload);
    setTestNotice("Test signature verified. No store order or real charge was made.");
    return;
   }
   if(account.testing){
    const response=await fetch("/api/orders/simulate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    const result=await response.json().catch(()=>null);
    if(response.status===401){setSimulations([]);setAccount({state:"signed-out",email:null})}
    if(result?.code==="REVIEW_TOTAL")setPriceChanged(true);
    if(!response.ok||result?.simulation!==true||!["subtotal","discount","shipping","total"].every(k=>Number.isFinite(result[k])&&Math.round(result[k]*100)===review?.[k]))
     throw Error(result?.error||"Test checkout could not be verified. Please reload your bag.");
    setSimulations(previous=>[{subtotal:result.subtotal,shipping:result.shipping,discount:result.discount,total:result.total,units:cartUnits(cart)},...previous].slice(0,5));
    requestAnimationFrame(()=>document.getElementById("sv-test-results")?.focus());
    return;
   }
   payload.orderMode="live";
   record("submitted");
   const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
   const result=await response.json().catch(()=>({}));
   if(result.code==="REVIEW_TOTAL")setPriceChanged(true);
   if(!response.ok){if(response.status===401){attempt.current++;setAppliedCoupon(null);setCouponInput("");setCouponBusy(false);setEmailUpdates(false);setAccount({state:"signed-out",email:null});}throw Error(result.error||"Order request failed")}
   if(!result.orderId||!Number.isFinite(result.total)||!Number.isFinite(result.shipping))throw Error("Order confirmation unavailable. Check saved order references before retrying.");
   record("confirmed");
   clearDraft();setReceipt({...result,timing:deliveryTiming(shipping,shippingPolicy)});try{writeReferences(localStorage,addReference(readReferences(localStorage),result.orderId))}catch{}try{sessionStorage.removeItem("sv_checkout_request_id")}catch{}onCompleted();
  }catch(err){setError(err.message||"Unable to submit order request")}finally{sending.current=false;setBusy(false)}
 }
 if(receipt)return <section className="sv-cart-page">
  <div className="sv-receipt">
   <header><span aria-hidden="true">✓</span><div><h1>Order request received</h1>
    <p>Your cash-on-delivery request is awaiting confirmation. No online payment was taken.</p></div></header>
   <div className="sv-receipt-body">
    <small>ORDER REFERENCE</small>
    <div className="sv-reference-line"><strong>{receipt.orderId}</strong><CopyReference value={receipt.orderId}/></div>
    {receipt.timing&&<p>{receipt.timing}</p>}
    <dl>
     {Number.isFinite(receipt.subtotal)&&<div><dt>Product subtotal</dt><dd>{money(receipt.subtotal)}</dd></div>}
     {receipt.discount>0&&<div><dt>Coupon discount</dt><dd>−{money(receipt.discount)}</dd></div>}
     <div><dt>Delivery charge</dt><dd>{money(receipt.shipping)}</dd></div>
     <div><dt>Order total</dt><dd>{money(receipt.total)}</dd></div>
    </dl>
    {receipt.emailStatus&&<p role="status">{receipt.emailStatus==="accepted"?"Your order update was accepted by the email service.":"We could not confirm the email update. Your order is saved in My Account."}</p>}
    <p>After confirmation, you can print an order copy from My Account. It includes no GST calculation.</p>
    <nav aria-label="Order actions"><a className="btn" href="#track-order" onClick={()=>prepareTracking(receipt.orderId)}>Track order status ↗</a><a className="outline" href="#account">My Account</a><a href="#my-orders">Saved order references</a><a href="#shop">Continue shopping</a></nav>
   </div>
  </div>
 </section>;
 return <section className="sv-cart-page"><div className="page-heading"><h1>Your <em>shopping bag.</em></h1><p>{testing?"Testing only. Use sample delivery details. No payment or shipment will be made.":"Review your items, check delivery and place your Cash on Delivery order."}</p></div>
 {complete&&<div className="sv-bag-jump">
  {review&&!checkingPin&&!priceChanged&&!couponBusy?<span>{testing?"Test total":"Pay on delivery"} <strong>{money(review.total/100)}</strong></span>:<span>Item subtotal <strong>{money(total)}</strong></span>}
  <button type="button" disabled={busy} onClick={()=>{
   deliveryHeading.current?.focus({preventScroll:true});
   deliveryHeading.current?.scrollIntoView({block:"start"});
  }}>Go to delivery <span aria-hidden="true">↓</span></button>
 </div>}
 {cart.length>0&&<ol className="sv-checkout-progress" aria-label="Checkout requirements"><li className={cart.length&&complete?"is-current":""}><span>1</span> Shopping bag <small>{cart.length&&complete?"Ready":"Review items"}</small></li><li className={account.state==="signed-in"?"is-current":""}><span>2</span> Account <small>{account.state==="signed-in"?"Verified":"Sign-in required"}</small></li><li className={shipping?.available&&!checkingPin?"is-current":""}><span>3</span> Delivery coverage <small>{checkingPin?"Checking…":shipping?.available?"Available":"Check PIN"}</small></li></ol>}
 {!cart.length?<div className="empty-feature"><h2>Your bag is empty</h2><p>Choose an available product with a visible price to add it to your bag.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>:
 <div className="sv-cart-layout"><div className="sv-cart-list"><h2>Shopping bag ({rows.length} {rows.length===1?"item":"items"} · {cartUnits(cart)} {cartUnits(cart)===1?"unit":"units"})</h2>{rows.map(r=><div className="sv-cart-line" role="group" aria-label={r.name+" · "+r.size} key={r.code+"|"+r.size}><div className="bag-item"><CartPicture product={catalog.get(r.code)} size={r.size}/><div><strong>{r.name}</strong><small>{r.code} · {r.size}</small><span>{r.price!==null?money(r.price):"Currently unavailable for checkout"}</span></div></div><div className="sv-cart-qty"><span className="sv-qty-label">Quantity{r.maxQuantity<10&&<small> (up to {r.maxQuantity} available)</small>}</span><div className="sv-quantity-stepper"><button type="button" aria-label={"Decrease quantity for "+r.name+" "+r.size} disabled={r.quantity<=1||!r.maxQuantity||busy} onClick={()=>qty(r.code,r.size,r.quantity-1)}>−</button><output aria-label={"Quantity for "+r.name+" "+r.size}>{r.quantity}</output><button type="button" aria-label={"Increase quantity for "+r.name+" "+r.size} disabled={r.quantity>=Math.min(r.maxQuantity,MAX_CART_UNITS-cartUnits(cart.filter(l=>l.code!==r.code||l.size!==r.size)))||busy} onClick={()=>qty(r.code,r.size,r.quantity+1)}>+</button></div><strong className="sv-line-total">{r.price===null?"Unavailable":money(Math.round(r.price*r.quantity*100)/100)}</strong>{r.quantity>r.maxQuantity&&<p className="form-error" role="status">{r.maxQuantity?`Only ${r.maxQuantity} available. Reduce quantity to continue.`:"Out of stock. Remove this pack to continue."}</p>}</div><div className="sv-bag-actions">{catalog.has(r.code)&&<button type="button" className="sv-save-bag" disabled={busy} aria-pressed={wishlist.includes(r.code)} aria-label={(wishlist.includes(r.code)?"Remove from wishlist: ":"Save to wishlist: ")+r.name+" "+r.size} onClick={e=>toggleSaved(e,r.code)}>{wishlist.includes(r.code)?"Saved ✓":"Save to wishlist"}</button>}<RemoveItem row={r} busy={busy} drop={drop}/></div></div>)}<a className="outline" href="#shop">+ Continue shopping</a></div>
 <div className="sv-cart-checkout"><h2 ref={deliveryHeading} tabIndex={-1}>Delivery details</h2>{account.state==="checking"&&<div className="sv-checkout-gate" role="status"><strong>Checking your account…</strong><p>{testing?"Checking sign-in for test checkout.":"Verified sign-in is required to place a COD order."}</p></div>}{account.state==="error"&&<div className="sv-checkout-gate" role="alert"><strong>Unable to verify customer sign-in</strong><p>Check your connection and try again. Your bag will stay here.</p><button type="button" className="outline" onClick={()=>{setAccount({state:"checking",email:null});setAccountRetry(n=>n+1)}}>Retry account check</button></div>}{account.state==="signed-out"&&<div className="sv-checkout-gate"><span className="sv-checkout-gate-icon" aria-hidden="true">♙</span><div><strong>{testing?"Sign in to try checkout":"Sign in to complete your order"}</strong><p>You can fill in delivery details first. They stay in this tab for 30 minutes during sign-in.</p><a className="btn" href="#account" onClick={onCheckoutSignIn}>Sign in to continue checkout ↗</a></div></div>}{account.state==="signed-in"&&<p className="sv-checkout-identity">✓ Signed in as <strong>{account.email}</strong> · <a href="#account">Manage account</a></p>}{account.state==="signed-in"&&<Addresses key={account.email} email={account.email} setForm={setForm} busy={busy}/>}{tooMany&&<p className="form-error" role="alert">A COD request can contain at most 30 units across 20 selections. Reduce quantities to continue.</p>}<form onSubmit={submit}><label>PIN code<input aria-describedby={complete&&!checkingPin&&shipping&&!shipping.available&&/^[1-9]\d{5}$/.test(pin)?"bag-pin-feedback":undefined} disabled={busy} required inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" value={form.pincode} onChange={e=>{const next=e.target.value.replace(/\D/g,"").slice(0,6);if(next!==pin){const draft={...form,pincode:next,city:"",state:""};saveDraft(draft);setForm(draft)}}}/></label><DeliveryFeedback shippingPolicy={shippingPolicy} pin={pin} shipping={shipping} checking={checkingPin} complete={complete} retry={()=>setRetry(v=>v+1)}/><fieldset className="sv-checkout-quote" disabled={busy}><h3 className="sv-checkout-summary-heading">{testing?"Test summary":"Order summary"}</h3><div className="sv-cart-total"><span>Product subtotal</span><strong>{complete?money(total):"Unavailable"}</strong></div>{account.state==="signed-in"&&<div className="sv-coupon-box">{offers.length>0&&!appliedCoupon&&<section className="sv-offers"><strong>Eligible offers</strong>{offers.map(o=><button key={o.code} type="button" disabled={couponBusy||busy} onClick={e=>{setCouponInput(o.code);applyCoupon(e,o.code)}}>Apply {o.code} · Save {money(o.discount)}</button>)}</section>}<label htmlFor="sv-coupon-code">Have a coupon?</label><div><input id="sv-coupon-code" disabled={busy||couponBusy} type="text" autoComplete="off" maxLength={20} placeholder="Enter coupon code" value={couponInput} onKeyDown={e=>{
 if(e.key!=="Enter")return;
 e.preventDefault();
 if(!e.nativeEvent.isComposing&&!e.repeat&&!busy&&!appliedCoupon&&couponInput.trim().length>=4)applyCoupon(e);
}} onChange={e=>{attempt.current++;setCouponBusy(false);setCouponInput(e.target.value.toUpperCase());setAppliedCoupon(null);setCouponError("")}}/><button className="outline" type="button" disabled={!complete||couponBusy||account.state!=="signed-in"||couponInput.trim().length<4} onClick={applyCoupon}>{couponBusy?"Checking…":"Apply"}</button></div>{appliedCoupon&&<p className="sv-coupon-valid" role="status">Coupon {appliedCoupon.code} applied: −{money(appliedCoupon.discount)}. Final eligibility is verified on order placement. <button type="button" onClick={()=>{setAppliedCoupon(null);setCouponInput("")}}>Remove</button></p>}{couponError&&<p className="form-error" role="alert">{couponError}</p>}</div>}{appliedCoupon&&<div className="sv-cart-total"><span>Coupon discount</span><strong>−{money(appliedCoupon.discount)}</strong></div>}<div className="sv-cart-total"><span>COD shipping</span><strong>{shipping?.available?money(shipping.shipping):checkingPin?"Checking…":shipping?"Unavailable":"Enter delivery PIN"}</strong></div>{shipping?.available&&<div className="sv-cart-total sv-payable" aria-live="polite"><span>{testing?"Simulated total":"Total payable on delivery"}</span><strong>{money(review.total/100)}</strong></div>}{shipping?.available&&<p className="pin-guide">Delivery PIN {pin} · {form.city&&form.state?"Confirm your city and state below.":"Complete the address below."}</p>}</fieldset><h3 className="sv-checkout-address-title">Contact &amp; address</h3><fieldset className="sv-checkout-fields" disabled={busy}><div className="sv-cart-fields"><label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={e=>updateDraftField("name",e.target.value)}/></label><label>Mobile number<input required type="tel" minLength={10} maxLength={24} autoComplete="tel" value={form.phone} onChange={e=>updateDraftField("phone",e.target.value)}/></label><label className="wide">Delivery address<textarea required minLength={10} maxLength={300} autoComplete="street-address" value={form.address} onChange={e=>updateDraftField("address",e.target.value)}/></label><label>City<input required minLength={2} maxLength={100} autoComplete="address-level2" value={form.city} onChange={e=>updateDraftField("city",e.target.value)}/></label><label>State<input required minLength={2} maxLength={100} autoComplete="address-level1" value={form.state} onChange={e=>updateDraftField("state",e.target.value)}/></label><label>Notes (optional)<input maxLength={500} value={form.notes} onChange={e=>updateDraftField("notes",e.target.value)}/></label></div><input className="hidden-honeypot" tabIndex={-1} name="website" aria-hidden="true" autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/>{!testing&&account.orderEmailAvailable&&<label className="sv-order-email-choice"><input type="checkbox" checked={emailUpdates} onChange={e=>setEmailUpdates(e.target.checked)}/><span>Email me order and dispatch updates at <strong>{account.email}</strong></span></label>}<p className="sv-cart-caveat">{testing?"This test does not send an order or an email.":"Cash on Delivery only. Your order request is subject to merchant confirmation."} Please read our <a href="#shipping-policy">shipping policy</a>, <a href="#return-policy">return policy</a> and <a href="#privacy-policy">privacy policy</a>.</p>{error&&<p className="form-error" role="alert">{error}</p>}{priceChanged&&<button className="outline" type="button" onClick={()=>window.location.reload()}>Refresh shopping bag</button>}</fieldset>
  <p id="sv-checkout-readiness" className="sv-checkout-readiness" role="status">{modeChanged?"Checkout mode changed. Reload the bag before continuing.":busy?(account.testing?"Checking test totals…":"Submitting your order…"):couponBusy?"Checking the coupon…":priceChanged?"Review the updated total before ordering.":!complete?"Review unavailable items or quantities in your bag.":account.state!=="signed-in"?(testing?"Sign in to run a test.":"Verified sign-in is required to place the order."):checkingPin?"Checking delivery coverage…":!shipping?.available?"Enter a serviceable PIN code to continue.":testing?"Check the delivery details and test total.":"Complete the required delivery details and review your COD total."}</p>
  {account.testing&&<aside className="sv-coupon-box" id="sv-test-results" tabIndex={-1}>
   <strong>Test checkout</strong>
   <p>Stock and coupons stay unchanged. The last five test results are cleared when you leave the bag.</p>
   {simulations.length>0&&<>
    <p role="status">Test completed. No order was placed.</p>
    <ol aria-label="Recent test results">{simulations.map((run,i)=><li key={i}>{i===0&&<span className="sv-latest-test">Latest</span>}{run.units} {run.units===1?"unit":"units"} · {money(run.subtotal)} + {money(run.shipping)} delivery − {money(run.discount)} discount = <strong>{money(run.total)}</strong></li>)}</ol>
    <button type="button" className="outline" onClick={()=>setSimulations([])}>Clear test results</button>
   </>}
  </aside>}
  <button type="submit" aria-describedby="sv-checkout-readiness" className="btn" disabled={modeChanged||account.state!=="signed-in"||busy||couponBusy||!complete||!shipping?.available||checkingPin||priceChanged}>{busy?"Submitting…":testing?"Simulate checkout"+(review?" · "+money(review.total/100):""):review?"Place COD order · "+money(review.total/100):"Place COD order"}</button>
 {!testing&&account.paymentTest&&<aside className="sv-coupon-box">
  <strong>Razorpay sandbox</strong>
  <p>Use test details only. This will not place an order.</p>
  <button type="submit" className="outline" value="test" disabled={busy||couponBusy||!review||checkingPin||priceChanged}>Test online payment</button>
  {testNotice&&<p role="status">{testNotice}</p>}
 </aside>}</form></div></div>}
 </section>;
}
