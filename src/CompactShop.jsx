import {productPath} from "./shop-routing.js";
import React,{useEffect,useRef,useState} from "react";
import {Icon} from "./ShopTools.jsx";
import {quickAddRemaining,quickAddVariant,sellableSizes} from "./quick-add.js";
import {MAX_CART_LINES,MAX_CART_UNITS} from "./cart-utils.js";

export function ShopCard({product:p,cart,saved,toggle,choose,add,currency,startingPrice,children}){
 const [selection,select]=useState("");
 const packs=sellableSizes(p);
 const selected=packs.includes(selection)?selection:quickAddVariant(p);
 const quantity=cart.find(line=>line.code===p.code&&line.size===selected)?.quantity||0;
 const remaining=quickAddRemaining(p,selected,cart,{maxUnits:MAX_CART_UNITS,maxLines:MAX_CART_LINES});
 const price=selected?p.prices[selected]:packs.length?Math.min(...packs.map(size=>p.prices[size])):startingPrice(p);
 function follow(event){
  if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  choose(p);
 }
 const status=!packs.length?(p.showPrice?"Sold out":"Enquire"):null;
 return <article className="sv-tile">
  <div className="tile-media">
   <a className="tile-picture" href={productPath(p.code)} onClick={follow} aria-label={"View "+p.name}>{children}</a>
   {(status||p.featured)&&<span className="tile-badge">{status||"Featured"}</span>}
   <button className="tile-heart" type="button" aria-pressed={saved} aria-label={saved?"Remove "+p.name+" from wishlist":"Save "+p.name+" to wishlist"} onClick={e=>toggle(e,p.code)}><Icon name="heart"/></button>
  </div>
  <div className="tile-info">
   <div className="tile-meta">{p.category}{quantity>0&&<a href="#cart" aria-live="polite">{quantity} in bag</a>}</div>
   <h3><a href={productPath(p.code)} onClick={follow}>{p.name}</a></h3>
   <p>{p.notes}</p>
   <div className="tile-price" aria-live="polite">{price==null?"Price on request":<>{!selected&&packs.length>1&&<small>From </small>}{currency(price)}</>}</div>
   <div className="tile-packs" role="group" aria-label={"Pack size for "+p.name}>
    {packs.length?(p.sizes||[]).map(size=><button key={size} type="button" disabled={!packs.includes(size)} aria-pressed={size===selected} onClick={()=>select(size)}>{size}</button>):<small>{p.showPrice?"Currently unavailable":"Ask about availability"}</small>}
   </div>
   {!packs.length?<button className="tile-action secondary" onClick={()=>choose(p)}>View details</button>:
    <button type="button" className="tile-action" disabled={!!selected&&!remaining} onClick={()=>selected?add(p,selected):choose(p)}>
     {!selected?"Choose size":remaining?<><Icon name="bag"/>Add to bag</>:quantity?"Limit reached":"Bag full"}
    </button>}
  </div>
 </article>
}

export function Categories({categories,open}){
 const ref=useRef(null);
 useEffect(()=>{
  function dismiss(e){if(!ref.current?.contains(e.target))ref.current.open=false}
  document.addEventListener("pointerdown",dismiss);
  document.addEventListener("focusin",dismiss);
  return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("focusin",dismiss)};
 },[]);
 return <details ref={ref} className="sv-customer-nav sv-categories" onKeyDown={e=>{if(e.key==="Escape"){ref.current.open=false;ref.current.firstChild.focus()}}}>
  <summary>Categories<Icon name="down"/></summary>
  <div className="sv-customer-menu">{["All",...categories].map(name=><a key={name} href="#shop" onClick={()=>{ref.current.open=false;open(name)}}>{name==="All"?"All products":name}</a>)}</div>
 </details>
}

export function Campaign({items}){
 const [index,setIndex]=useState(0);
 const [paused,setPaused]=useState(()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const [hover,setHover]=useState(false);
 const n=items.length;
 useEffect(()=>{
  if(n<2||paused||hover)return;
  const timer=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%n)},7000);
  return()=>clearInterval(timer);
 },[n,paused,hover]);
 if(!n)return null;
 const banner=items[index%n];
 return <section className="sv-campaign" aria-label="Store promotions" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)} onFocus={e=>{if(e.target.matches(":focus-visible"))setPaused(true)}}>
  <div className="sv-campaign-copy"><p className="eyebrow">FROM SUGANDH VIRASAT</p><h2>{banner.title}</h2>{banner.subtitle&&<p>{banner.subtitle}</p>}<a className="btn" href={banner.href}>Explore</a></div>
  {banner.imageUrl&&<img key={banner.imageUrl} src={banner.imageUrl} alt="" referrerPolicy="no-referrer" onError={e=>e.currentTarget.hidden=true}/>}
  {n>1&&<div className="sv-campaign-controls">
   <button aria-label="Previous banner" onClick={()=>setIndex(i=>(i+n-1)%n)}>‹</button>
   <span>{index%n+1} / {n}</span>
   <button aria-label="Next banner" onClick={()=>setIndex(i=>(i+1)%n)}>›</button>
   <button className="rotation" onClick={()=>setPaused(v=>!v)}>{paused?"Play":"Pause"}</button>
  </div>}
 </section>
}
