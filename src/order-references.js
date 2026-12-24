import {origin} from "./page-meta.js";

// Only order references are stored in this browser. No names, phones or addresses.
export const MAX_SAVED_ORDERS=20;
export const ORDER_STORAGE_KEY="sv_order_references";
export function cleanReference(ref){
 return typeof ref==="string"&&/^[a-f0-9]{24}$/i.test(ref.trim())?ref.trim().toLowerCase():null;
}
export function sanitizeReferences(input){
 if(!Array.isArray(input))return [];
 const set=new Set();
 for(const item of input){
  const id=cleanReference(item);
  if(id)set.add(id);
  if(set.size>=MAX_SAVED_ORDERS)break;
 }
 return [...set];
}
export function addReference(existing,ref){
 const id=cleanReference(ref);
 if(!id)return sanitizeReferences(existing);
 return [id,...sanitizeReferences(existing).filter(value=>value!==id)].slice(0,MAX_SAVED_ORDERS);
}
export function removeReference(existing,ref){
 const id=cleanReference(ref);
 return sanitizeReferences(existing).filter(value=>value!==id);
}
export function readReferences(storage){
 try{return sanitizeReferences(JSON.parse(storage.getItem(ORDER_STORAGE_KEY)||"[]"))}catch{return []}
}
export function writeReferences(storage,refs){
 try{storage.setItem(ORDER_STORAGE_KEY,JSON.stringify(sanitizeReferences(refs)));return true}catch{return false}
}

// Prefill the next tracking form in memory. Keep phones and references out of the URL.
let nextReference="";
export function prepareTracking(id){nextReference=cleanReference(id)||""}
export function takeTrackingReference(){const value=nextReference;nextReference="";return value}

// Include a copyable full reference. The public tracking link carries no order or phone data.
export function orderMessage(order){
 const id=cleanReference(order.id);
 if(!id)return null;
 return [
  "Hello "+order.name+", your Sugandh Virasat COD order is "+String(order.status).toLowerCase()+".",
  "Order reference",id,
  "Track your order using this reference and the phone number used at checkout.",
  origin+"/#track-order",
  order.dispatch?.trackingUrl&&"Courier tracking: "+order.dispatch.trackingUrl
 ].filter(Boolean).join("\n");
}
