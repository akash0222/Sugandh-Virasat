import React,{useState} from "react";
import {preference,optedIn,checkoutOptIn} from "./field-performance.jsx";
export default function MeasurementChoice(){
 const [checkout,setCheckout]=useState(checkoutOptIn);
 const [enabled,setEnabled]=useState(optedIn),[error,setError]=useState(false);
 return <section aria-label="Performance measurement">
  <h2>Saved addresses</h2>
  <p>When you choose to save an address, your account stores the recipient name, phone, delivery address and label until you remove it in My Account. Removing a saved address leaves existing order records unchanged.</p>
  <h2>Optional performance measurement</h2>
  <p>Help us measure loading speed, responsiveness and layout stability. On future full page loads, this browser can send the page type, metric and performance band to our store. We keep daily counts for about 30 days. The measurement does not include your name, product code or order details.</p>
  <label><input type="checkbox" checked={enabled} onChange={event=>{
   const value=event.target.checked;
   try{if(value)localStorage.setItem(preference,"yes");else localStorage.removeItem(preference);setEnabled(value);setError(false)}
   catch{setError(true)}
  }}/> Share performance measurements from this browser</label>
  <h2>Optional checkout analytics</h2>
  <p>Help us find checkout problems. We count bag visits, eligible deliveries, submissions and successful COD requests for about 30 days. Only the stage is sent, without contact details, item names or order numbers.</p>
  <label><input type="checkbox" checked={checkout} onChange={e=>{
   try{const value=e.target.checked;localStorage.setItem("sv_checkout_metrics",value?"yes":"no");setCheckout(value);setError(false)}
   catch{setError(true)}
  }}/> Share checkout stages from this browser</label>
  {error&&<p role="alert">This browser could not save your preference.</p>}
 </section>
}
