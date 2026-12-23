import React,{useEffect,useState} from "react";

const when=value=>value?new Date(value).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"}):"—";
function details(event){
 if(event.type==="order.status"||event.type==="order.cancellation")return "Status: "+(event.before?.status||"—")+" → "+(event.after?.status||"—");
 if(event.type==="inventory.update"){
  const before=event.before||{},after=event.after||{};
  const keys=[...new Set([...Object.keys(before.stock||{}),...Object.keys(after.stock||{})])];
  const parts=keys.filter(key=>(before.stock?.[key]??0)!==(after.stock?.[key]??0)).map(key=>key+": "+(before.stock?.[key]??0)+" → "+(after.stock?.[key]??0));
  if(before.tracking!==after.tracking)parts.unshift("Tracking: "+(before.tracking?"On":"Off")+" → "+(after.tracking?"On":"Off"));
  return parts.join("; ")||"Inventory settings saved";
 }
 return "Administrative change";
}
export default function AdminActivity(){
 const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const [retry,setRetry]=useState(0);
 useEffect(()=>{let live=true;setLoading(true);setError("");
  fetch("/api/admin/activity",{credentials:"same-origin",cache:"no-store"}).then(async response=>{
   const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Activity log unavailable");return data;
  }).then(data=>{if(!Array.isArray(data?.items)||!data.items.every(row=>row&&typeof row==="object"&&!Array.isArray(row)))throw Error("Incomplete activity data. Please refresh.");if(live)setItems(data.items)}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[retry]);
 return <section className="sv-admin-activity">
  <div className="sv-page-title"><div><small>ADMINISTRATIVE HISTORY</small><h1>Activity logs</h1><p>Recent inventory edits and order status changes. Only events recorded after this feature was enabled appear here.</p></div><button type="button" className="sv-secondary" disabled={loading} onClick={()=>setRetry(x=>x+1)}>Refresh</button></div>
  <div className="sv-panel">
   {loading?<p role="status">Loading activity…</p>:error?<div className="sv-alert error" role="alert">{error} <button type="button" className="sv-secondary" onClick={()=>setRetry(x=>x+1)}>Retry</button></div>:items.length?<div className="sv-admin-activity-table"><table><thead><tr><th>Date & time</th><th>Action</th><th>Reference</th><th>Change</th></tr></thead><tbody>{items.map(item=><tr key={item.id}><td>{when(item.createdAt)}</td><td>{item.type==="inventory.update"?"Inventory updated":item.type==="order.status"?"Order status changed":item.type==="order.cancellation"?"Cancellation decision":item.type}</td><td><strong>{item.label}</strong></td><td>{details(item)}</td></tr>)}</tbody></table></div>:<p className="sv-muted">No tracked changes yet. Future stock updates and order status changes will appear here.</p>}
   <p className="sv-muted">Showing the latest 100 recorded actions. Customer contact details and login secrets are not stored in these entries.</p>
  </div>
 </section>;
}
