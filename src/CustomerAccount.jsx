import React,{useEffect,useState} from "react";
import {readReferences} from "./order-references.js";
import {sanitizeCodes} from "./customer-collections.js";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n)||0);
async function call(path,options={}){
 const response=await fetch(path,{credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},...options});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(data.error||"Request failed");
 return data;
}
export default function CustomerAccount(){
 const [enabled,setEnabled]=useState(false),[checking,setChecking]=useState(true),[phone,setPhone]=useState(""),[code,setCode]=useState(""),[step,setStep]=useState("phone"),[verified,setVerified]=useState(null);
 const [orders,setOrders]=useState([]),[codes,setCodes]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 useEffect(()=>{let alive=true;Promise.allSettled([call("/api/customer/config"),call("/api/customer/session")]).then(results=>{
  if(!alive)return;
  if(results[0].status==="fulfilled")setEnabled(results[0].value.otpEnabled===true);
  if(results[1].status==="fulfilled")setVerified(results[1].value.phone);
 }).finally(()=>{if(alive)setChecking(false)});return()=>{alive=false}},[]);
 useEffect(()=>{if(!verified)return;let active=true;
  Promise.all([call("/api/customer/orders"),call("/api/customer/wishlist")]).then(([o,w])=>{if(active){setOrders(o.items||[]);setCodes(w.codes||[])}}).catch(e=>{if(active)setError(e.message)});
  return()=>{active=false};
 },[verified]);
 async function run(action){setBusy(true);setError("");setNotice("");try{await action()}catch(e){setError(e.message)}finally{setBusy(false)}}
 function requestCode(e){e.preventDefault();run(async()=>{await call("/api/customer/otp/send",{method:"POST",body:JSON.stringify({phone})});setStep("code");setNotice("SMS code sent to the number entered.")})}
 function verify(e){e.preventDefault();run(async()=>{const result=await call("/api/customer/otp/check",{method:"POST",body:JSON.stringify({phone,code})});setCode("");setVerified(result.phone)})}
 function signOut(){run(async()=>{await call("/api/customer/logout",{method:"POST"});setVerified(null);setOrders([]);setCodes([]);setPhone("");setStep("phone");setNotice("Signed out.")})}
 function uploadWishlist(){run(async()=>{const local=sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]"));const merged=sanitizeCodes([...codes,...local]);const result=await call("/api/customer/wishlist",{method:"PUT",body:JSON.stringify({codes:merged})});setCodes(result.codes);setNotice("Wishlist saved to your account.")})}
 function useCloudWishlist(){run(async()=>{localStorage.setItem("sv_wishlist",JSON.stringify(codes));window.dispatchEvent(new Event("sv-wishlist-sync"));setNotice("Account wishlist loaded on this device.")})}
 return <section className="section-block sv-customer-account">
  <div className="page-heading"><p className="eyebrow">YOUR FRAGRANCE ACCOUNT</p><h1>My <em>account.</em></h1><p>Use an SMS-verified mobile number to access COD order history across devices. Guest checkout remains available without signing in.</p></div>
  {error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p role="status" className="form-success">{notice}</p>}
  {checking?<p role="status">Checking customer sign-in…</p>:verified?<div className="sv-account-content">
   <div className="sv-panel sv-account-panel"><div className="sv-account-heading"><div><h2>Signed in</h2><p>Verified mobile: {verified}</p></div><button type="button" className="outline" onClick={signOut} disabled={busy}>Sign out</button></div></div>
   <div className="sv-panel sv-account-panel"><h2>Order history ({orders.length})</h2><p>Showing up to 100 COD orders associated with this verified mobile number. Status is recorded by the store team.</p>{orders.length?<div className="sv-account-orders">{orders.map(o=><article key={o.id} className="sv-account-order"><div><strong>#{o.id.slice(-8).toUpperCase()}</strong><small>{o.createdAt?new Date(o.createdAt).toLocaleDateString("en-IN"):""} · {o.status}</small><p>{o.items.map(i=>i.quantity+" × "+i.name+" ("+i.size+")").join(", ")}</p></div><strong>{money(o.total)}</strong></article>)}</div>:<p>No matching COD orders found. Older orders placed with another number will not appear automatically.</p>}<a href="#my-orders">View device-saved order references ↗</a></div>
   <div className="sv-panel sv-account-panel"><h2>Your account wishlist ({codes.length})</h2><p>Product codes in your account: {codes.length?codes.join(", "):"None saved yet."}</p><div className="sv-account-actions"><button className="outline" disabled={busy} onClick={uploadWishlist}>Save this device's wishlist to account</button><button className="outline" disabled={busy} onClick={useCloudWishlist}>Use account wishlist on this device</button></div><small>Account wishlist updates are manual in this phase. Existing locally saved items are never silently discarded.</small></div>
  </div>:<div className="sv-panel sv-account-panel">
   {!enabled?<><h2>Customer SMS login is not enabled yet</h2><p>Secure phone verification requires a configured SMS provider. You can continue to use guest checkout, My Orders and order tracking without an account.</p><a className="btn" href="#my-orders">Open My Orders ↗</a></>:step==="phone"?<form onSubmit={requestCode}><h2>Sign in with mobile OTP</h2><label>Indian mobile number<input type="tel" required autoComplete="tel" value={phone} maxLength={20} placeholder="+91 9876543210" onChange={e=>setPhone(e.target.value)}/></label><button className="btn" disabled={busy}>{busy?"Sending…":"Send verification code"}</button></form>:<form onSubmit={verify}><h2>Verify SMS code</h2><p>Enter the one-time code sent to the mobile number you supplied.</p><label>Verification code<input inputMode="numeric" pattern="[0-9]{4,10}" required maxLength={10} autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)}/></label><div className="sv-account-actions"><button className="btn" disabled={busy}>{busy?"Verifying…":"Verify and sign in"}</button><button type="button" className="outline" onClick={()=>{setStep("phone");setCode("");setError("")}}>Change number</button></div></form>}
  </div>}
  <p className="sv-account-footnote">Never share your OTP. Orders are shown only after verified sign-in; SMS verification availability depends on the configured delivery provider. COD remains the only payment method.</p>
 </section>;
}
