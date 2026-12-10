import React,{useMemo,useState} from "react";
const money=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(value);
export default function CartCheckout({cart,products,onChange,onCompleted}){
 const [form,setForm]=useState({name:"",phone:"",address:"",city:"",state:"",pincode:"",notes:"",website:""});
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[receipt,setReceipt]=useState(null);
 const catalog=useMemo(()=>new Map(products.map(p=>[p.code,p])),[products]);
 const rows=cart.map(line=>{const p=catalog.get(line.code);const valid=p?.showPrice===true&&p.sizes?.includes(line.size)&&typeof p.prices?.[line.size]==="number"&&p.prices[line.size]>0;return {...line,name:p?.name||line.code,price:valid?p.prices[line.size]:null}});
 const total=rows.reduce((sum,r)=>sum+(r.price??0)*r.quantity,0);
 const complete=rows.length>0&&rows.every(r=>r.price!==null);
 function qty(code,size,value){onChange(cart.map(l=>l.code===code&&l.size===size?{...l,quantity:value}:l))}
 function drop(code,size){onChange(cart.filter(l=>l.code!==code||l.size!==size))}
 async function submit(e){
  e.preventDefault();if(!complete)return;
  setBusy(true);setError("");
  try{
   const response=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,items:cart})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(result.error||"Order request failed");
   setReceipt(result);onCompleted();
  }catch(err){setError(err.message||"Unable to submit order request")}finally{setBusy(false)}
 }
 if(receipt)return <section className="sv-cart-page"><div className="sv-cart-success" role="status"><span>✓</span><h1>Order request received</h1><p>Thank you. Your cash-on-delivery request is awaiting confirmation. No online payment was taken.</p><p><strong>Reference:</strong> {receipt.orderId}</p><p><strong>Order total:</strong> {money(receipt.total)}</p><p>We will contact you to confirm availability, shipping and final delivery arrangements.</p><a className="btn" href="#shop">Continue shopping ↗</a></div></section>;
 return <section className="sv-cart-page"><div className="page-heading"><p className="eyebrow">YOUR SHOPPING BAG</p><h1>Review your <em>cart.</em></h1><p>Cash on delivery requests only. Shipping and availability are confirmed separately.</p></div>
 {!cart.length?<div className="empty-feature"><h2>Your bag is empty</h2><p>Choose a fragrance with a visible price to add it to your bag.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>:
 <div className="sv-cart-layout"><div className="sv-cart-list"><h2>Shopping bag ({rows.length})</h2>{rows.map(r=><div className="sv-cart-line" key={r.code+"|"+r.size}><div><strong>{r.name}</strong><small>{r.code} · {r.size}</small><span>{r.price!==null?money(r.price):"Currently unavailable for checkout"}</span></div><div className="sv-cart-qty"><label>Quantity<select aria-label={"Quantity for "+r.name+" "+r.size} value={r.quantity} onChange={e=>qty(r.code,r.size,Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label><button className="outline" type="button" onClick={()=>drop(r.code,r.size)}>Remove</button></div></div>)}<a className="outline" href="#shop">+ Continue shopping</a></div>
 <div className="sv-cart-checkout"><h2>Delivery details</h2><form onSubmit={submit}><div className="sv-cart-fields"><label>Full name<input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Mobile number<input required type="tel" minLength={10} maxLength={24} autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label className="wide">Delivery address<textarea required minLength={10} maxLength={300} autoComplete="street-address" value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>City<input required minLength={2} maxLength={100} autoComplete="address-level2" value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label><label>State<input required minLength={2} maxLength={100} autoComplete="address-level1" value={form.state} onChange={e=>setForm({...form,state:e.target.value})}/></label><label>PIN code<input required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} autoComplete="postal-code" value={form.pincode} onChange={e=>setForm({...form,pincode:e.target.value})}/></label><label>Notes (optional)<input maxLength={500} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><input className="hidden-honeypot" tabIndex={-1} name="website" aria-hidden="true" autoComplete="off" value={form.website} onChange={e=>setForm({...form,website:e.target.value})}/><div className="sv-cart-total"><span>Product subtotal</span><strong>{complete?money(total):"Unavailable"}</strong></div><p className="sv-cart-caveat">Shipping, any applicable charges and delivery availability will be confirmed before your order is accepted. No payment is collected online.</p>{error&&<p className="form-error" role="alert">{error}</p>}<button className="btn" disabled={busy||!complete}>{busy?"Submitting…":"Place COD order request ↗"}</button></form></div></div>}
 </section>;
}
