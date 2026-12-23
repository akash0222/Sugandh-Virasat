import {supportContacts} from "./storefront.js";
import React,{useEffect,useState} from "react";

export default function AdminBusinessSettings({section="categories",guard}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState(""),[version,setVersion]=useState(0);
 const [saved,setSaved]=useState(null),[loading,setLoading]=useState(true);
 const dirty=!!data&&JSON.stringify(data)!==saved;
 useEffect(()=>{
  guard.current=()=>({dirty,busy});
  return()=>{guard.current=null};
 },[guard,dirty,busy]);
 useEffect(()=>{let live=true;setLoading(true);setData(null);setError("");
  fetch("/api/admin/business-settings",{credentials:"same-origin",cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Unable to load settings");return d}).then(d=>{if(live){if(!Array.isArray(d?.categories)||!d.categories.every(c=>typeof c?.name==="string")||!d.profile||typeof d.profile!=="object"||Array.isArray(d.profile))throw Error("Invalid configuration response");setData(d);setSaved(JSON.stringify(d))}}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}
 },[version]);
 const updateCategory=(name,patch)=>setData(d=>({...d,categories:d.categories.map(cat=>cat.name===name?{...cat,...patch}:cat)}));
 const updateProfile=(name,value)=>setData(d=>({...d,profile:{...d.profile,[name]:value}}));
 async function save(e){
  e.preventDefault();if(!data||busy)return;
  setBusy(true);setError("");setSuccess("");
  try{
   const r=await fetch("/api/admin/business-settings",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({profile:data.profile,categories:data.categories})});
   const d=await r.json().catch(()=>({}));if(!r.ok||d?.ok!==true)throw Error(d?.error||"Could not confirm the save. Your edits are still here.");
   setSaved(JSON.stringify(data));
   setSuccess("Settings saved. Public changes may take up to a minute to refresh.");
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 const categories=section==="categories";
 return <section className="sv-admin-business">
  <div className="sv-page-title"><div><small>{categories?"CATALOGUE PRESENTATION":"BUSINESS INFORMATION"}</small><h1>{categories?"Category Management":"Business Profile & Invoice Settings"}</h1><p>{categories?"Manage how existing product categories appear on the homepage. Product classification and checkout pack types stay unchanged.":"Printed order copies use the seller details saved at checkout. No GST is calculated."}</p></div></div>
  {error&&<div className="sv-alert error" role="alert">{error}</div>}{success&&<div className="sv-alert success" role="status">{success}</div>}
  {loading?<p role="status">Loading current settings…</p>:!data?<div className="sv-panel"><p>Current settings must load before edits can be saved.</p><button className="sv-secondary" type="button" onClick={()=>setVersion(n=>n+1)}>Retry loading</button></div>:
  <form className="sv-panel sv-business-settings" onSubmit={save} onChange={()=>setSuccess("")}>
   {categories?<div className="sv-business-category-list">{data.categories.map(cat=><div className="sv-business-category-item" key={cat.name}><div><strong>{cat.name}</strong><label><input type="checkbox" checked={cat.enabled} disabled={busy} onChange={e=>updateCategory(cat.name,{enabled:e.target.checked})}/> Show on homepage</label></div><label>Category photograph URL (HTTPS)<input type="url" disabled={busy} value={cat.imageUrl} placeholder="https://..." onChange={e=>updateCategory(cat.name,{imageUrl:e.target.value})}/></label></div>)}</div>:<div className="sv-business-profile-fields">
    {(!data.profile.supportEmail?.trim()||!data.profile.supportPhone?.trim())&&<p className="sv-muted" role="status">Blank contact fields use default values. Verify the public contact details before publishing. Current preview · {supportContacts(data.profile).email} · {supportContacts(data.profile).phone}</p>}
    {[["displayName","Business / trading name"],["supportEmail","Customer support email"],["supportPhone","Customer support phone"],["businessAddress","Business address"],["gstin","GSTIN (only if registered)"],["invoicePrefix","Order invoice prefix"]].map(([field,label])=><label key={field}>{label}{field==="businessAddress"?<textarea rows={3} disabled={busy} value={data.profile[field]||""} onChange={e=>updateProfile(field,e.target.value)}/>:<input type={field==="supportEmail"?"email":field==="supportPhone"?"tel":"text"} disabled={busy} value={data.profile[field]||""} onChange={e=>updateProfile(field,e.target.value)} />}</label>)}<p className="sv-muted">Each new order copy uses this prefix and the full order ID. Seller details are saved when the buyer checks out.</p>
    <p className="sv-muted"><strong>Order emails · </strong>{data.orderEmailAvailable===true?"Configured. Buyers can choose email updates during checkout.":data.orderEmailAvailable===false?"Off. Configure the Resend API key and a verified sender in the backend to offer updates at checkout.":"Configuration unavailable."}</p></div>}
   <div className="sv-business-save">{dirty&&<small role="status">Unsaved changes</small>}<button type="submit" className="sv-primary" disabled={busy}>{busy?"Saving…":"Save settings"}</button></div>
  </form>}
 </section>;
}
