import {randomUUID} from "node:crypto";
import {emailEnabled,normalizedEmail} from "./customer-accounts.js";

const updates={
 New:"Your cash-on-delivery request has been received and is awaiting confirmation.",
 Confirmed:"Your order has been confirmed. Your printable order copy is available in My Account.",
 Packed:"Your order has been packed.",
 Shipped:"Your order has shipped. Check My Account for the latest courier details.",
 Delivered:"Your order has been marked delivered. Your printable order copy is available in My Account.",
 Cancelled:"Your order has been cancelled.",
 Dispatch:"Your dispatch details have changed. Check My Account for the latest information.",
 CancellationDeclined:"Your cancellation request was declined. Please contact the store if you need help."
};
export function pendingNotice(event){
 return {key:randomUUID(),event,state:"pending",at:new Date()};
}
export function noticeMessage(order){
 const event=order.emailNotice?.event;
 if(order.emailUpdates!==true||!normalizedEmail(order.customerEmail)||!Object.hasOwn(updates,event))return null;
 const reference=String(order._id);
 return {to:[order.customerEmail],subject:"Sugandh Virasat · Order #"+reference.slice(-8).toUpperCase()+" · "+({New:"Request received",Dispatch:"Dispatch update",CancellationDeclined:"Cancellation update"}[event]||event),
  text:[updates[event],"Order reference "+reference,"Sign in to see your order and shipment information.","https://sugandhvirasat.vercel.app/#account","You selected email updates for this order at checkout."].join("\n\n")};
}
// Claim once after commit. A later event replaces the key, so a delayed response cannot overwrite it.
export async function deliverNotice(db,id,key,request=fetch,env=process.env){
 if(!key)return;
 const orders=db.collection("orders");
 const selector={_id:id,emailUpdates:true,"emailNotice.key":key};
 try{
  const order=await orders.findOneAndUpdate({...selector,"emailNotice.state":{$in:["pending","failed"]}},
   {$set:{"emailNotice.state":"sending","emailNotice.at":new Date()}},{returnDocument:"after"});
  if(!order)return;
  let accepted=false;
  try{
   const message=noticeMessage(order);
   if(message&&emailEnabled(env)){
    const response=await request("https://api.resend.com/emails",{
     method:"POST",headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":"sv-order-"+key},
     body:JSON.stringify({from:env.RESEND_FROM_EMAIL,...message}),signal:AbortSignal.timeout(5000)
    });
    accepted=response.ok;
   }
  }catch{/* An email failure must never roll back a completed order. */}
  const state=accepted?"accepted":"failed";
  await orders.updateOne({...selector,"emailNotice.state":"sending"},{$set:{"emailNotice.state":state,"emailNotice.at":new Date()}});
  return state;
 }catch{return "unavailable"}
}
