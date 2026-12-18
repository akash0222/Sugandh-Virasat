import React,{useEffect,useState} from "react";
import {salesReportCsv} from "./sales-report-csv.js";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
const periods=[["7","Past 7 days"],["30","Past 30 days"],["90","Past 90 days"],["all","All time"]];
const number=n=>Number(n)||0;
export default function SalesInsights({compact=false,onOpen,refreshKey=0,period="30",onPeriodChange}){
 const [window,setWindow]=useState(period),[report,setReport]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[refresh,setRefresh]=useState(0),[generatedAt,setGeneratedAt]=useState("");
 useEffect(()=>{
  const controller=new AbortController();
  setLoading(true);setError("");setReport(null);
  fetch("/api/admin/sales-insights?window="+window,{credentials:"same-origin",cache:"no-store",signal:controller.signal})
   .then(async r=>{const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Unable to load sales report");if(!Number.isFinite(data.report?.totalOrders))throw Error("Incomplete sales report");return data})
   .then(data=>{if(!controller.signal.aborted){setReport(data.report);setGeneratedAt(data.generatedAt||"")}})
   .catch(e=>{if(!controller.signal.aborted){setReport(null);setError(e.message)}})
   .finally(()=>{if(!controller.signal.aborted)setLoading(false)});
  return()=>controller.abort();
 },[window,refresh,refreshKey]);
 function download(){
  const url=URL.createObjectURL(new Blob([salesReportCsv(report,window,generatedAt)],{type:"text/csv;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="sugandh-virasat-sales-"+window+".csv";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const stats=[
  ["Total COD requests",report?.totalOrders,"Includes cancelled requests"],
  ["Open requests",report?.openOrders,"Awaiting fulfilment"],
  ["Delivered orders",report?.deliveredOrders,"Currently marked delivered"],
  ["Delivered order value",money(report?.deliveredOrderValue),"Cash receipt unverified"],
  ["Open order value",money(report?.openOrderValue),"Awaiting fulfilment"],
  ["Cancelled requests",report?.cancelledOrders,"Excluded from open value"],
  ["Average delivered order",money(report?.averageDeliveredOrderValue),"Per delivered order"],
  ["Delivered share",report?.totalOrders?(100*report.deliveredOrders/report.totalOrders).toFixed(1)+"%":"—","Of all requests in period"]
 ];
 const statusRows=report?.orderStatuses||[];
 const trendRows=report?.trend||[];
 const maxTrend=Math.max(1,...trendRows.map(r=>number(r.orders)));
 const Head=compact?"h2":"h1";
 return <section className={"sv-sales-insights"+(compact?" sv-sales-compact":"")} aria-label={compact?"Sales summary":"Sales report"}>
  <div className="sv-page-title sv-report-title"><div><Head>{compact?"Sales at a glance":"Sales & stock insights"}</Head><p>COD orders by creation date · Values include shipping. Cash collection remains unverified.</p></div><div className="sv-sales-toolbar"><label>Order period <select aria-label="Reporting period" value={window} onChange={e=>{setReport(null);setLoading(true);setWindow(e.target.value);onPeriodChange?.(e.target.value)}}>{periods.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>{compact?<button className="sv-secondary" type="button" onClick={onOpen}>Full sales report →</button>:<><button className="sv-secondary" type="button" onClick={()=>{setReport(null);setLoading(true);setRefresh(n=>n+1)}} disabled={loading}>Refresh report</button><button className="sv-primary" type="button" disabled={loading||!report||Boolean(error)} onClick={download}>Export CSV</button></>}</div></div>
  {loading&&<p role="status" className="sv-panel">Loading COD order and inventory reports…</p>}
  {error&&<div className="sv-alert error" role="alert">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Retry report</button></div>}
  {!loading&&!error&&report&&<>
   <div className="sv-metric-grid sv-sales-metrics sv-report-metrics">{stats.slice(0,compact?4:stats.length).map(([name,value,note])=><div className="sv-metric" key={name}><span>{name}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
   {!compact&&<>
   <div className="sv-dashboard-panels sv-report-panels">
    <section className="sv-panel"><h2>Order activity</h2><p className="sv-muted">{["90","all"].includes(window)?"Monthly":"Daily"} request counts in IST, grouped by order creation date. {window==="all"?"Latest 24 months with activity. ":""}Delivered and cancelled show current status. Dates without activity are omitted.</p>
    {trendRows.length?<div className="sv-table-wrap sv-report-scroll" tabIndex={0} role="region" aria-label="Order activity table"><table><thead><tr><th scope="col">Period</th><th scope="col">Requests</th><th scope="col">Delivered</th><th scope="col">Cancelled</th><th scope="col">Delivered value</th></tr></thead><tbody>{trendRows.map(row=><tr key={row.period}><th scope="row">{row.period}</th><td><strong>{row.orders}</strong><span className="sv-report-bar" aria-hidden="true"><i style={{width:(100*number(row.orders)/maxTrend)+"%"}}/></span></td><td>{row.delivered}</td><td>{row.cancelled}</td><td>{money(row.deliveredValue)}</td></tr>)}</tbody></table></div>:<p className="sv-muted">No dated orders in this period.</p>}</section>
    <section className="sv-panel"><h2>Fulfilment status</h2><p className="sv-muted">Current status of orders created in this period.</p>{statusRows.map(row=><div className="sv-report-status" key={row.status}><div><strong>{row.status}</strong><span>{row.count} · {money(row.value)}</span></div><span className="sv-report-bar" aria-hidden="true"><i style={{width:(report.totalOrders?100*number(row.count)/report.totalOrders:0)+"%"}}/></span></div>)}</section>
   </div>
   <div className="sv-dashboard-panels sv-report-panels">
    <section className="sv-panel"><div className="sv-panel-heading"><h2>Best sellers</h2></div><p className="sv-muted">Top five products by quantity in delivered COD orders.</p>{report.bestSellers?.length?<div className="sv-table-wrap" tabIndex={0} role="region" aria-label="Best seller table"><table><thead><tr><th scope="col">Product</th><th scope="col">Units</th><th scope="col">Line value</th></tr></thead><tbody>{report.bestSellers.map(p=><tr key={p.code}><td><strong>{p.name||p.code}</strong><small>{p.code}</small></td><td>{p.units}</td><td>{money(p.value)}</td></tr>)}</tbody></table></div>:<p className="sv-muted">No delivered orders in this period.</p>}</section>
    <section className="sv-panel"><div className="sv-panel-heading"><h2>Low stock</h2></div><p className="sv-muted">Up to 100 active, tracked packs with 5 or fewer units, independent of order period.</p>{report.lowStock?.length?<div className="sv-table-wrap sv-report-scroll" tabIndex={0} role="region" aria-label="Low stock table"><table><thead><tr><th scope="col">Product / size</th><th scope="col">Stock</th></tr></thead><tbody>{report.lowStock.map(p=><tr key={p.code+"|"+p.size}><td><strong>{p.name||p.code}</strong><small>{p.size} · {p.code}</small></td><td><strong>{p.quantity===0?"Out of stock":p.quantity}</strong></td></tr>)}</tbody></table></div>:<p className="sv-muted">No active tracked packs at or below 5 units.</p>}</section>
   </div>
   <p className="sv-sales-disclaimer">Best-seller values use stored line totals. Cancelled orders are excluded from open order value. {generatedAt&&"Updated "+new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(new Date(generatedAt))+" IST."}</p>
   </>}
  </>}
 </section>;
}
