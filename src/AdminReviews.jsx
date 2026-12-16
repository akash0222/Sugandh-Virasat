import React,{useEffect,useState} from "react";
const stars=n=>"★".repeat(n)+"☆".repeat(5-n);
export default function AdminReviews(){
 const [statusFilter,setStatusFilter]=useState(""),[offset,setOffset]=useState(0),[more,setMore]=useState(false),[failed,setFailed]=useState(false);
 const [items,setItems]=useState([]),[error,setError]=useState(""),[notice,setNotice]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(""),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;setLoading(true);setError("");setFailed(false);setMore(false);
  fetch("/api/admin/reviews?status="+statusFilter+"&offset="+offset,{credentials:"same-origin",cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Reviews could not load");return d}).then(d=>{if(!Array.isArray(d.items))throw Error("Incomplete review response");if(live){setItems(d.items);setMore(d.hasMore===true)}}).catch(e=>{if(live){setFailed(true);setItems([]);setError(e.message)}}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[refresh,statusFilter,offset]);
 async function moderate(id,status){
  if(busy)return;setBusy(id);setError("");setNotice("");
  try{
   const r=await fetch("/api/admin/reviews/"+id,{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
   const d=await r.json().catch(()=>({}));if(r.status===409){setNotice("Another moderator updated this review. List refreshed.");setRefresh(n=>n+1);return}if(!r.ok||!d.ok)throw Error(d.error||"Moderation failed");
   if(statusFilter==="pending"){setOffset(0);setRefresh(n=>n+1)}else setItems(current=>current.map(item=>item.id===id?{...item,status}:item));
   setNotice(status==="approved"?"Verified review approved for publication.":"Review rejected.");
  }catch(e){setError(e.message)}finally{setBusy("")}
 }
 return <section className="sv-admin-reviews"><div className="sv-page-title"><div><small>CUSTOMER FEEDBACK</small><h1>Verified reviews</h1><p>Only verified buyers can submit reviews. Check for personal details before publishing.</p></div><button className="sv-secondary" type="button" onClick={()=>{setNotice("");setRefresh(n=>n+1)}} disabled={loading||!!busy}>Refresh</button></div>
  <label>Review status <select value={statusFilter} disabled={loading||!!busy} onChange={e=>{setNotice("");setOffset(0);setStatusFilter(e.target.value)}}>
   <option value="">All reviews</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
  </select></label>
  {error&&<p role="alert" className="sv-alert error">{error}</p>}{notice&&<p role="status" className="sv-alert success">{notice}</p>}
  <div className="sv-panel">{loading?<p role="status">Loading reviews…</p>:failed?null:!items.length?<p className="sv-muted">No matching reviews.</p>:items.map(item=><article className="sv-admin-review" key={item.id}><div><strong>{item.code}</strong><span aria-label={item.rating+" out of 5 stars"}>{stars(item.rating)}</span><small>{item.status} · {item.createdAt?new Date(item.createdAt).toLocaleDateString("en-IN"):""}</small></div><p>{item.text}</p>{item.status==="pending"&&<div className="sv-form-actions"><button type="button" className="sv-primary" disabled={!!busy} onClick={()=>moderate(item.id,"approved")}>Approve</button><button type="button" className="sv-secondary" disabled={!!busy} onClick={()=>moderate(item.id,"rejected")}>Reject</button></div>}</article>)}{!loading&&(offset>0||more)&&<div className="sv-form-actions">
    <button className="sv-secondary" disabled={!!busy||!offset} onClick={()=>{setNotice("");setOffset(n=>n-100)}}>Newer reviews</button>
    <span>Page {offset/100+1}</span>
    <button className="sv-secondary" disabled={!!busy||!more} onClick={()=>{setNotice("");setOffset(n=>n+100)}}>Older reviews</button>
   </div>}</div>
 </section>;
}
