import React,{useEffect,useState} from "react";

const roles=[["catalog","Catalogue — product and stock"],["fulfillment","Fulfilment — order management"],["support","Support — enquiries and customers"],["analyst","Analyst — sales insights"]];
export default function AdminStaff(){
 const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 const [draft,setDraft]=useState({username:"",password:"",role:"catalog"});
 const [loadFailed,setLoadFailed]=useState(false);
 useEffect(()=>{let live=true;setLoading(true);setLoadFailed(false);setError("");
  fetch("/api/admin/staff",{credentials:"same-origin",cache:"no-store"}).then(async r=>{const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Unable to load accounts");return data}).then(d=>{if(!Array.isArray(d?.items)||!d.items.every(row=>row&&typeof row==="object"&&!Array.isArray(row)))throw Error("Incomplete staff data. Please refresh.");if(live)setItems(d.items)}).catch(e=>{if(live){setLoadFailed(true);setError(e.message)}}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false}
 },[retry]);
 async function request(url,method,body){
  setBusy(true);setError("");setMessage("");
  try{
   const response=await fetch(url,{method,credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Could not save changes");
   setMessage("Staff account updated. Previous sessions for modified accounts are revoked.");
   setRetry(n=>n+1);return true;
  }catch(e){setError(e.message);return false}finally{setBusy(false)}
 }
 async function create(e){e.preventDefault();if(await request("/api/admin/staff","POST",draft))setDraft({username:"",password:"",role:"catalog"})}
 async function edit(staff){
  const role=staff.role;
  const action=window.prompt("New role: catalog, fulfillment, support, analyst",role);
  if(action===null)return;
  if(!roles.some(([r])=>r===action)){setError("Choose a valid role");return}
  await request("/api/admin/staff/"+staff.id,"PATCH",{role:action,active:staff.active});
 }
 async function toggle(staff){
  if(!window.confirm((staff.active?"Deactivate":"Activate")+" account "+staff.username+"?"))return;
  await request("/api/admin/staff/"+staff.id,"PATCH",{role:staff.role,active:!staff.active});
 }
 async function password(staff){
  const next=window.prompt("Enter a new strong password for "+staff.username+" (12+ characters with upper, lower, number and symbol)");
  if(next===null)return;
  await request("/api/admin/staff/"+staff.id,"PATCH",{role:staff.role,active:staff.active,password:next});
 }
 return <section className="sv-admin-staff">
  <div className="sv-page-title"><div><small>SECURE TEAM ACCESS</small><h1>Staff & Permissions</h1><p>Only the owner can manage accounts. Staff access is enforced on the server. Changes revoke prior sessions.</p></div><button type="button" className="sv-secondary" onClick={()=>setRetry(n=>n+1)} disabled={loading||busy}>Refresh</button></div>
  {error&&<div className="sv-alert error" role="alert">{error}</div>}{message&&<div className="sv-alert success" role="status">{message}</div>}
  <div className="sv-panel"><div className="sv-panel-heading"><div><small>STAFF DIRECTORY</small><h2>Team accounts</h2></div></div>
  {loading?<p role="status">Loading staff accounts…</p>:loadFailed?null:items.length?<div className="sv-staff-table"><table><thead><tr><th>Username</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map(s=><tr key={s.id}><td><strong>{s.username}</strong></td><td>{roles.find(([r])=>r===s.role)?.[1]||s.role}</td><td>{s.active?"Active":"Inactive"}</td><td><div className="sv-staff-actions"><button type="button" className="sv-secondary" disabled={busy} onClick={()=>edit(s)}>Change role</button><button type="button" className="sv-secondary" disabled={busy} onClick={()=>toggle(s)}>{s.active?"Deactivate":"Activate"}</button><button type="button" className="sv-secondary" disabled={busy} onClick={()=>password(s)}>Reset password</button></div></td></tr>)}</tbody></table></div>:<p className="sv-muted">No staff accounts have been created.</p>}
  </div>
  <form className="sv-panel sv-staff-create" onSubmit={create}><div className="sv-panel-heading"><div><small>INVITE TEAM MEMBER</small><h2>Create staff account</h2></div></div>
   <label>Username<input type="text" autoComplete="off" required minLength={4} maxLength={40} value={draft.username} onChange={e=>setDraft(d=>({...d,username:e.target.value.toLowerCase()}))} placeholder="e.g. store.manager"/></label>
   <label>Role<select value={draft.role} onChange={e=>setDraft(d=>({...d,role:e.target.value}))}>{roles.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
   <label>Temporary password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={draft.password} onChange={e=>setDraft(d=>({...d,password:e.target.value}))}/></label>
   <p className="sv-muted">Set a strong unique password. Passwords are stored as hashes and cannot be viewed later. Staff accounts cannot change shipping settings, discounts, bank details, other staff, or business identity.</p>
   <button className="sv-primary" type="submit" disabled={busy||loading}>{busy?"Creating…":"Create staff account"}</button>
  </form>
 </section>;
}
