import {localImageProps,viewerImageProps} from "./responsive-images.js";
import {inspiration} from "./scent-inspiration.js";
import {productConceptGallery} from "./catalogue-media.js";
import {discoverProducts} from "./catalogue-discovery.js";
import React,{useState,useEffect,useRef,useLayoutEffect} from "react";
import {attributes} from "../api/merchandising.js";
const paths={
 heart:"M20 5c-2-2-6-2-8 1-2-3-6-3-8-1s-2 6 0 8l8 8 8-8c2-2 2-6 0-8Z",
 search:"M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6",
 user:"M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 8 0 0 1 16 0",
 bag:"M5 7h14l1 14H4L5 7ZM9 10V6a3 3 0 0 1 6 0v4",
 home:"m2 11 10-9 10 9M5 9v12h14V9M10 21v-7h4v7",
 shop:"M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z",
 down:"m6 9 6 6 6-6",menu:"M3 5h18M3 12h18M3 19h18",close:"m5 5 14 14M19 5 5 19",
 support:"M3 15v-3a9 9 0 1 1 18 0v5q0 4-6 4h-3M3 12h4v6H3ZM21 12h-4v6h4Z",
 leaf:"M4 19Q0 6 21 3 20 22 4 19ZM2 22 15 9"
};
export function Icon({name}){
 return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}
export function Support(){
 const ref=useRef(null);
 useEffect(()=>{
  function close(e){if(!ref.current?.contains(e.target))ref.current.open=false}
  document.addEventListener("pointerdown",close);
  return()=>document.removeEventListener("pointerdown",close);
 },[]);
 return <details ref={ref} className="sv-customer-nav support-dropdown" onKeyDown={e=>{if(e.key==="Escape"){ref.current.open=false;ref.current.firstChild.focus()}}}><summary><Icon name="support"/>Customer Support<Icon name="down"/></summary><div className="sv-customer-menu" onClick={()=>ref.current.open=false}><a href="#contact">Contact us</a><a href="#enquiry">Product enquiries</a><a href="#track-order">Track an order</a></div></details>
}
export function Search({products,query,filters,setQuery,choose,submit}){
 const [open,setOpen]=useState(false),[index,setIndex]=useState(-1);
 const q=filters.search.trim().toLowerCase();
 const rank=p=>{
  const name=p.name.toLowerCase(),code=p.code.toLowerCase();
  if(name===q||code===q)return 0;
  return name.startsWith(q)||code.startsWith(q)?1:2;
 };
 const matches=open&&query.trim()?discoverProducts(products,filters).sort((a,b)=>rank(a)-rank(b)).slice(0,6):[];
 const visible=open&&matches.length>0;
 useEffect(()=>{
  if(!visible)return;
  const list=document.getElementById("sv-options");
  if(!list)return;
  if(index<0){list.scrollTop=0;return}
  const option=list.children[index];
  if(!option)return;
  const top=option.offsetTop,bottom=top+option.offsetHeight;
  if(top<list.scrollTop)list.scrollTop=top;
  else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight;
 },[visible,index,query]);
 function pick(product){setOpen(false);document.getElementById("sv-global-product-search")?.blur();setIndex(-1);choose(product,filters.pack)}
 return <form className="sv-global-search" role="search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)){setOpen(false);setIndex(-1)}}} onSubmit={e=>{e.preventDefault();if(visible&&matches[index])pick(matches[index]);else{setOpen(false);e.currentTarget.querySelector("input").blur();submit()}}}>
 <Icon name="search"/><input id="sv-global-product-search" type="search" autoComplete="off" aria-label="Search all products" role="combobox" aria-expanded={visible} aria-controls="sv-options" aria-autocomplete="list" aria-activedescendant={visible&&matches[index]?"result-"+index:undefined} placeholder="Search fragrances" value={query} onChange={e=>{setQuery(e.target.value);setOpen(true);setIndex(-1)}} onFocus={()=>{setOpen(true);setIndex(-1)}} onKeyDown={e=>{
 if(e.key==="Escape"){e.preventDefault();e.stopPropagation();setOpen(false);setIndex(-1);return}
 if(matches.length&&["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();setOpen(true);setIndex(i=>e.key==="ArrowDown"?(i+1)%matches.length:i<=0?matches.length-1:i-1)}
 }}/><button type="submit" aria-label="Search products">Search</button>
 <div id="sv-options" role="listbox" aria-label="Matching products" hidden={!visible}>{matches.map((p,i)=><div role="option" key={p.code} id={"result-"+i} aria-selected={index===i} onMouseDown={e=>e.preventDefault()} onClick={()=>pick(p)}>{p.name}{filters.pack?<small>{filters.pack}</small>:p.category&&!p.name.toLowerCase().endsWith(p.category.toLowerCase())&&<small>{p.category}</small>}</div>)}</div></form>
}
export function ProfilePreview({product}){
 const profile=product.scentProfile?.trim()||product.fragranceNotes?.trim()||inspiration(product);
 return profile?<small className="sv-profile-preview">{profile}</small>:null;
}
export function Details({product}){
 const label=inspiration(product);
 return <dl className="sv-facts"><div><dt>Product code</dt><dd>{product.code}</dd></div>
  <div><dt>Collection</dt><dd>{product.category}</dd></div>
  {product.sizes?.length>0&&<div><dt>Pack options</dt><dd>{product.sizes.join(" · ")}</dd></div>}{label&&<div><dt>Scent inspiration</dt><dd>{label}</dd></div>}{Object.entries(attributes).map(([key,label])=>product[key]?<div key={key}><dt>{label}</dt><dd>{product[key]}</dd></div>:null)}</dl>
}
export function Photos({product,children,size}){
 const [chosen,setChosen]=useState(""),[zoom,setZoom]=useState(false),[broken,setBroken]=useState([]);
 const [expanded,setExpanded]=useState(false);
 // Larger desktop previews use the original when needed. Phones fetch it on zoom.
 const [desktop,setDesktop]=useState(()=>matchMedia("(min-width: 801px)").matches);
 useEffect(()=>{
  const layout=matchMedia("(min-width: 801px)");
  const sync=()=>setDesktop(layout.matches);
  sync();
  layout.addEventListener("change",sync);
  return ()=>layout.removeEventListener("change",sync);
 },[]);
 const swipe=useRef(null),viewer=useRef(null),dialog=useRef(null),large=useRef(null);
 const photos=[...new Set([product.imageUrl,...(product.gallery||[])])].filter(u=>u&&!broken.includes(u));
 const fallback=productConceptGallery(product);
 const links=photos.length?photos:fallback.filter(u=>!broken.includes(u));
 const currentIndex=Math.max(0,links.indexOf(chosen));
 const current=links[currentIndex];
 function show(i){setZoom(false);setChosen(links[(i+links.length)%links.length])}
 const focalPoint=useRef(null);
 useLayoutEffect(()=>{
  const area=expanded?large.current:viewer.current;
  if(!area)return;
  const {x,y}=focalPoint.current||{x:.5,y:.5};
  focalPoint.current=null;
  area.scrollTo(zoom?area.scrollWidth*x-area.clientWidth/2:0,zoom?area.scrollHeight*y-area.clientHeight/2:0);
 },[zoom,current,expanded]);
 function imageFailed(img,url){
  if(img.hasAttribute("srcset")&&img.currentSrc!==img.src){
   img.removeAttribute("srcset");
   img.src=url;
   return;
  }
  setBroken(old=>old.includes(url)?old:[...old,url]);
  if(url===current){setZoom(false);setChosen("")}
 }
 const swipeHandlers={
   onTouchCancel:()=>{swipe.current=null},
   onTouchStart:e=>{swipe.current=e.touches.length===1?e.touches[0]:null},
   onTouchEnd:e=>{
    const start=swipe.current,end=e.changedTouches[0];
    swipe.current=null;
    if(!start||!end||zoom||links.length<2||e.touches?.length)return;
    const dx=start.clientX-end.clientX;
    if(Math.abs(dx)>=40&&Math.abs(dx)>1.35*Math.abs(start.clientY-end.clientY)){show(currentIndex+(dx>0?1:-1));swipe.current="moved";setTimeout(()=>{if(swipe.current==="moved")swipe.current=null},400)}
   }
 };
 if(!current)return children;
 return <section className="sv-photos" aria-label="Product gallery" onKeyDown={e=>{
  if(e.key==="Escape")setZoom(false);
  if((!zoom||(dialog.current?.open&&e.target!==large.current))&&links.length>1&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){
   e.preventDefault();
   const next=e.key==="Home"?0:e.key==="End"?links.length-1:(currentIndex+(e.key==="ArrowRight"?1:-1)+links.length)%links.length;
   show(next);
   const rail=e.target.closest(".gallery-rail");
   if(rail&&e.target.matches("button[aria-pressed]"))rail.querySelectorAll("button[aria-pressed]")[next]?.focus();
  }
 }}>
  <div className="sv-gallery-image-area">
  <button ref={viewer} className="sv-zoom" type="button" aria-pressed={zoom} aria-label={zoom?"Reset zoom":"Zoom product image"}
   {...swipeHandlers}
   onClick={e=>{if(swipe.current==="moved"&&e.detail){swipe.current=null;return}
    if(!zoom&&e.detail){
     const box=e.currentTarget.getBoundingClientRect();
     focalPoint.current={x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height};
    }
    setZoom(v=>!v)}}>
   <img key={current} src={current} {...(!zoom?viewerImageProps(current,desktop):{})} loading="eager" decoding="async" fetchPriority="high" referrerPolicy="no-referrer" alt={product.name+(photos.length?" view "+(currentIndex+1):" — illustrative product concept, view "+(currentIndex+1))} onError={e=>imageFailed(e.currentTarget,current)}/>
  </button>
  <div className="sv-photo-tools"><span className="sv-screen-reader" role="status">{`Image ${currentIndex+1} of ${links.length}`}</span>
   <button type="button" aria-label="Full screen" aria-haspopup="dialog" onClick={()=>{setZoom(false);setExpanded(true);dialog.current.showModal()}}><span aria-hidden="true">⛶</span></button>
  </div>
  </div>
  <dialog className="sv-gallery-dialog" ref={dialog} aria-label={product.name+" gallery"} onClose={()=>{setZoom(false);setExpanded(false)}}>
   {expanded&&<><div className="sv-view-head"><strong>{product.name}</strong><button type="button" onClick={()=>dialog.current.close()}>Close</button></div>
   <div ref={large} {...swipeHandlers} className="sv-large-view" tabIndex={zoom?0:-1} data-zoom={zoom}>
    { /* Use the original asset only when the viewer opens. */ }
    <img src={current} alt={product.name+(photos.length?" view "+(currentIndex+1):" — illustrative product concept, view "+(currentIndex+1))} referrerPolicy="no-referrer" onError={e=>imageFailed(e.currentTarget,current)}/>
   </div>
   <div className="sv-view-foot">
    {links.length>1&&<button type="button" aria-label="Previous image" onClick={()=>show(currentIndex-1)}>‹</button>}
    <span className="sv-screen-reader" aria-live="polite">{`${currentIndex+1} / ${links.length}`}</span>
    <button type="button" aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>{zoom?"Reset zoom":"Zoom in"}</button>
    {links.length>1&&<button type="button" aria-label="Next image" onClick={()=>show(currentIndex+1)}>›</button>}
   </div></>}
  </dialog>
  {links.length>1&&<div className="gallery-rail">
   <button type="button" aria-label="Previous photo" onClick={()=>show(currentIndex-1)}>‹</button>
   {links.map((url,i)=><button key={url} type="button" aria-label={"Show photo "+(i+1)} aria-pressed={i===currentIndex} onClick={()=>show(i)}><img src={url} {...localImageProps(url,"(max-width: 760px) 54px, 68px")} loading="lazy" decoding="async" fetchPriority="low" referrerPolicy="no-referrer" alt="" onError={e=>imageFailed(e.currentTarget,url)}/></button>)}
   <button type="button" aria-label="Next photo" onClick={()=>show(currentIndex+1)}>›</button>
  </div>}
  {!photos.length&&<p className="sv-image-disclosure">{product.code==="SV-DB-001"&&size?.endsWith(" sticks")?
   "The illustration shows cones. You selected incense sticks.":
   "Product images are illustrations; actual packaging may differ."}</p>}
 </section>
}
