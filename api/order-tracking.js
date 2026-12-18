import {timingSafeEqual} from "node:crypto";
import {orderHistory,publicDispatch} from "./order-detail.js";

const statuses=["New","Confirmed","Packed","Shipped","Delivered","Cancelled"];
export function trackingInput(body){
 const reference=typeof body?.orderId==="string"?body.orderId.trim():"";
 const phone=typeof body?.phone==="string"?body.phone.trim().replace(/[\s()-]/g,""):"";
 if(!/^[a-f\d]{24}$/i.test(reference)||! /^\+?[0-9]{10,15}$/.test(phone))return null;
 return {orderId:reference.toLowerCase(),phone};
}
export function trackingResponse(order,phone){
 // Fixed-time comparison avoids revealing which field was incorrect.
 if(!order||typeof order.phone!=="string")return null;
 const expected=Buffer.from(order.phone.padEnd(32,"\0"));
 const supplied=Buffer.from(phone.padEnd(32,"\0"));
 if(expected.length!==supplied.length||!timingSafeEqual(expected,supplied))return null;
 const status=statuses.includes(order.status)?order.status:"New";
 return {
  id:String(order._id),status,createdAt:order.createdAt,updatedAt:order.updatedAt,
  statusHistory:orderHistory(order),dispatch:status==="Cancelled"?null:publicDispatch(order.dispatch),
  paymentMethod:"COD",paymentStatus:order.paymentStatus||"Unpaid",
  items:(order.items||[]).map(line=>({name:line.name,size:line.size,quantity:line.quantity})),
  subtotal:order.subtotal??(order.total-(order.shipping||0)+(order.discount||0)),discount:order.discount??0,shipping:order.shipping??0,total:order.total
 };
}
