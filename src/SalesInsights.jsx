import React,{useEffect,useState} from "react";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
export default function SalesInsights(){
 const [window,setWindow]=useState("30"),[report,setReport]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
 useEffect(()=>{
  let active=true;setLoading(true);setError("");
  fetch("/api/admin/sales-insights?window="+window,{credentials:"same-origin",cache:"no-store"})
   .then(async r=>{const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Unable to load sales report");return data})
   .then(data=>{if(active)setReport(data.report)})
   .catch(e=>{if(active){setReport(null);setError(e.message)}})
   .finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[window,refresh]);
 const stats=[
  ["Total COD requests",report?.totalOrders,"Includes cancelled requests"],
  ["Open requests",report?.openOrders,"Awaiting fulfilment"],
  ["Delivered orders",report?.deliveredOrders,"Marked delivered by admin"],
  ["Delivered order value",money(report?.deliveredOrderValue),"Not confirmed cash received"],
  ["Open order value",money(report?.openOrderValue),"Not confirmed sales"],
  ["Cancelled requests",report?.cancelledOrders,"Excluded from open value"]
 ];
 return <div className="sv-sales-insights">
  <div className="sv-page-title"><div><small>COD OPERATIONS</small><h1>Sales & stock insights</h1><p>Based on actual stored orders and current product stock. Figures are not payment collection records.</p></div><div className="sv-sales-toolbar"><label>Order period <select aria-label="Reporting period" value={window} onChange={e=>setWindow(e.target.value)}><option value="30">Past 30 days</option><option value="90">Past 90 days</option><option value="all">All time</option></select></label><button className="sv-secondary" type="button" onClick={()=>setRefresh(n=>n+1)}>Refresh report</button></div></div>
  {loading&&<p role="status">Loading COD order and inventory reports…</p>}
  {error&&<div className="sv-alert error" role="alert">{error} <button type="button" onClick={()=>setRefresh(n=>n+1)}>Retry</button></div>}
  {!loading&&!error&&report&&<>
   <div className="sv-metric-grid sv-sales-metrics">{stats.map(([name,value,note])=><div className="sv-metric" key={name}><span>{name}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
   <div className="sv-dashboard-panels">
    <section className="sv-panel"><div className="sv-panel-heading"><div><small>FULFILLED FRAGRANCES</small><h2>Best sellers</h2></div></div><p className="sv-muted">Ranked by bottle quantities in delivered COD orders for the selected period.</p>{report.bestSellers?.length?<div className="sv-table-wrap"><table><thead><tr><th>Fragrance</th><th>Bottles</th><th>Order value</th></tr></thead><tbody>{report.bestSellers.map(p=><tr key={p.code}><td><strong>{p.name||p.code}</strong><small>{p.code}</small></td><td>{p.units}</td><td>{money(p.value)}</td></tr>)}</tbody></table></div>:<p className="sv-muted">No delivered orders in this period.</p>}</section>
    <section className="sv-panel"><div className="sv-panel-heading"><div><small>INVENTORY WATCH</small><h2>Low stock</h2></div></div><p className="sv-muted">Active, stock-tracked variants with 5 or fewer bottles. Inventory is current, independent of report period.</p>{report.lowStock?.length?<div className="sv-table-wrap"><table><thead><tr><th>Fragrance / size</th><th>Stock</th></tr></thead><tbody>{report.lowStock.map(p=><tr key={p.code+"|"+p.size}><td><strong>{p.name||p.code}</strong><small>{p.size} · {p.code}</small></td><td><strong>{p.quantity===0?"Out of stock":p.quantity}</strong></td></tr>)}</tbody></table></div>:<p className="sv-muted">No active tracked variants at or below 5 bottles.</p>}</section>
   </div>
   <p className="sv-sales-disclaimer">COD amounts are calculated from order records; delivered does not mean cash has been received. Shipping is included in order totals, while best-seller values use stored line totals. Cancelled orders are not counted as open order value.</p>
  </>}
 </div>;
}
