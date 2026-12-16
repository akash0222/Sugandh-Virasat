import React,{useState} from "react";
export default function FieldReport(){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 async function load(){
  setBusy(true);setError(false);
  try{
   const res=await fetch("/api/admin/field-performance",{cache:"no-store"});
   if(!res.ok)throw Error();
   const {items}=await res.json();
   if(!Array.isArray(items))throw Error();
   setData(items);
  }catch{setError(true)}finally{setBusy(false)}
 }
 return <details className="sv-panel" onToggle={e=>{if(e.currentTarget.open&&!data&&!busy)load()}}>
  <summary>Real-user performance · Last 28 days</summary>
  <p>Opt-in samples from full page loads. LCP measures loading, INP measures responsiveness and CLS measures layout stability. Counts represent measurements, not unique people.</p>
  {busy?<p role="status">Loading measurements…</p>:error?<p role="alert">Measurements unavailable.</p>:data?.length?<div style={{overflowX:"auto"}}><table>
   <thead><tr>{["Page","Metric","Samples","Good","Needs improvement","Poor"].map(h=><th key={h}>{h}</th>)}</tr></thead>
   <tbody>{data.map(row=>{
    const total=row.good+row.fair+row.poor;
    return <tr key={row.page+row.metric}><th>{row.page}</th><td>{row.metric}</td><td>{total}</td><td>{row.good} ({Math.round(row.good*100/total)}%)</td><td>{row.fair}</td><td>{row.poor}</td></tr>
   })}</tbody></table></div>:<p>No measurements yet. Visitors can opt in on the privacy page.</p>}
  <button type="button" className="sv-secondary" onClick={load} disabled={busy}>Refresh measurements</button>
 </details>
}
