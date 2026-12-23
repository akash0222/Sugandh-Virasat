import React,{useEffect,useState} from "react";
const when=value=>value?new Date(value).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";
export default function AdminCustomers(){
 const [search,setSearch]=useState(""),[activeSearch,setActiveSearch]=useState(""),[page,setPage]=useState(1);
 const [result,setResult]=useState({items:[],total:0,page:1,pageSize:25}),[loading,setLoading]=useState(true),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 useEffect(()=>{let alive=true;setLoading(true);setError("");
  const params=new URLSearchParams({page:String(page),limit:"25",search:activeSearch});
  fetch("/api/admin/customers?"+params,{credentials:"same-origin",cache:"no-store"}).then(async response=>{
   const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Customer directory unavailable");if(!Array.isArray(data?.items)||!data.items.every(row=>row&&typeof row.phone==="string"&&typeof (row.name??"")==="string"&&Number.isFinite(row.orderCount))||!Number.isInteger(data.total)||data.total<0||data.page!==page)throw Error("Customer directory response incomplete. Please retry.");
   return data;
  }).then(data=>{if(alive)setResult(data)}).catch(e=>{if(alive)setError(e.message)}).finally(()=>{if(alive)setLoading(false)});
  return()=>{alive=false};
 },[page,activeSearch,refresh]);
 const totalPages=Math.max(1,Math.ceil(result.total/25));
 return <section className="sv-admin-customers">
  <div className="sv-page-title"><div><small>CUSTOMER RELATIONSHIPS</small><h1>Customers</h1><p>Private directory built from order records. No new customer profiles or contact details are created here.</p></div></div>
  <div className="sv-panel">
   <form className="sv-customer-directory-search" onSubmit={e=>{e.preventDefault();setPage(1);setActiveSearch(search.trim())}}><label>Search by name or phone<input type="search" maxLength={80} value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search customer orders"/></label><button type="submit" className="sv-primary">Search</button><button type="button" className="sv-secondary" onClick={()=>setRefresh(n=>n+1)} disabled={loading}>Refresh</button>{(search||activeSearch)&&<button type="button" className="sv-secondary" onClick={()=>{setPage(1);setSearch("");setActiveSearch("")}}>Clear search</button>}</form>
   {loading?<p role="status">Loading customer directory…</p>:error?<div className="sv-alert error" role="alert">{error} <button type="button" className="sv-secondary" onClick={()=>setRefresh(n=>n+1)}>Retry</button></div>:result.items.length?<div className="sv-customer-directory-table"><table><thead><tr><th>Customer</th><th>Phone</th><th>Order requests</th><th>Last order</th></tr></thead><tbody>{result.items.map(row=><tr key={row.phone}><td><strong>{row.name||"Customer"}</strong></td><td>{row.phone}</td><td>{row.orderCount}</td><td>{when(row.lastOrderAt)}</td></tr>)}</tbody></table></div>:<p className="sv-muted">No customers match this search.</p>}
   {!loading&&!error&&<div className="sv-customer-directory-pagination"><span>Showing page {result.page} of {totalPages} · {result.total} customer contact {result.total===1?"record":"records"}</span><div><button type="button" className="sv-secondary" disabled={loading||page<=1} onClick={()=>setPage(n=>n-1)}>Previous</button><button type="button" className="sv-secondary" disabled={loading||page>=totalPages} onClick={()=>setPage(n=>n+1)}>Next</button></div></div>}
   <p className="sv-muted">Customers are grouped by checkout phone number; a shared phone number may represent more than one person. Counts include all order statuses.</p>
  </div>
 </section>;
}
