import React,{useEffect,useRef,useState} from "react";
import {sanitizeCodes} from "./customer-collections.js";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n)||0);
async function call(path,options={}){
 const response=await fetch(path,{credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},...options});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||"Request failed");
 return data;
}
export default function CustomerAccount(){
 const googleButton=useRef(null);
 const [config,setConfig]=useState({googleEnabled:false,emailEnabled:false,googleClientId:null});
 const [checking,setChecking]=useState(true),[email,setEmail]=useState(""),[code,setCode]=useState(""),[step,setStep]=useState("email"),[verified,setVerified]=useState(null);
 const [orders,setOrders]=useState([]),[codes,setCodes]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{let alive=true;Promise.allSettled([call("/api/customer/config"),call("/api/customer/session")]).then(results=>{
  if(!alive)return;
  if(results[0].status==="fulfilled")setConfig(results[0].value);
  if(results[1].status==="fulfilled")setVerified(results[1].value.email);
 }).finally(()=>{if(alive)setChecking(false)});return()=>{alive=false}},[]);
 useEffect(()=>{
  if(!config.googleEnabled||!config.googleClientId||verified||checking)return;
  let active=true;
  function setup(){
   if(!active||!googleButton.current||!window.google?.accounts?.id)return;
   window.google.accounts.id.initialize({client_id:config.googleClientId,callback:async response=>{
    setBusy(true);setError("");setNotice("");
    try{const result=await call("/api/customer/google",{method:"POST",body:JSON.stringify({credential:response.credential})});if(active)setVerified(result.email)}
    catch(e){if(active)setError(e.message)}finally{if(active)setBusy(false)}
   }});
   googleButton.current.replaceChildren();
   window.google.accounts.id.renderButton(googleButton.current,{theme:"outline",size:"large",text:"signin_with",width:260});
  }
  let script=document.querySelector('script[data-sv-google="true"]');
  if(!script){script=document.createElement("script");script.src="https://accounts.google.com/gsi/client";script.async=true;script.defer=true;script.dataset.svGoogle="true";document.head.appendChild(script)}
  script.addEventListener("load",setup);setup();
  return()=>{active=false;script.removeEventListener("load",setup)};
 },[config.googleClientId,config.googleEnabled,verified,checking]);
 useEffect(()=>{if(!verified)return;let active=true;
  Promise.all([call("/api/customer/orders"),call("/api/customer/wishlist")]).then(([o,w])=>{if(active){setOrders(o.items||[]);setCodes(w.codes||[])}}).catch(e=>{if(active)setError(e.message)});
  return()=>{active=false};
 },[verified]);
 async function run(action){setBusy(true);setError("");setNotice("");try{await action()}catch(e){setError(e.message)}finally{setBusy(false)}}
 function requestCode(e){e.preventDefault();run(async()=>{await call("/api/customer/email/send",{method:"POST",body:JSON.stringify({email})});setStep("code");setNotice("Check your email for a six-digit verification code.")})}
 function verify(e){e.preventDefault();run(async()=>{const result=await call("/api/customer/email/check",{method:"POST",body:JSON.stringify({email,code})});setCode("");setVerified(result.email)})}
 function signOut(){run(async()=>{await call("/api/customer/logout",{method:"POST"});setVerified(null);setOrders([]);setCodes([]);setEmail("");setStep("email");setNotice("Signed out.")})}
 function uploadWishlist(){run(async()=>{let local=[];try{local=sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]"))}catch{}const merged=sanitizeCodes([...codes,...local]);const result=await call("/api/customer/wishlist",{method:"PUT",body:JSON.stringify({codes:merged})});setCodes(result.codes);setNotice("Wishlist saved to your account.")})}
 function useCloudWishlist(){run(async()=>{localStorage.setItem("sv_wishlist",JSON.stringify(codes));window.dispatchEvent(new Event("sv-wishlist-sync"));setNotice("Account wishlist loaded on this device.")})}
 return <section className="section-block sv-customer-account">
  <div className="page-heading"><p className="eyebrow">YOUR FRAGRANCE ACCOUNT</p><h1>My <em>account.</em></h1><p>Sign in with Google or verified email to access your COD purchases and saved fragrances across devices. Guest checkout remains available.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p role="status" className="form-success">{notice}</p>}
  {checking?<p role="status">Checking customer sign-in…</p>:verified?<div className="sv-account-content">
   <div className="sv-panel sv-account-panel"><div className="sv-account-heading"><div><h2>Signed in</h2><p>Verified email: {verified}</p></div><button type="button" className="outline" onClick={signOut} disabled={busy}>Sign out</button></div></div>
   <div className="sv-panel sv-account-panel"><h2>Order history ({orders.length})</h2><p>Orders placed while signed in to this account will appear here. Guest purchases are not automatically associated with an email address.</p>{orders.length?<div className="sv-account-orders">{orders.map(o=><article key={o.id} className="sv-account-order"><div><strong>#{o.id.slice(-8).toUpperCase()}</strong><small>{o.createdAt?new Date(o.createdAt).toLocaleDateString("en-IN"):""} · {o.status}</small><p>{o.items.map(i=>i.quantity+" × "+i.name+" ("+i.size+")").join(", ")}</p></div><strong>{money(o.total)}</strong></article>)}</div>:<p>No signed-in COD orders found yet.</p>}<a href="#my-orders">Track existing guest orders by reference ↗</a></div>
   <div className="sv-panel sv-account-panel"><h2>Your account wishlist ({codes.length})</h2><p>Saved fragrance codes: {codes.length?codes.join(", "):"None saved yet."}</p><div className="sv-account-actions"><button className="outline" disabled={busy} onClick={uploadWishlist}>Save this device's wishlist to account</button><button className="outline" disabled={busy} onClick={useCloudWishlist}>Use account wishlist on this device</button></div><small>Wishlist synchronization is optional. Existing device items are not silently overwritten.</small></div>
  </div>:<div className="sv-panel sv-account-panel">
   <h2>Customer sign-in</h2>
   {!config.googleEnabled&&!config.emailEnabled?<><p>Account login is not configured yet. You can still place COD orders and track them without an account.</p><a className="btn" href="#my-orders">Open My Orders ↗</a></>:<>
    {config.googleEnabled&&<div className="sv-google-login"><h3>Continue with Google</h3><div ref={googleButton} aria-label="Google sign-in button"/><small>{busy?"Signing in…":"Uses your verified Google account email."}</small></div>}
    {config.emailEnabled&&<div className="sv-email-login">{config.googleEnabled&&<p className="sv-muted">Or use email verification</p>}{step==="email"?<form onSubmit={requestCode}><h3>Sign in with email</h3><label>Email address<input type="email" required autoComplete="email" value={email} maxLength={254} placeholder="you@example.com" onChange={e=>setEmail(e.target.value)}/></label><button className="btn" disabled={busy}>{busy?"Sending…":"Send email code"}</button></form>:<form onSubmit={verify}><h3>Verify email code</h3><p>Enter the six-digit code sent to your email. Codes expire after 10 minutes.</p><label>Verification code<input inputMode="numeric" pattern="[0-9]{6}" required maxLength={6} autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)}/></label><div className="sv-account-actions"><button className="btn" disabled={busy}>{busy?"Verifying…":"Verify and sign in"}</button><button type="button" className="outline" onClick={()=>{setStep("email");setCode("");setError("")}}>Change email</button></div></form>}</div>}
   </>}
  </div>}
  <p className="sv-account-footnote">Never share your email verification code. Order history is private to the authenticated account; prior guest orders remain accessible through reference-based tracking. Cash on delivery remains the only payment method.</p>
 </section>;
}
