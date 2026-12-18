// The export contains aggregate figures only, with spreadsheet-safe labels.
export function salesReportCsv(report,window,generatedAt){
 const rows=[
 ["Report","COD sales and inventory"],["Order creation period",window==="all"?"All time":window+" days"],["Generated at (UTC)",generatedAt||""],
 ["Delivered values are order totals; cash collection is not verified"],[],
 ["Metric","Value"],["Total requests",report.totalOrders],["Open requests",report.openOrders],["Delivered orders",report.deliveredOrders],["Cancelled requests",report.cancelledOrders],["Delivered order value (INR)",report.deliveredOrderValue],["Open order value (INR)",report.openOrderValue],["Average delivered order value (INR)",report.averageDeliveredOrderValue],
 [],["Status","Orders","Order value (INR)"],...(report.orderStatuses||[]).map(r=>[r.status,r.count,r.value]),
 [],["Order creation period (IST)","Requests","Currently delivered","Currently cancelled","Delivered order value (INR)"],...(report.trend||[]).map(r=>[r.period,r.orders,r.delivered,r.cancelled,r.deliveredValue]),
 [],["Best sellers (top 5)","Code","Units","Line value (INR)"],...(report.bestSellers||[]).map(r=>[r.name,r.code,r.units,r.value]),
 [],["Low stock (up to 100 current packs)","Code","Size","Quantity"],...(report.lowStock||[]).map(r=>[r.name,r.code,r.size,r.quantity])
 ];
 const cell=value=>{
  let text=String(value??"");
  if(typeof value==="string"&&/^[\s]*[=+@-]|^[\t\r\n]/.test(text))text="'"+text;
  return '"'+text.replace(/"/g,'""')+'"';
 };
 return "\uFEFF"+rows.map(row=>row.map(cell).join(",")).join("\r\n");
}
