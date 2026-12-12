import {safeCell} from "./inventory-export.js";

// Administrative order export; private contact details must never be indexed or cached.
export function orderCsv(orders){
 const columns=["Order reference","Created at","Status","Customer","Phone","City","State","PIN code","Item summary","Units","Subtotal (INR)","Shipping (INR)","Total (INR)","Payment method","Payment status","Courier","Tracking number"];
 const rows=[columns.map(safeCell).join(",")];
 for(const o of orders){
  const items=(o.items||[]).map(item=>[item.quantity,item.name,item.size].filter(v=>v!==undefined&&v!==null).join(" × ")).join("; ");
  const line=[String(o._id??o.id??""),o.createdAt instanceof Date?o.createdAt.toISOString():o.createdAt,o.status,o.name,o.phone,o.city,o.state,o.pincode,items,
   (o.items||[]).reduce((n,item)=>n+(Number(item.quantity)||0),0),o.subtotal??o.total,o.shipping??0,o.total,o.paymentMethod??"COD",o.paymentStatus??"Unpaid",o.dispatch?.courier,o.dispatch?.trackingNumber];
  rows.push(line.map(safeCell).join(","));
 }
 return "\uFEFF"+rows.join("\r\n")+"\r\n";
}
