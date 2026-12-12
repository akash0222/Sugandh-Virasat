import React,{useEffect,useRef,useState} from "react";
import {defaultStorefrontContent} from "../api/storefront-content.js";

const newBanner=()=>({id:"banner_"+Date.now().toString(36),title:"",subtitle:"",imageUrl:"",href:"#shop",enabled:false});
export default function AdminStorefront(){
 const [data,setData]=useState(defaultStorefrontContent),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(""),[retry,setRetry]=useState(0);
 const original=useRef("");
 useEffect(()=>{let live=true;setLoaded(false);setError("");setMessage("");
  fetch("/api/admin/storefront/content",{credentials:"same-origin",cache:"no-store"}).then(async response=>{
   const body=await response.json().catch(()=>({}));if(!response.ok)throw Error(body.error||"Could not load storefront settings");return body;
  }).then(value=>{if(!live)return;if(!value?.announcement||!Array.isArray(value.banners))throw Error("Storefront settings response is incomplete");setData(value);original.current=JSON.stringify(value);setLoaded(true)})
    .catch(e=>{if(live)setError("Could not load storefront settings: "+e.message+". Saving has been disabled.")});
  return()=>{live=false};
 },[retry]);
 const dirty=loaded&&JSON.stringify(data)!==original.current;
 useEffect(()=>{const warn=event=>{if(dirty){event.preventDefault();event.returnValue=""}};window.addEventListener("beforeunload",warn);return()=>window.removeEventListener("beforeunload",warn)},[dirty]);
 function modifyBanner(id,patch){setMessage("");setData(current=>({...current,banners:current.banners.map(b=>b.id===id?{...b,...patch}:b)}))}
 async function save(event){
  event.preventDefault();if(!loaded||busy)return;
  setBusy(true);setError("");setMessage("");
  try{
   const response=await fetch("/api/admin/storefront/content",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
   const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||"Save failed");
   original.current=JSON.stringify(data);setMessage("Homepage content saved. Customers may see updates after the cache refresh.");
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className="sv-admin-storefront">
  <div className="sv-page-title"><div><small>STOREFRONT PRESENTATION</small><h1>Homepage content</h1><p>Manage your announcement and promotional banners. Use verified offers and genuine product photography.</p></div></div>
  {error&&<p role="alert" className="sv-alert error">{error}</p>}{message&&<p role="status" className="sv-alert success">{message}</p>}
  {!loaded?<div className="sv-panel"><p>Homepage settings are unavailable. Changes cannot be saved until the current settings load.</p><button className="sv-secondary" type="button" onClick={()=>setRetry(n=>n+1)}>Retry loading</button></div>:
  <form className="sv-panel sv-storefront-editor" onSubmit={save}>
   <div className="sv-panel-heading"><div><small>ANNOUNCEMENT</small><h2>Top announcement bar</h2></div></div>
   <label className="sv-storefront-check"><input type="checkbox" checked={data.announcement.enabled} onChange={e=>setData(current=>({...current,announcement:{...current.announcement,enabled:e.target.checked}}))}/> Show announcement</label>
   <label>Announcement message<input type="text" maxLength={180} value={data.announcement.text} placeholder="A confirmed store update or offer" onChange={e=>setData(current=>({...current,announcement:{...current.announcement,text:e.target.value}}))}/></label>
   <div className="sv-panel-heading"><div><small>PROMOTIONS</small><h2>Homepage banners</h2></div><button type="button" className="sv-secondary" disabled={busy||data.banners.length>=5} onClick={()=>setData(current=>({...current,banners:[...current.banners,newBanner()]}))}>+ Add banner</button></div>
   <p className="sv-muted">Up to five banners. Only enabled banners appear publicly. Leave the image URL blank for a branded text layout; use actual merchant-owned images when available.</p>
   {data.banners.map((b,index)=><fieldset className="sv-storefront-banner-editor" key={b.id}><legend>Banner {index+1}</legend><div className="sv-storefront-banner-actions"><label className="sv-storefront-check"><input type="checkbox" checked={b.enabled} onChange={e=>modifyBanner(b.id,{enabled:e.target.checked})}/> Published</label><button type="button" className="sv-secondary" disabled={busy} onClick={()=>setData(current=>({...current,banners:current.banners.filter(x=>x.id!==b.id)}))}>Remove</button></div>
    <label>Headline<input type="text" maxLength={90} value={b.title} onChange={e=>modifyBanner(b.id,{title:e.target.value})} placeholder="Verified promotion headline"/></label>
    <label>Description<textarea rows={2} maxLength={220} value={b.subtitle} onChange={e=>modifyBanner(b.id,{subtitle:e.target.value})}/></label>
    <label>Actual image URL (HTTPS, optional)<input type="url" value={b.imageUrl} placeholder="https://..." onChange={e=>modifyBanner(b.id,{imageUrl:e.target.value})}/></label>
    <label>Destination<select value={b.href} onChange={e=>modifyBanner(b.id,{href:e.target.value})}>{[["#shop","Shop"],["#gallery","Collections"],["#about","Our Story"],["#contact","Contact"],["#home","Homepage"]].map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label>
   </fieldset>)}
   {!data.banners.length&&<p className="sv-muted">No promotional banners added. The standard homepage hero will remain visible.</p>}
   <div className="sv-storefront-save"><span>{dirty?"Unsaved changes":"All changes saved"}</span><button type="submit" className="sv-primary" disabled={busy||!dirty}>{busy?"Saving…":"Save homepage content"}</button></div>
  </form>}
 </section>;
}
