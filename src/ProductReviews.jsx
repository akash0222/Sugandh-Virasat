import React,{useEffect,useState} from "react";

const stars=n=>"★".repeat(n)+"☆".repeat(5-n);
export function ReviewHighlights(){
 const [items,setItems]=useState([]);
 useEffect(()=>{let live=true;fetch("/api/reviews/highlights",{cache:"default",credentials:"omit"}).then(r=>r.ok?r.json():{items:[]}).then(data=>{if(live)setItems(Array.isArray(data.items)?data.items:[])}).catch(()=>{});return()=>{live=false}},[]);
 if(!items.length)return null;
 return <section className="section-block sv-verified-review-section"><div className="section-intro"><div><p className="eyebrow">GENUINE CUSTOMER FEEDBACK</p><h2>From verified <em>purchases.</em></h2><p>Only reviews associated with delivered orders and approved for publication are shown.</p></div></div><div className="sv-review-grid">{items.map(item=><article className="sv-review-card" key={item.id}><span aria-label={item.rating+" out of 5 stars"}>{stars(item.rating)}</span><p>{item.text}</p><small>Verified purchase · {item.code}</small></article>)}</div></section>;
}
export default function ProductReviews({code}){
 const [data,setData]=useState({summary:{count:0},items:[]}),[loading,setLoading]=useState(true);
 const [rating,setRating]=useState(5),[text,setText]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;setLoading(true);setMessage("");setText("");
  fetch("/api/reviews/product/"+encodeURIComponent(code),{cache:"default",credentials:"omit"}).then(r=>r.ok?r.json():{summary:{count:0},items:[]})
  .then(data=>{if(live)setData(data)}).catch(()=>{}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[code]);
 async function submit(e){
  e.preventDefault();setBusy(true);setMessage("");
  try{
   const r=await fetch("/api/customer/reviews",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,rating,text})});
   const d=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(d.error||(r.status===401?"Sign in before submitting a review.":"Could not submit review"));
   setMessage(d.message||"Submitted for moderation");setText("");
  }catch(e){setMessage(e.message)}finally{setBusy(false)}
 }
 return <section className="sv-product-reviews"><h3>Verified purchase reviews</h3>
  {loading?<div className="sv-review-skeleton" role="status">Loading customer reviews…</div>:data.summary?.count>0?<><p className="sv-review-summary"><strong>{data.summary.average} / 5</strong> from {data.summary.count} verified {data.summary.count===1?"review":"reviews"}</p><div className="sv-product-review-list">{data.items.map(review=><blockquote key={review.id}><span aria-label={review.rating+" out of 5 stars"}>{stars(review.rating)}</span><p>{review.text}</p><small>Verified purchase</small></blockquote>)}</div></>:<p className="sv-muted">No verified reviews published for this product yet.</p>}
  <details><summary>Write a review of a delivered order</summary><p>Sign in with the account used for the order. Only delivered purchases are eligible. Reviews are checked before appearing publicly.</p><form onSubmit={submit}><label>Rating<select value={rating} onChange={e=>setRating(Number(e.target.value))}>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} stars</option>)}</select></label><label>Your review<textarea required minLength={15} maxLength={800} rows={3} value={text} onChange={e=>setText(e.target.value)} placeholder="Your experience with the purchased product"/></label><button type="submit" className="btn" disabled={busy||text.trim().length<15}>{busy?"Submitting…":"Submit review"}</button></form>{message&&<p role="status">{message}</p>}</details>
 </section>;
}
