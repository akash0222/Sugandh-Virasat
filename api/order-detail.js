// Safe, optional fulfilment data. Dates are explicit merchant estimates, not inferred promises.
export function validateDispatch(value){
 if(!value||typeof value!=="object"||Array.isArray(value))return {error:"Invalid dispatch details"};
 const text=(field,length)=>typeof value[field]==="string"?value[field].trim().slice(0,length+1):"";
 const estimatedDispatchDate=text("estimatedDispatchDate",10),
  courier=text("courier",100),
  trackingNumber=text("trackingNumber",100),
  trackingUrl=text("trackingUrl",500);
 if(estimatedDispatchDate){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(estimatedDispatchDate))return {error:"Use YYYY-MM-DD for expected dispatch date"};
  const date=new Date(estimatedDispatchDate+"T00:00:00Z");
  if(Number.isNaN(date.valueOf())||date.toISOString().slice(0,10)!==estimatedDispatchDate)return {error:"Invalid dispatch date"};
 }
 if(courier.length>100||trackingNumber.length>100||trackingUrl.length>500)return {error:"Dispatch information too long"};
 if(trackingUrl){
  try{
   const url=new URL(trackingUrl);
   if(url.protocol!=="https:"||url.username||url.password)return {error:"Tracking URL must be HTTPS"};
  }catch{return {error:"Tracking URL must be HTTPS"}}
 }
 return {dispatch:{estimatedDispatchDate,courier,trackingNumber,trackingUrl}};
}
export function orderHistory(order){
 const existing=Array.isArray(order?.statusHistory)?order.statusHistory:[];
 const entries=existing.filter(event=>event&&
  ["New","Confirmed","Packed","Shipped","Delivered","Cancelled"].includes(event.status)&&
  event.at&&!Number.isNaN(new Date(event.at).valueOf()))
  .slice(0,30).map(event=>({status:event.status,at:event.at}));
 if(entries.length)return entries;
 // Older orders have no recorded event history. Never invent timestamps for past stages.
 return order?.createdAt?[{status:"New",at:order.createdAt}]:[];
}
export function publicDispatch(dispatch){
 if(!dispatch||typeof dispatch!=="object")return null;
 const fields=["estimatedDispatchDate","courier","trackingNumber","trackingUrl"];
 const safe=Object.fromEntries(fields.filter(f=>typeof dispatch[f]==="string"&&dispatch[f]).map(f=>[f,dispatch[f]]));
 if(safe.trackingUrl&&validateDispatch({trackingUrl:safe.trackingUrl}).error)delete safe.trackingUrl;
 return Object.keys(safe).length?safe:null;
}
