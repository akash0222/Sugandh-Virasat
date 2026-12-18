export const preference="sv_measure_v1";
export function optedIn(){
 try{return localStorage.getItem(preference)==="yes"}catch{return false}
}
export function checkoutOptIn(){
 try{return localStorage.getItem("sv_checkout_metrics")==="yes"}catch{return false}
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
