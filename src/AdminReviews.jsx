import React,{useEffect,useState} from "react";
const stars=n=>"★".repeat(n)+"☆".repeat(5-n);
export default function AdminReviews(){
 const [items,setItems]=useState([]),[error,setError]=useState(""),[notice,setNotice]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(""),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let live=true;setLoading(true);setError("");
  fetch("/api/admin/reviews",{credentials:"same-origin",cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Reviews could not load");return d}).then(d=>{if(live)setItems(Array.isArray(d.items)?d.items:[])}).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[refresh]);
 async function moderate(id,status){
  if(busy)return;setBusy(id);setError("");setNotice("");
  try{
   const r=await fetch("/api/admin/reviews/"+id,{method:"PATCH",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});
   const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||"Moderation failed");
   setItems(current=>current.map(item=>item.id===id?{...item,status}:item));
   setNotice(status==="approved"?"Verified review approved for publication.":"Review rejected.");
  }catch(e){setError(e.message)}finally{setBusy("")}
 }
 return <section className="sv-admin-reviews"><div className="sv-page-title"><div><small>CUSTOMER FEEDBACK</small><h1>Verified reviews</h1><p>Reviews require a delivered order. Approve only appropriate, authentic product feedback; never fabricate ratings.</p></div><button className="sv-secondary" type="button" onClick={()=>setRefresh(n=>n+1)} disabled={loading||!!busy}>Refresh</button></div>
  {error&&<p role="alert" className="sv-alert error">{error}</p>}{notice&&<p role="status" className="sv-alert success">{notice}</p>}
  <div className="sv-panel">{loading?<p role="status">Loading reviews…</p>:!items.length?<p className="sv-muted">No reviews submitted yet.</p>:items.map(item=><article className="sv-admin-review" key={item.id}><div><strong>{item.code}</strong><span aria-label={item.rating+" out of 5 stars"}>{stars(item.rating)}</span><small>{item.status} · {item.createdAt?new Date(item.createdAt).toLocaleDateString("en-IN"):""}</small></div><p>{item.text}</p>{item.status==="pending"&&<div className="sv-form-actions"><button type="button" className="sv-primary" disabled={!!busy} onClick={()=>moderate(item.id,"approved")}>Approve</button><button type="button" className="sv-secondary" disabled={!!busy} onClick={()=>moderate(item.id,"rejected")}>Reject</button></div>}</article>)}<p className="sv-muted">Showing up to 100 most recent review submissions. Customer contact information is not shown.</p></div>
 </section>;
}
