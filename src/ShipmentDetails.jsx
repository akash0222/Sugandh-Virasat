import React,{useState} from "react";
import {publicDispatch} from "../api/order-detail.js";
import "./order-experience.css";

export function CopyReference({value,label="Copy reference"}){
 const [feedback,setFeedback]=useState("");
 return <span className="sv-copy-reference"><button type="button" onClick={async()=>{
  try{await navigator.clipboard.writeText(value);setFeedback("Copied")}
  catch{setFeedback("Select the number to copy it manually.")}
 }}>{label}</button><small role="status">{feedback}</small></span>
}
export function ShipmentDetails({order}){
 const dispatch=publicDispatch(order?.dispatch);
 if(!dispatch||order.status==="Cancelled")return null;
 if(order.status==="Delivered"&&!dispatch.courier&&!dispatch.trackingNumber&&!dispatch.trackingUrl)return null;
 return <section className="sv-shipment"><h3>Dispatch details</h3>
  {dispatch.estimatedDispatchDate&&order.status!=="Delivered"&&order.status!=="Shipped"&&<p>Estimated dispatch date <strong>{dispatch.estimatedDispatchDate}</strong></p>}
  {dispatch.courier&&<p>Courier <strong>{dispatch.courier}</strong></p>}
  {dispatch.trackingNumber&&<div className="sv-tracking-code"><span>Tracking number <strong>{dispatch.trackingNumber}</strong></span><CopyReference value={dispatch.trackingNumber} label="Copy tracking number"/></div>}
  {dispatch.trackingUrl&&<a className="sv-courier-action" href={dispatch.trackingUrl} target="_blank" rel="noopener noreferrer">Track with courier ↗</a>}
  {!dispatch.courier&&!dispatch.trackingNumber&&!dispatch.trackingUrl&&order.status==="Shipped"&&<p>The store has not provided a courier reference yet.</p>}
 </section>;
}
export function AccountShipment({order}){
 const canInvoice=["Confirmed","Packed","Shipped","Delivered"].includes(order.status);
 return <div className="sv-account-shipment">
  <details><summary>Order updates</summary>
   <div className="sv-reference-line"><span>{order.id}</span><CopyReference value={order.id}/></div>
   <ShipmentDetails order={order}/>
   {order.status==="Shipped"&&!order.dispatch&&<p>Courier details are pending.</p>}
   {order.statusHistory?.length>0&&<ol className="sv-order-timeline">{order.statusHistory.map((event,i)=><li key={i}><strong>{event.status}</strong><time dateTime={event.at}>{new Date(event.at).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})} IST</time></li>)}</ol>}
  </details>
  {canInvoice&&<a href={"/api/customer/orders/"+order.id+"/invoice"} target="_blank" rel="noopener noreferrer" className="sv-invoice-action">Print order copy ↗</a>}
 </div>;
}
