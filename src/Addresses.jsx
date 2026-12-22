import React,{useEffect,useState} from "react";
import "./addresses.css";

const fields=[
 ["label","Address label",32,"off"],["name","Recipient name",100,"name"],
 ["phone","Phone",24,"tel"],["pincode","Postal PIN",6,"postal-code"],
 ["address","Street and locality",300,"street-address"],["city","Town or city",100,"address-level2"],
 ["state","State or territory",100,"address-level1"]
];
async function request(payload){
 const response=await fetch("/api/customer/addresses",{cache:"no-store",credentials:"same-origin",signal:AbortSignal.timeout?.(20000),
  ...(payload?{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{})});
 const data=await response.json().catch(()=>null);
 if(!response.ok||!Array.isArray(data?.items)||!Number.isInteger(data.revision))throw Error(data?.error||"Saved addresses are unavailable.");
 return data;
}
function fill(previous,{label,...delivery}){
 return {...previous,...delivery};
}
export default function Addresses({email,setForm,busy=false}){
 const [book,setBook]=useState(null),[error,setError]=useState(""),[retry,setRetry]=useState(0);
 const [query,setQuery]=useState("");
 const [editing,setEditing]=useState(null),[saving,setSaving]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{
  let live=true;
  setError("");
  request().then(data=>{
   if(!live)return;
   setBook(data);
   if(setForm&&data.items.length)setForm(old=>{
    if(old.name||old.phone||old.address||old.notes||old.city||old.state||old.pincode&&old.pincode!==data.items[0].pincode)return old;
    return fill(old,data.items[0]);
   });
  }).catch(e=>{if(live)setError(e.message)});
  return()=>{live=false};
 },[retry]);
 if(!book)return error?<p role="status">{error} {setForm&&"Enter your details below."} <button type="button" className="outline" onClick={()=>setRetry(n=>n+1)}>Retry addresses</button></p>:<p role="status">Checking saved addresses…</p>;
 const {items}=book;
 const term=items.length>1&&editing===null?query.trim().toLowerCase():"";
 const matches=a=>[a.label,a.name,a.city,a.state,a.address,a.pincode].some(value=>String(value).toLowerCase().includes(term));
 if(setForm)return items.length?<section className="sv-addresses sv-address-picker">
  <h3>Saved delivery addresses</h3>
  <p>Select an address to replace the delivery details below.</p>
  {items.map((a,i)=><button type="button" key={a.label} disabled={busy} onClick={()=>{setForm(old=>fill(old,a));setMessage(a.label+" applied. Check your details below.")}}>
   <strong>{a.label}{i===0?" · Default":""}</strong> · {a.city} {a.pincode}<br/>{a.address}
  </button>)}
  <span role="status">{message}</span>
 </section>:null;
 async function save(next,notice){
  setSaving(true);setError("");setMessage("");
  try{
   setBook(await request({email,items:next,revision:book.revision}));
   setEditing(null);setQuery("");setMessage(notice);
  }catch(e){setError(e.message)}finally{setSaving(false)}
 }
 function submit(event){
  event.preventDefault();
  const next=items.slice();
  next[editing]=Object.fromEntries(new FormData(event.currentTarget));
  save(next,"Address saved.");
 }
 return <section className="sv-addresses sv-panel" aria-label="Saved delivery addresses">
  <h2>Delivery addresses</h2>
  <p>Your first address is the default for empty checkouts. Save up to 10 addresses in your account and remove them here at any time.</p>
  {items.length>1&&editing===null&&<label>Find saved address<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Label, recipient, city or PIN"/></label>}
  {term&&!items.some(matches)&&<p role="status">No saved address matches. <button type="button" onClick={()=>setQuery("")}>Clear search</button></p>}
  {items.map((a,i)=>matches(a)&&<article key={a.label}>
   <strong>{a.label}</strong>{i===0&&<small>Default</small>}
   <p>{a.name} · {a.phone}<br/>{a.address}, {a.city}, {a.state} {a.pincode}</p>
   {editing===null&&<div className="sv-address-actions">
    <button disabled={saving} onClick={()=>{setMessage("");setEditing(i)}}>Edit {a.label}</button>
    {i>0&&<button disabled={saving} onClick={()=>save([a,...items.filter(x=>x!==a)],"Default address updated.")}>Make default</button>}
    <button disabled={saving} onClick={()=>{if(window.confirm("Remove "+a.label+" from saved addresses?"+(!i&&items.length>1?" The next address will become your default.":"")))save(items.filter(x=>x!==a),"Address removed.")}}>Remove {a.label}</button>
   </div>}
  </article>)}
  {editing===null?items.length<10&&<button className="sv-address-primary" disabled={saving} onClick={()=>{setMessage("");setEditing(items.length)}}>Add address</button>:
   <form onSubmit={submit}>
    {fields.map(([key,title,max,auto])=><label key={key}>{title}
     <input disabled={saving} required name={key} autoComplete={auto} maxLength={max} minLength={key==="address"?10:key==="label"?1:2}
      placeholder={key==="label"?"Home or office":undefined} type={key==="phone"?"tel":"text"}
      inputMode={key==="pincode"?"numeric":undefined} pattern={key==="pincode"?"[1-9][0-9]{5}":undefined}
      defaultValue={items[editing]?.[key]||""}/>
    </label>)}
    <div className="sv-address-actions">
     <button className="sv-address-primary" disabled={saving}>Save address</button>
     <button type="button" disabled={saving} onClick={()=>{setEditing(null);setError("")}}>Cancel</button>
    </div>
   </form>}
  {error&&<p role="alert">{error}</p>}<span role="status">{message}</span>
 </section>;
}
