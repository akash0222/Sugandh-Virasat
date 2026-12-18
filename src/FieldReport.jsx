import React,{useState} from "react";
export function CheckoutReport(){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 async function refresh(){
  setBusy(true);setFailed(false);
  try{
   const response=await fetch("/api/admin/checkout-stats",{cache:"no-store",signal:AbortSignal.timeout?.(20000)});
   if(!response.ok)throw Error();
   const result=await response.json();
   if(!["opened","eligible","submitted","confirmed"].every(key=>Number.isSafeInteger(result[key])))throw Error();
   setData(result);
  }catch{setFailed(true)}finally{setBusy(false)}
 }
 return <details className="sv-panel" onToggle={e=>{if(e.currentTarget.open&&!data&&!busy)refresh()}}>
  <summary>Checkout conversion · Last 28 days</summary>
  <p>Opted-in visits only. Each stage counts once per visit to a non-empty bag. Reloads count as new visits. These browser estimates can differ from order records.</p>
  {busy?<p role="status">Loading checkout activity…</p>:failed?<p role="alert">Checkout activity unavailable.</p>:data&&<>
   <h3>{data.opened?((100*data.confirmed/data.opened).toFixed(1)+"% of bag visits reached a COD receipt"):"No shared bag visits yet"}</h3>
   {[["opened","Bag opened"],["eligible","Delivery available"],["submitted","Order submitted"],["confirmed","Receipt shown"]].map(([key,label])=>
    <div className="sv-activity-row" key={key}><span>{label}</span><strong>{data[key]}</strong></div>)}
  </>}
  <button type="button" className="sv-secondary" onClick={refresh} disabled={busy}>Refresh checkout activity</button>
 </details>
}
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
