import React,{useRef,useState} from "react";

export default function LaunchChecks({openSection}){
 const [report,setReport]=useState(null),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const pending=useRef(false);
 async function run(){
  if(pending.current)return;
  pending.current=true;setLoading(true);setError("");setReport(null);
  try{
   const response=await fetch("/api/admin/launch-checks",{credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout?.(45000)});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(!Array.isArray(data.checks)||!data.checks.length||!Number.isInteger(data.blocked))throw Error();
   setReport({...data,time:new Date().toLocaleTimeString("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit"})});
  }catch{setError("Checks could not load. Retry to see the current configuration.")}
  finally{pending.current=false;setLoading(false)}
 }
 const actions={commerce:"Delivery settings",products:"Products",business:"Business profile"};
 return <section className="sv-launch" aria-labelledby="sv-launch-heading">
  <div className="sv-launch-top"><div><h2 id="sv-launch-heading">Launch checks</h2>
   <p role="status">{loading?"Checking live settings…":report?
    (report.blocked?report.blocked+" required checks need attention":"Checkout settings in place")+" · Checked "+report.time+" IST":
    "Check sign-in, COD coverage, stock, policies and seller details."}</p></div>
   <button type="button" className="sv-secondary" disabled={loading} onClick={run}>{loading?"Checking…":error?"Retry checks":report?"Run again":"Run checks"}</button>
  </div>
  {error&&<p role="alert">{error}</p>}
  {report&&<ul>{report.checks.map(check=><li key={check.title}>
    <span className={check.ok?"is-ready":check.required?"is-blocked":"is-optional"}>{check.ok?"Configured":check.required?"Action needed":"Optional"}</span>
    <div><strong>{check.title}</strong><p>{check.detail}</p></div>
    {!check.ok&&actions[check.section]&&<button type="button" className="sv-text-action" onClick={()=>openSection(check.section)}>{actions[check.section]} →</button>}
  </li>)}</ul>}
 </section>;
}
