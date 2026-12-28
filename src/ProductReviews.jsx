import React,{useEffect,useState} from "react";

import {productPath} from "./shop-routing.js";
import "./review-panel.css";
const stars=n=>"★".repeat(n)+"☆".repeat(5-n);
export function ReviewHighlights({products}){
 const [items,setItems]=useState([]);
 useEffect(()=>{let live=true;fetch("/api/reviews/highlights",{cache:"default",credentials:"omit"}).then(r=>r.ok?r.json():{items:[]}).then(data=>{if(live)setItems(Array.isArray(data.items)?data.items:[])}).catch(()=>{});return()=>{live=false}},[]);
 const names=new Map(products.map(p=>[p.code,p.name]));
 const verified=items.filter(item=>item?.verifiedPurchase===true&&names.has(item.code)&&
  typeof item.text==="string"&&item.text.trim()&&Number.isInteger(item.rating)&&item.rating>=1&&item.rating<=5);
 if(!verified.length)return null;
 return <section className="section-block sv-verified-review-section"><div className="section-intro"><div><h2>Verified customer <em>reviews</em></h2></div></div><div className="sv-review-grid">{verified.map(item=><article className="sv-review-card" key={item.id}><span role="img" aria-label={item.rating+" out of 5 stars"}>{stars(item.rating)}</span>
  <p>{item.text}</p>
  <small>Verified purchase{item.date&&Number.isFinite(Date.parse(item.date))&&<> · {dates.format(new Date(item.date))}</>}
   <br/><a href={productPath(item.code)}>{names.get(item.code)}</a></small></article>)}</div></section>;
}

const dates=new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeZone:"Asia/Kolkata"});
export default function ProductReviews({code}){
 const [data,setData]=useState(null),[offset,setOffset]=useState(0),[retry,setRetry]=useState(0);
 const [loading,setLoading]=useState(true),[failed,setFailed]=useState(false);
 const [rating,setRating]=useState(""),[text,setText]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false);
 useEffect(()=>{
  let live=true;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  setLoading(true);setFailed(false);
  fetch("/api/reviews/product/"+encodeURIComponent(code)+(offset?"?offset="+offset:""),{credentials:"omit",signal:controller.signal})
   .then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(page=>{
    if(!Array.isArray(page.items)||!Number.isInteger(page.summary?.count))throw Error();
    if(live)setData(old=>{
     const rows=offset?[...(old?.items||[]),...page.items]:page.items;
     return {summary:page.summary,items:[...new Map(rows.map(r=>[r.id,r])).values()],next:page.items.length?offset+page.items.length:page.summary.count};
    });
   }).catch(()=>{if(live)setFailed(true)}).finally(()=>{clearTimeout(timer);if(live)setLoading(false)});
  return ()=>{live=false;clearTimeout(timer);controller.abort()};
 },[code,offset,retry]);
 async function submit(e){
  e.preventDefault();
  if(busy||sent||!rating||text.trim().length<15)return;
  setBusy(true);setMessage("");
  try{
   const r=await fetch("/api/customer/reviews",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,rating:Number(rating),text:text.trim()})});
   const result=await r.json().catch(()=>({}));
   if(!r.ok||!result.ok)throw Error(result.error||"Could not submit review. Please try again.");
   setSent(true);setText("");setMessage("Thank you. Your review is awaiting moderation.");
  }catch(e){setMessage(e.message)}finally{setBusy(false)}
 }
 const summary=data?.summary;
 return <section className="sv-product-reviews" aria-label="Verified purchase reviews">
  <h3>Verified purchase reviews</h3>
  <p>Only customers who received this product can review it. We check reviews before publishing them.</p>
  {summary?.count>0&&<>
   <p className="sv-review-summary"><strong>{summary.average} / 5</strong> from {summary.count} verified {summary.count===1?"review":"reviews"}</p>
   {summary.distribution?.length===5&&<div className="sv-rating-bars">{[5,4,3,2,1].map(n=><div key={n}>
    <span>{n} {n===1?"star":"stars"}</span><progress aria-hidden="true" max={summary.count} value={summary.distribution[n-1]}/><span>{summary.distribution[n-1]}</span>
   </div>)}</div>}
   <div className="sv-product-review-list">{data.items.map(review=><blockquote key={review.id}>
    <span role="img" aria-label={review.rating+" out of 5 stars"}>{stars(review.rating)}</span>
    <p>{review.text}</p><small>Verified purchase{review.date&&Number.isFinite(Date.parse(review.date))&&" · "+dates.format(new Date(review.date))}</small>
   </blockquote>)}</div>
   {!loading&&!failed&&data.next<summary.count&&<button className="outline" type="button" onClick={()=>setOffset(data.next)}>Show more reviews</button>}
  </>}
  {summary?.count===0&&<p className="sv-muted">No verified reviews published for this product yet.</p>}
  {loading&&<p role="status">Loading customer reviews…</p>}
  {failed&&<div role="alert">Reviews could not be loaded. <button type="button" className="outline" onClick={()=>setRetry(v=>v+1)}>Retry reviews</button></div>}
  <details><summary>Write a review of a delivered order</summary>
   {!sent&&<><p><a href="#account">Sign in</a> with the account you used to order. Please leave out phone numbers, addresses and order IDs.</p>
   <form onSubmit={submit}>
    <label>Rating<select required value={rating} onChange={e=>setRating(e.target.value)}><option disabled value="">Choose a rating</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} {n===1?"star":"stars"}</option>)}</select></label>
    <label>Your review<textarea required minLength={15} maxLength={800} rows={4} value={text} onChange={e=>setText(e.target.value)} aria-describedby="sv-review-length"/></label>
    <small id="sv-review-length">{text.trim().length} / 800 characters · Minimum 15</small>
    <button type="submit" className="btn" disabled={busy||!rating||text.trim().length<15}>{busy?"Submitting…":"Submit review"}</button>
   </form></>}
   {message&&<p role="status">{message}</p>}
  </details>
 </section>;
}
