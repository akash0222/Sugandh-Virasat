import React,{useState} from "react";
const preference="sv_measure_v1";
export function optedIn(){
 try{return localStorage.getItem(preference)==="yes"}catch{return false}
}
export function checkoutOptIn(){
 try{return localStorage.getItem("sv_checkout_metrics")==="yes"}catch{return false}
}
export function MeasurementChoice(){
 const [checkout,setCheckout]=useState(checkoutOptIn);
 const [enabled,setEnabled]=useState(optedIn),[error,setError]=useState(false);
 return <section aria-label="Performance measurement">
  <h2>Optional performance measurement</h2>
  <p>Help us measure loading speed, responsiveness and layout stability. On future full page loads, this browser can send the page type, metric and performance band to our store. We keep daily counts for about 30 days. The measurement does not include your name, product code or order details.</p>
  <label><input type="checkbox" checked={enabled} onChange={event=>{
   const value=event.target.checked;
   try{if(value)localStorage.setItem(preference,"yes");else localStorage.removeItem(preference);setEnabled(value);setError(false)}
   catch{setError(true)}
  }}/> Share performance measurements from this browser</label>
  <h2>Optional checkout analytics</h2>
  <p>Help us find checkout problems. We count bag visits, eligible deliveries, submissions and successful COD requests for about 30 days. Only the stage is sent, without contact details, item names or order numbers.</p>
  <label><input type="checkbox" checked={checkout} onChange={e=>{
   try{const value=e.target.checked;localStorage.setItem("sv_checkout_metrics",value?"yes":"no");setCheckout(value);setError(false)}
   catch{setError(true)}
  }}/> Share checkout stages from this browser</label>
  {error&&<p role="alert">This browser could not save your preference.</p>}
 </section>
}
export function observeVisit(page){
 if(!["home","product","shop"].includes(page)||!optedIn())return;
 const entry=location.href;
 let active=true;
 const stop=()=>{active=false};
 const restore=e=>{if(e.persisted)stop()};
 window.addEventListener("pageshow",restore);
 import("web-vitals").then(({onLCP,onINP,onCLS})=>{
  if(!active)return;
  function send({name,rating}){
   if(!active||entry!==location.href||!optedIn())return;
   fetch("/api/field-performance",{method:"POST",credentials:"omit",referrerPolicy:"no-referrer",
    headers:{"Content-Type":"application/json"},keepalive:true,
    body:JSON.stringify({page,metric:name,band:rating})}).catch(()=>{});
  }
  onLCP(send);onINP(send);onCLS(send);
 }).catch(()=>{});
 return ()=>{stop();window.removeEventListener("pageshow",restore)};
}
