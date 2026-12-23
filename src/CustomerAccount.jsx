import "./secondary-pages.css";
import {AccountShipment} from "./ShipmentDetails.jsx";
import Addresses from "./Addresses.jsx";
import {cleanReference,prepareTracking} from "./order-references.js";
import {clearDraft} from "./delivery.js";
import React,{useEffect,useRef,useState} from "react";
import {sanitizeCodes} from "./customer-collections.js";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n)||0);
async function call(path,options={}){
 const response=await fetch(path,{...(!options.method?{signal:AbortSignal.timeout?.(30000)}:{}),credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},...options});
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw Object.assign(Error(data?.error||"Request failed"),{status:response.status});
 if(!data||typeof data!=="object")throw Error("Invalid account response. Please refresh.");
 return data;
}
function verifiedEmail(data){
 if(typeof data?.email!=="string"||!data.email.trim()||!data.email.includes("@"))throw Error("Sign-in could not be verified. Please retry.");
 return data.email;
}
function openPanel(id){
 const panel=document.getElementById(id);
 if(!panel)return;
 const header=document.querySelector(".site-header");
 panel.style.scrollMarginTop=Math.ceil(header?.getBoundingClientRect().height||0)+16+"px";
 panel.focus({preventScroll:true});
 panel.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
}
export default function CustomerAccount({onSignedIn,checkout=false}){
 const googleButton=useRef(null);
 const [config,setConfig]=useState({googleEnabled:false,emailEnabled:false,googleClientId:null});
 const [authAttempt,setAuthAttempt]=useState(0),[configState,setConfigState]=useState("loading"),[sessionUnavailable,setSessionUnavailable]=useState(false),[googleState,setGoogleState]=useState("loading"),[googleAttempt,setGoogleAttempt]=useState(0);
 const [checking,setChecking]=useState(true),[email,setEmail]=useState(""),[code,setCode]=useState(""),[step,setStep]=useState("email"),[verified,setVerified]=useState(null);
 const [orders,setOrders]=useState([]),[returns,setReturns]=useState([]),[returnReasons,setReturnReasons]=useState({}),[codes,setCodes]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [orderQuery,setOrderQuery]=useState("");
 const [orderStatus,setOrderStatus]=useState("All");
 const [refreshCount,setRefreshCount]=useState(0),[showAllOrders,setShowAllOrders]=useState(false),[ordersLoading,setOrdersLoading]=useState(true);
 useEffect(()=>{
  let alive=true;setChecking(true);setConfigState("loading");setSessionUnavailable(false);setError("");
  Promise.allSettled([call("/api/customer/config"),call("/api/customer/session")]).then(results=>{
   if(!alive)return;
   const [options,session]=results;
   if(options.status==="fulfilled"&&typeof options.value.emailEnabled==="boolean"&&typeof options.value.googleEnabled==="boolean"&&(!options.value.googleEnabled||typeof options.value.googleClientId==="string"&&options.value.googleClientId.trim())){
    setConfig(options.value);setConfigState("ready");
   }else setConfigState("error");
   if(session.status==="fulfilled"){
    try{setVerified(verifiedEmail(session.value));onSignedIn?.()}catch{setSessionUnavailable(true)}
   }else if(session.reason?.status!==401)setSessionUnavailable(true);
   else setVerified(null);
  }).finally(()=>{if(alive)setChecking(false)});
  return()=>{alive=false};
 },[authAttempt]);
 useEffect(()=>{
  if(configState!=="ready"||!config.googleEnabled||!config.googleClientId||verified||checking||sessionUnavailable)return;
  let active=true,submitting=false;setGoogleState("loading");
  let timeout;
  function failed(){if(active){clearTimeout(timeout);setGoogleState("error")}}
  function setup(){
   if(!active||!googleButton.current||!window.google?.accounts?.id)return;
   try{
    window.google.accounts.id.initialize({client_id:config.googleClientId,callback:async response=>{
     if(!active||submitting)return;
     if(typeof response?.credential!=="string"||!response.credential.trim()){
      setError("Google sign-in was incomplete. Please try again.");return;
     }
     submitting=true;
     setBusy(true);setError("");setNotice("");
     try{const result=await call("/api/customer/google",{method:"POST",body:JSON.stringify({credential:response.credential})});if(active){setVerified(verifiedEmail(result));onSignedIn?.()}}
     catch(e){if(active)setError(e.message)}finally{submitting=false;if(active)setBusy(false)}
    }});
    googleButton.current.replaceChildren();
    window.google.accounts.id.renderButton(googleButton.current,{theme:"outline",size:"large",text:"signin_with",width:Math.min(260,googleButton.current.clientWidth||260)});
    clearTimeout(timeout);setGoogleState("ready");
   }catch{failed()}
  }
  let script=document.querySelector('script[data-sv-google="true"]');
  if(!script){script=document.createElement("script");script.src="https://accounts.google.com/gsi/client";script.async=true;script.defer=true;script.dataset.svGoogle="true";document.head.appendChild(script)}
  script.addEventListener("load",setup);script.addEventListener("error",failed);
  timeout=setTimeout(failed,12000);setup();
  return()=>{active=false;clearTimeout(timeout);script.removeEventListener("load",setup);script.removeEventListener("error",failed)};
 },[configState,config.googleClientId,config.googleEnabled,verified,checking,sessionUnavailable,googleAttempt]);
 function retryGoogle(){
  if(!window.google?.accounts?.id)document.querySelector('script[data-sv-google="true"]')?.remove();
  setGoogleAttempt(n=>n+1);
 }
 const [failedPanels,setFailedPanels]=useState([]);
 const wishlistReady=verified&&!ordersLoading&&!failedPanels.includes("wishlist");
 useEffect(()=>{if(!verified)return;let active=true;setOrdersLoading(true);setFailedPanels([]);
  const panels=[["orders","items",setOrders],["wishlist","codes",setCodes],["returns","items",setReturns]];
  Promise.all(panels.map(async ([name,key,update])=>{
   try{
    const data=await call("/api/customer/"+name);
    if(!Array.isArray(data[key]))throw Error("Incomplete response");
    if(active)update(data[key]);
   }catch{
    if(active)setFailedPanels(current=>[...current,name]);
   }
  })).finally(()=>{if(active)setOrdersLoading(false)});
  return()=>{active=false};
 },[verified,refreshCount]);
 async function run(action){setBusy(true);setError("");setNotice("");try{await action()}catch(e){setError(e.message)}finally{setBusy(false)}}
 const [resendIn,setResendIn]=useState(0),resendAfter=useRef(0);
 useEffect(()=>{
  if(step!=="code"||verified||resendIn<=0)return;
  const timer=setTimeout(()=>setResendIn(Math.max(0,Math.ceil((resendAfter.current-Date.now())/1000))),1000);
  return ()=>clearTimeout(timer);
 },[step,verified,resendIn]);
 function requestCode(e){e.preventDefault();run(async()=>{await call("/api/customer/email/send",{method:"POST",body:JSON.stringify({email})});setStep("code");setCode("");resendAfter.current=Date.now()+60000;setResendIn(60);setNotice("Check your email for a six-digit verification code.")})}
 function verify(e){e.preventDefault();run(async()=>{const result=await call("/api/customer/email/check",{method:"POST",body:JSON.stringify({email,code})});const confirmed=verifiedEmail(result);setCode("");setVerified(confirmed);onSignedIn?.()})}
 function cancelOrder(id){
  if(!window.confirm("Request cancellation of order #"+id.slice(-8).toUpperCase()+"? The store will review it before dispatch."))return;
  run(async()=>{
   await call("/api/customer/orders/"+id+"/cancellation",{method:"POST"});
   setOrders(items=>items.map(o=>o.id===id?{...o,canRequestCancellation:false,cancellation:"Requested"}:o));
   setNotice("Cancellation requested. Your order is awaiting review.");
  });
 }
 function signOut(){run(async()=>{await call("/api/customer/logout",{method:"POST"});clearDraft();setOrdersLoading(true);setFailedPanels([]);setVerified(null);setOrders([]);setOrderQuery("");setOrderStatus("All");setShowAllOrders(false);setReturns([]);setCodes([]);setEmail("");setStep("email");setNotice("Signed out.")})}
 function requestReturn(e,orderId){
  e.preventDefault();
  const reason=(returnReasons[orderId]||"").trim();
  run(async()=>{
   const result=await call("/api/customer/returns",{method:"POST",body:JSON.stringify({orderId,reason})});
   setNotice(result.message||"Return request submitted for review.");
   setReturnReasons(values=>({...values,[orderId]:""}));
   setRefreshCount(i=>i+1);
  });
 }
 function uploadWishlist(){run(async()=>{let local=[];try{local=sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]"))}catch{}const merged=sanitizeCodes([...codes,...local]);const result=await call("/api/customer/wishlist",{method:"PUT",body:JSON.stringify({codes:merged})});if(!Array.isArray(result.codes))throw Error("Could not verify the saved wishlist. Refresh to check.");setCodes(result.codes);setNotice("Wishlist saved to your account.")})}
 function useCloudWishlist(){run(async()=>{localStorage.setItem("sv_wishlist",JSON.stringify(codes));window.dispatchEvent(new Event("sv-wishlist-sync"));setNotice("Account wishlist loaded on this device.")})}
 const orderStatuses=[...new Set(orders.map(o=>o.status).filter(Boolean))];
 const activeOrderStatus=orderStatuses.includes(orderStatus)?orderStatus:"All";
 const searchOrders=orders.length>1&&!ordersLoading&&!failedPanels.includes("orders");
 const term=searchOrders?orderQuery.trim().toLowerCase():"";
 const filteredOrders=orders.filter(o=>
  (activeOrderStatus==="All"||o.status===activeOrderStatus)&&
  (!term||[o.id,"Order #"+o.id.slice(-8),o.dispatch?.trackingNumber||"",o.dispatch?.courier||"",...o.items.map(i=>i.name)].some(value=>String(value).toLowerCase().includes(term)))
 );
 return <section className="section-block sv-customer-account">
  <div className="page-heading"><h1>My <em>account.</em></h1><p>{verified?"View your COD purchases and manage saved fragrances.":checkout?"Sign in to return to your bag and review your COD order.":"Sign in to view your orders and saved fragrances."}</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p role="status" className="form-success">{notice}</p>}
  {checking?<p role="status">Checking customer sign-in…</p>:verified?<div className="sv-account-content sv-account-dashboard">
   <div className="sv-account-welcome"><div className="sv-account-avatar" aria-hidden="true">{verified[0]?.toUpperCase()}</div><div className="sv-account-welcome-copy"><h2>Welcome back.</h2><p>Signed in as <strong>{verified}</strong></p><a className="sv-account-checkout-link" href="#cart">Return to shopping bag ↗</a></div><button type="button" className="outline sv-account-signout" onClick={signOut} disabled={busy}>Sign out</button></div>
   <div className="sv-account-overview" aria-label="Account overview">
    <button type="button" onClick={()=>openPanel("account-orders")} className="sv-account-stat"><span aria-hidden="true">▤</span><strong>{failedPanels.includes("orders")||ordersLoading?"—":orders.length}</strong><small>Account orders</small><span className="sv-account-stat-link">View history ↗</span></button>
    <button type="button" onClick={()=>openPanel("account-wishlist")} className="sv-account-stat"><span aria-hidden="true">♡</span><strong>{wishlistReady?codes.length:"—"}</strong><small>Cloud wishlist items</small><span className="sv-account-stat-link">Manage wishlist ↗</span></button>
    <a href="#my-orders" className="sv-account-stat"><span aria-hidden="true">⌕</span><strong>Track</strong><small>Saved order references</small><span className="sv-account-stat-link">View device references ↗</span></a>
   </div>
   <Addresses email={verified} key={verified}/>
   <div className="sv-account-dashboard-grid">
    <section tabIndex={-1} id="account-orders" className="sv-panel sv-account-panel sv-account-orders-panel" aria-labelledby="account-orders-heading"><div className="sv-account-panel-header"><div><span className="eyebrow">PURCHASE HISTORY</span><h2 id="account-orders-heading">Recent orders</h2></div><button type="button" className="sv-account-refresh" disabled={ordersLoading||busy} onClick={()=>{setError("");setRefreshCount(n=>n+1)}}>{ordersLoading?"Refreshing…":"↻ Refresh"}</button></div>
     {searchOrders&&<div className="sv-order-tools">
      <label>Find an order<input type="search" placeholder="Order, product or courier" autoComplete="off" value={orderQuery} onChange={e=>{setOrderQuery(e.target.value);setShowAllOrders(false)}}/></label>
      <label>Filter orders by status<select value={activeOrderStatus} onChange={e=>{setOrderStatus(e.target.value);setShowAllOrders(false)}}><option value="All">All statuses</option>{orderStatuses.map(status=><option key={status} value={status}>{status}</option>)}</select></label>
      <small role="status">{filteredOrders.length} of {orders.length} orders</small>
      {(orderQuery||activeOrderStatus!=="All")&&<button type="button" className="outline" onClick={()=>{setOrderQuery("");setOrderStatus("All");setShowAllOrders(false)}}>Clear filters</button>}
     </div>}
     {searchOrders&&!filteredOrders.length&&<p>No orders match these filters.</p>}
     {failedPanels.includes("orders")?<p role="alert">Order history unavailable. Refresh to retry.</p>:ordersLoading&&!orders.length?<p className="sv-account-loading" role="status">Loading your orders…</p>:orders.length?<div className="sv-account-orders">{(showAllOrders?filteredOrders:filteredOrders.slice(0,5)).map(o=><article key={o.id} className="sv-account-order"><div><strong>Order #{o.id.slice(-8).toUpperCase()}</strong><small>{o.createdAt?new Date(o.createdAt).toLocaleDateString("en-IN"):""} · <span className={"sv-account-order-status sv-account-order-status-"+String(o.status||"New").toLowerCase()}>{o.status}</span></small><p>{o.items.map(i=>i.quantity+" × "+i.name+" ("+i.size+")").join(", ")}</p>
     {!ordersLoading&&<AccountShipment order={o}/>}
     {!ordersLoading&&cleanReference(o.id)&&<button type="button" className="outline" aria-label={"Track order ending "+o.id.slice(-8)} onClick={()=>{prepareTracking(o.id);location.hash="track-order"}}>Track order</button>}
     {!ordersLoading&&o.canRequestCancellation&&<button className="outline" disabled={busy} onClick={()=>cancelOrder(o.id)}>Request cancellation</button>}
     {o.cancellation&&<p role="status">Cancellation: {o.cancellation}</p>}
     {ordersLoading?null:failedPanels.includes("returns")?(o.status==="Delivered"&&<p>Return status unavailable. Refresh to retry.</p>):returns.find(r=>r.orderId===o.id)?<p className="sv-account-return-status" role="status">Return: <strong>{returns.find(r=>r.orderId===o.id)?.status}</strong></p>:o.status==="Delivered"&&!o.canReturn?<p>{o.returnUntil?"Online return window closed.":"Delivery date unavailable."} <a href="#contact">Contact support</a></p>:o.status==="Delivered"&&<form className="sv-account-return-form" onSubmit={e=>requestReturn(e,o.id)}><small>Request by {new Date(o.returnUntil).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})} IST</small><label>Request return (merchant approval required)<textarea required rows={2} minLength={15} maxLength={800} placeholder="Describe the reason for returning this delivered order" value={returnReasons[o.id]||""} onChange={e=>setReturnReasons(v=>({...v,[o.id]:e.target.value}))}/></label><small>{Math.max(0,15-(returnReasons[o.id]||"").trim().length)||"Minimum met"}{(returnReasons[o.id]||"").trim().length<15?" more characters required":""}</small><button className="outline" type="submit" disabled={busy||(returnReasons[o.id]||"").trim().length<15}>Submit return request</button><small>Subject to the published <a href="#return-policy">return policy</a>; submission is not an approval or refund.</small></form>}
    </div><strong>{money(o.total)}</strong></article>)}</div>:<div className="sv-account-empty"><div aria-hidden="true" className="sv-account-empty-icon">▤</div><h3>No account orders yet</h3><p>Orders placed while signed in will appear here. Previous guest orders can still be tracked with their reference and checkout phone.</p><div className="sv-account-actions"><a className="btn" href="#shop">Explore fragrances ↗</a><a className="outline" href="#my-orders">Find saved reference</a></div></div>}
     {filteredOrders.length>5&&<button type="button" className="sv-account-show-more" onClick={()=>setShowAllOrders(v=>!v)}>{showAllOrders?"Show recent five":"View all "+filteredOrders.length+" orders"} ↗</button>}
    </section>
    <aside className="sv-account-side">
     <section tabIndex={-1} id="account-wishlist" className="sv-panel sv-account-panel" aria-labelledby="account-wishlist-heading"><div className="sv-account-panel-header"><div><span className="eyebrow">SAVED FRAGRANCES</span><h2 id="account-wishlist-heading">My wishlist</h2></div><a className="sv-account-inline-link" href="#wishlist">Browse saved ↗</a></div>{failedPanels.includes("wishlist")&&<button type="button" className="outline" disabled={busy||ordersLoading} onClick={()=>setRefreshCount(n=>n+1)}>Retry wishlist</button>}<p>{failedPanels.includes("wishlist")?"Account wishlist unavailable. Refresh to retry.":ordersLoading?"Checking your wishlist…":codes.length?codes.length+(codes.length===1?" fragrance":" fragrances")+" saved in your account.":"Your account wishlist is empty. Save favourites while browsing our collection."}</p><div className="sv-account-actions"><button type="button" className="outline" disabled={busy||!wishlistReady} onClick={uploadWishlist}>Save device wishlist</button><button type="button" className="outline" disabled={busy||!wishlistReady} onClick={useCloudWishlist}>Load account wishlist</button></div><small>Sync is optional; device favourites are not overwritten automatically.</small></section>
     <section className="sv-panel sv-account-panel sv-account-help"><span className="eyebrow">NEED ASSISTANCE?</span><h2>We're here to help.</h2><p>Check an order's delivery status or contact us about a fragrance.</p><div className="sv-account-quick-links"><a href="#track-order">Track an order ↗</a><a href="#my-orders">Saved order references ↗</a><a href="#contact">Contact us ↗</a></div></section>
    </aside>
   </div>
   <p className="sv-account-privacy-note">Only COD orders placed while signed in to this account appear here. Older guest orders are not automatically linked by email.</p>
  </div>:<div className="sv-account-signin-layout"><figure><img src="/campaign/atelier-collection.webp" alt="Illustrative attar, rose water and incense arrangement" loading="lazy"/></figure><div className="sv-panel sv-account-panel">
   <h2>Customer sign-in</h2>{checkout&&<a className="outline" href="#cart">Back to bag</a>}
   {configState==="error"||sessionUnavailable?<div className="sv-signin-recovery"><p role="alert">{sessionUnavailable?"We could not verify your customer session. Please retry before signing in.":"Sign-in options could not load. Please retry."}</p><button type="button" className="outline" onClick={()=>setAuthAttempt(n=>n+1)}>Retry sign-in check</button></div>:!config.googleEnabled&&!config.emailEnabled?<div className="sv-signin-recovery"><p>Sign-in is unavailable. You can still browse and track previous orders. New COD orders require sign-in.</p><a className="outline" href="#contact">Contact support</a></div>:<>
    {config.googleEnabled&&<div className="sv-google-login"><h3>Continue with Google</h3><div ref={googleButton} aria-busy={busy} role="group" aria-label="Google sign-in button"/>{googleState==="loading"&&<p role="status">Loading Google sign-in…</p>}{googleState==="error"?<div className="sv-signin-recovery"><p role="alert">Google sign-in could not load. Check your connection and retry.</p><button type="button" className="outline" onClick={retryGoogle}>Retry Google sign-in</button>{config.emailEnabled?<p>Or use the email form below.</p>:<p>Still unable to sign in? <a href="#contact">Contact support</a></p>}</div>:<small>{busy?"Signing in…":"Uses your verified Google account email."}</small>}</div>}
    {config.emailEnabled&&<div className="sv-email-login">{config.googleEnabled&&<p className="sv-muted">Or use email verification</p>}{step==="email"?<form onSubmit={requestCode}><h3>Sign in with email</h3><label>Email address<input type="email" required autoComplete="email" value={email} maxLength={254} placeholder="you@example.com" onChange={e=>setEmail(e.target.value)}/></label><button className="btn" disabled={busy}>{busy?"Sending…":"Send email code"}</button></form>:<form onSubmit={verify}><h3>Verify email code</h3><p>Enter the latest six-digit code for <strong style={{overflowWrap:"anywhere"}}>{email}</strong>. It expires in 10 minutes.</p><label>Verification code<input inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)}/></label><div className="sv-account-actions"><button className="btn" disabled={busy}>{busy?"Verifying…":"Verify and sign in"}</button><button type="button" className="outline" onClick={()=>{setStep("email");setCode("");setError("");setNotice("")}}>Change email</button><button type="button" className="outline" disabled={busy||resendIn>0} onClick={requestCode}>{resendIn?"Resend in "+resendIn+"s":"Resend code"}</button></div></form>}</div>}
   </>}
  </div></div>}
  {!checking&&!verified&&<nav className="sv-order-navigation" aria-label="Order help without sign-in"><a className="outline" href="#my-orders">Saved order references</a><a className="outline" href="#track-order">Track by order reference</a></nav>}
  <p className="sv-account-footnote">{config.emailEnabled&&!verified&&"Never share your email verification code. "}Order history is private to the authenticated account; prior guest orders remain accessible through reference-based tracking. Cash on delivery remains the only payment method.</p>
 </section>;
}

