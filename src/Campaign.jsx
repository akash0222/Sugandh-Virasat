import React,{useEffect,useRef,useState} from "react";
import "./campaign.css";

const destinations={"#shop":"Shop the collection","#gallery":"Explore collections","#about":"Read our story","#contact":"Get in touch","#home":"Browse categories"};

export function Campaign({items,preview=false,resetShop}){
 const [index,select]=useState(0);
 const [paused,setPaused]=useState(()=>preview||window.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const [hover,setHover]=useState(false);
 const [failed,setFailed]=useState("");
 const pointer=useRef(null);
 const count=items.length;
 const current=index%count;
 const item=items[current];
 useEffect(()=>{
  if(count<2||paused||hover)return;
  const timer=setInterval(()=>{if(!document.hidden)select(i=>(i+1)%count)},7000);
  return()=>clearInterval(timer);
 },[count,paused,hover]);
 if(!item)return null;
 function go(i){setPaused(true);select((i+count)%count)}
 const href=item.href;
 const Heading=preview?"h3":"h1";
 const photo=item.imageUrl&&item.imageUrl!==failed&&/^https:\/\//i.test(item.imageUrl);
 return <section className={"sv-promo"+(photo?" has-art":"")} aria-label="Store promotions" aria-roledescription="carousel"
  onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(true)}} onPointerLeave={()=>setHover(false)}
  onFocus={e=>{if(e.target.matches(":focus-visible")&&!e.target.closest(".promo-play"))setPaused(true)}}
  onTouchStart={e=>{pointer.current=e.touches[0]}}
  onTouchEnd={e=>{
   const first=pointer.current,last=e.changedTouches[0];
   if(!first||count<2)return;
   const dx=first.clientX-last.clientX;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(first.clientY-last.clientY))go(current+Math.sign(dx));
  }}>
  <div className="promo-copy" aria-live={paused?"polite":"off"} aria-atomic="true">
   <div className="promo-kicker">Sugandh Virasat</div>
   <Heading>{item.title||"Your headline"}</Heading>
   {item.subtitle&&<p>{item.subtitle}</p>}
   {preview?<span className="promo-go">{destinations[item.href]}</span>:<a className="promo-go" href={href} onClick={e=>{if(href==="#shop")resetShop?.();if(href==="#home"){e.preventDefault();document.querySelector(".sv-retail-categories")?.scrollIntoView()}}}>{destinations[item.href]} <span aria-hidden="true">→</span></a>}
  </div>
  {photo?<div className="promo-art"><img key={item.imageUrl} alt="" src={item.imageUrl} referrerPolicy="no-referrer" loading={preview?"lazy":"eager"} decoding="async" fetchPriority={!preview&&current===0?"high":"auto"} onError={()=>setFailed(item.imageUrl)}/></div>:
   preview?<div aria-hidden="true" className="promo-seal"><span>सुगंध<br/>विरासत</span></div>:<div className="promo-art promo-atelier-art"><img src="/campaign/atelier-hero.webp" alt="" width="1536" height="1024" loading="eager" decoding="async" fetchPriority="high"/><small>Illustrative campaign</small></div>}
  {preview&&item.imageUrl&&!photo&&<small>Image unavailable. The text layout will be used.</small>}
  {count>1&&<div className="promo-controls">
   <button type="button" aria-label="Previous banner" onClick={()=>go(current-1)}>‹</button>
   {items.map((b,i)=><button className="promo-dot" type="button" key={b.id} aria-label={"Show banner "+(i+1)} aria-current={i===current?"true":undefined} onClick={()=>go(i)}/>)}
   <button type="button" aria-label="Next banner" onClick={()=>go(current+1)}>›</button>
   <button type="button" className="promo-play" onClick={()=>setPaused(v=>!v)}>{paused?"Play":"Pause"}</button>
  </div>}
 </section>
}

