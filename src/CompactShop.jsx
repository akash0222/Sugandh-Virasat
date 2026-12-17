import {localImageProps} from "./responsive-images.js";
import {inspiration} from "./scent-inspiration.js";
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
   <a className="tile-picture" href={productPath(p.code)} onClick={follow} ><span className="sv-screen-reader">View {p.name}</span>{children}</a>
   {(status||p.featured)&&<span className="tile-badge">{status||"Featured"}</span>}
   <button className="tile-heart" type="button" aria-pressed={saved} aria-label={saved?"Remove "+p.name+" from wishlist":"Save "+p.name+" to wishlist"} onClick={e=>toggle(e,p.code)}><Icon name="heart"/></button>
  </div>
  <div className="tile-info">
   <div className="tile-meta">{p.category}{quantity>0&&<a href="#cart" aria-live="polite">{quantity} in bag</a>}</div>
   <h3><a href={productPath(p.code)} onClick={follow}>{p.name}</a></h3>
   <p>{inspiration(p)||p.notes}</p>
   <div className="tile-price" aria-live="polite">{price==null?"Price on request":<>{!selected&&packs.length>1&&<small>From </small>}{currency(price)}</>}</div>
   <small className="sv-pack-hint">{!packs.length?"Availability":selected?selected+" selected":"Select a pack"}</small>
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
  function dismiss(e){if(!ref.current||ref.current.contains(e.target))return;if(e.target.closest?.("#public-nav"))return;ref.current.open=false}
  document.addEventListener("pointerdown",dismiss);
  document.addEventListener("focusin",dismiss);
  return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("focusin",dismiss)};
 },[]);
 return <details ref={ref} className="sv-customer-nav sv-categories" onKeyDown={e=>{if(e.key==="Escape"&&ref.current.open){e.stopPropagation();ref.current.open=false;ref.current.firstChild.focus()}}}>
  <summary>Categories<Icon name="down"/></summary>
  <div className="sv-customer-menu sv-luxury-mega"><div className="sv-mega-links"><strong>Discover our collection</strong>{["All",...categories].map(name=><a key={name} href="#shop" onClick={()=>{ref.current.open=false;open(name)}}>{name==="All"?"All products":name}</a>)}</div><a className="sv-mega-editorial" href="#shop" onClick={()=>{ref.current.open=false;open("All")}}><img src="/products/SV-006.webp" {...localImageProps("/products/SV-006.webp","240px")} alt="Illustrative oud attar concept" loading="eager" fetchPriority="low" decoding="async"/><span>Explore the fragrance collection ↗</span></a></div>
 </details>
}
export {Campaign} from "./Campaign.jsx";
