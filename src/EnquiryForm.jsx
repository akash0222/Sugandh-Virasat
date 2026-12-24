import React,{useState} from "react";
import {enquiryContact} from "../api/enquiry-contact.js";

export default function EnquiryForm({emailEnabled=false,products=[],productQuestion=false,initialCode="",initialPack=""}){
 const [code,setCode]=useState(initialCode);
 const [pack,setPack]=useState(initialPack);
 const [method,setMethod]=useState("phone");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [sent,setSent]=useState(false);
 const product=products.find(item=>item.code===code);
 const size=product?.sizes?.includes(pack)?pack:"";
 const whatsapp=method==="phone";

 async function submit(event){
  event.preventDefault();
  if(busy)return;
  const form=event.currentTarget;
  const data=new FormData(form);
  const contact=enquiryContact({[method]:data.get(method)});
  const name=data.get("name").trim(),message=data.get("message").trim();
  if(contact.error){setError(contact.error);return}
  if(!name||message.length<5){setError("Enter your name and a message of at least 5 characters.");return}
  if(code&&!product){setError("Choose a listed product or select General enquiry.");return}
  const items=product?[{name:product.name,code:product.code,size}]:[];
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/enquiries",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name,...contact,type:data.get("type"),message,items,website:data.get("website")})
   });
   const result=await response.json().catch(()=>({}));
   if(!response.ok||!result.ok)throw Error(result.error||"We could not send your enquiry. Please try again.");
   form.reset();
   setSent(true);
  }catch(err){setError(err.message||"Please try again or contact us on WhatsApp.")}
  finally{setBusy(false)}
 }

 if(sent)return <div role="status"><p>Thank you. We received your enquiry and will reply by {whatsapp?"WhatsApp":"email"}.</p>
  <button type="button" className="outline" onClick={()=>setSent(false)}>Send another enquiry</button></div>;
 return <form className="enquiry-form" onSubmit={submit}>
  {productQuestion&&<>
   <label>Product
    <select value={code} onChange={e=>{setCode(e.target.value);setPack("")}}>
     <option value="">General enquiry</option>
     {code&&!product&&<option value={code} disabled>Product unavailable</option>}
     {products.map(item=><option key={item.code} value={item.code}>{item.name} · {item.code}</option>)}
    </select>
   </label>
   {product&&<label>Pack size
    <select value={size} onChange={e=>setPack(e.target.value)}>
     <option value="">All sizes</option>
     {product.sizes.map(value=><option key={value}>{value}</option>)}
    </select>
   </label>}
  </>}
  <div className="form-columns">
   <label>Your name *<input name="name" autoComplete="name" placeholder="Full name" maxLength={100} required/></label>
   <label>Enquiry type<select name="type"><option>Retail</option><option>Wholesale</option><option>Gifting</option></select></label>
  </div>
  <div className="form-columns">
   {emailEnabled&&<label>Reply by<select disabled={busy} value={method} onChange={e=>{setMethod(e.target.value);setError("")}}>
    <option value="phone">WhatsApp</option><option value="email">Email</option>
   </select></label>}
   <label>{whatsapp?"WhatsApp number":"Email address"} *
    <input key={method} type={whatsapp?"tel":"email"} name={method} autoComplete={whatsapp?"tel":"email"} placeholder={whatsapp?"+91 98765 43210":"you@example.com"} maxLength={whatsapp?24:254} required/>
   </label>
  </div>
  <label>Your message *<textarea name="message" minLength={5} maxLength={1000} placeholder="What would you like to know?" required/></label>
  <label className="hidden-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label>
  {error&&<p className="form-error" role="alert">{error}</p>}
  <button className="btn submit-btn" type="submit" disabled={busy}>{busy?"Sending…":"Send enquiry"} <span aria-hidden="true">↗</span></button>
  <small>We use your details only to reply to this enquiry.</small>
 </form>
}
