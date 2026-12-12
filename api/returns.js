// COD return requests are for delivered, verified-account orders only.
// Refund tracking records merchant-confirmed manual transfers; no payment is executed here.
export const RETURN_STATUSES=["Requested","Approved","Rejected","Received","Refunded"];
export function returnRequestInput(input){
 const reason=typeof input?.reason==="string"?input.reason.trim():"";
 if(reason.length<15||reason.length>800)return {error:"Describe the return reason in 15 to 800 characters"};
 return {reason};
}
export function returnActionInput(status,body,record){
 if(!RETURN_STATUSES.includes(status)||status==="Requested")return {error:"Invalid return action"};
 const allowed={Requested:["Approved","Rejected"],Approved:["Received"],Received:["Refunded"]};
 if(!allowed[record.status]?.includes(status))return {error:"Invalid return status transition"};
 if(status==="Received"){
  if(typeof body?.restock!=="boolean")return {error:"Confirm whether inspected products can be returned to sellable inventory"};
  return {status,restock:body.restock};
 }
 if(status==="Refunded"){
  const amount=Number(body?.refundAmount);
  const reference=typeof body?.refundReference==="string"?body.refundReference.trim():"";
  const method=body?.refundMethod;
  if(!["UPI","Bank transfer","Cash"].includes(method)||reference.length<4||reference.length>100||!Number.isFinite(amount)||amount<=0||amount>record.orderTotal||Math.round(amount*100)!==Math.round(amount*10000)/100)return {error:"Provide the verified manual refund amount, method and reference"};
  return {status,refundAmount:amount,refundMethod:method,refundReference:reference};
 }
 return {status};
}
export function publicReturn(record){
 return {id:String(record._id),orderId:String(record.orderId),status:record.status,reason:record.reason,createdAt:record.createdAt,updatedAt:record.updatedAt,refundAmount:record.refundAmount??null};
}
