import {observeVisit} from "./field-performance.jsx";
import {lifestyleConcept,storefrontMedia,searchThumbnail} from "./catalogue-media.js";
import {localImageProps} from "./responsive-images.js";
import photoManifest from "../public/products/manifest.json";
import {unitPrice,bestPack} from "./pack-units.js";
import {pageMeta,updateHead} from "./page-meta.js";
import {readRoute,productPath} from "./shop-routing.js";
import {Icon,Support,Search,Photos,Details} from "./ShopTools.jsx";
import {deliveryTiming,estimate,getPin,keepPin} from "./delivery.js";
import {supportContacts,productNotes} from "./storefront.js";
import {isPlaceholder} from "../api/policy-text.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
import{createRoot}from"react-dom/client";
const MeasurementChoice=React.lazy(()=>import("./MeasurementChoice.jsx"));
const Admin=React.lazy(()=>import("./Admin.jsx"));
const CartCheckout=React.lazy(()=>import("./CartCheckout.jsx"));
import {validateCart,addCartQuantity,MAX_CART_UNITS,MAX_CART_LINES,cartUnits} from "./cart-utils.js";
import {sellableSizes,quickAddRemaining} from "./quick-add.js";
const ReviewHighlights=React.lazy(()=>import("./ProductReviews.jsx").then(m=>({default:m.ReviewHighlights})));
const ProductReviews=React.lazy(()=>import("./ProductReviews.jsx"));
function DeferredReviews({children,reserve=false}){
 const ref=useRef(null),[visible,setVisible]=useState(false);
 useEffect(()=>{if(typeof IntersectionObserver==="undefined"){setVisible(true);return}const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect()}},{rootMargin:"400px"});if(ref.current)observer.observe(ref.current);return()=>observer.disconnect()},[]);
 return <div ref={ref} style={reserve?{minHeight:120}:undefined}>{visible&&<React.Suspense fallback={reserve?<p role="status">Loading customer reviews…</p>:null}>{children}</React.Suspense>}</div>;
}
const OrderTracking=React.lazy(()=>import("./OrderTracking.jsx"));
const MyOrders=React.lazy(()=>import("./MyOrders.jsx"));
const CustomerAccount=React.lazy(()=>import("./CustomerAccount.jsx"));
import {discoverProducts,availableForCOD,visibleStartingPrice,matchesCategory} from "./catalogue-discovery.js";
import {sanitizeCodes,toggleWishlist,recordView,resolveCodes,RECENT_LIMIT} from "./customer-collections.js";
import {Campaign,Categories,ShopCard} from "./CompactShop.jsx";
import "./style.css";
import "./compact-shop.css";
import "./product-page.css";
import "./storefront-layout.css";
import "./atelier-storefront.css";
import "./phase-49-storefront.css";
// Product layout is tiny; resolve it with the entry rather than delaying its first image.
import ProductLayout from "./ProductLayout.jsx";

class RouteBoundary extends React.Component {
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  return this.state.failed?<section className="section-block" role="alert">
   <h1>Unable to load this page</h1><button className="btn" onClick={()=>location.reload()}>Reload page</button>
  </section>:this.props.children;
 }
}

const names=["Gulab-e-Shahi","Mogra Mehfil","Mitti Ki Khushboo","Khus-e-Bahar","Chandan Amrit","Oud-e-Sultan","Musk Safed","Shahi Shamama","Kesar Mahal","Kewra Noor"];
const families=["All","Attar","Floral","Earthy","Woody","Musk","Spiced","Rose Water","Dhoop Batti","Agarbatti"];
const familyDetails=[["Attar","Traditional perfume oils","❦"],["Floral","Petals & blossoms","✿"],["Earthy","Rain & rooted notes","◈"],["Woody","Warm & profound","♧"],["Musk","Soft & delicate","◇"],["Spiced","Warm & expressive","✧"],["Rose Water","Rose water","✿"],["Dhoop Batti","Traditional dhoop","♨"],["Agarbatti","Incense sticks","✧"]];

const currency=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:Number.isInteger(value)?0:2,maximumFractionDigits:2}).format(value);
const publicPrice=(p,size)=>p?.showPrice===true&&typeof p.prices?.[size]==="number"&&p.prices[size]>0?p.prices[size]:null;
const startingPrice=p=>{const available=(p.sizes||[]).map(sz=>publicPrice(p,sz)).filter(v=>v!==null);return available.length?Math.min(...available):null;};
import {Bottle,ProductVisual} from "./ProductVisual.jsx";
function CollectionVisual({variant,photoCodes,priority=false}){
 const has=(code)=>photoCodes.includes(code);
 const photo=(code,label,primary=false)=>has(code)?<img src={"/products/"+code+".webp"} alt={label} {...localImageProps("/products/"+code+".webp","(max-width: 800px) 30vw, 220px")} loading={priority?"eager":"lazy"} fetchPriority={priority&&primary?"high":"auto"} decoding="async"/>:null;
 if(variant==="classic")return <div className="collection-visual collection-classic" role="img" aria-label="Illustrative classic attar collection featuring three golden-capped glass bottles">
  <div className="classic-vials">{["SV-001","SV-002","SV-010"].map((code,i)=><div className={"classic-vial classic-vial-"+i} key={code}>{photo(code,"Classic attar bottle concept",i===1)||<span className="vial-fallback">❦</span>}</div>)}</div><span className="collection-watermark">CLASSIC</span>
 </div>;
 if(variant==="heritage")return <div className="collection-visual collection-heritage" role="img" aria-label="Illustrative carved wooden presentation case with an attar bottle">
  <div className="wooden-case"><div className="wooden-arch">❦</div><span>SUGANDH<br/>VIRASAT</span></div><div className="heritage-vial">{photo("SV-003","Mitti Ki Khushboo attar concept")||<span className="vial-fallback">❦</span>}</div>
 </div>;
 if(variant==="royal")return <div className="collection-visual collection-royal">{photo("SV-006","Oud-e-Sultan ornamental amber attar concept")||<span className="vial-fallback">❦</span>}<span className="royal-gilt">ROYAL SIGNATURE</span></div>;
 return <div className="collection-visual collection-gift" role="img" aria-label="Illustrative gift presentation case containing five attar fragrance bottles">
 <div className="gift-lid"><span>❦</span><strong>SUGANDH VIRASAT</strong><small>HERITAGE FRAGRANCES</small></div><div className="gift-tray">{["SV-001","SV-002","SV-003","SV-006","SV-009"].map(code=><div className="gift-vial" key={code}>{photo(code,code+" gift bottle concept")||<span className="vial-fallback">❦</span>}</div>)}</div>
 </div>;
}
// Original editorial mood imagery. These scenes do not identify actual products,
 // ingredients, packaging or manufacturing facilities.
const editorialScent={
 "Floral":{image:"floral",description:"Petals, blossoms and soft floral moods."},
 "Earthy":{image:"earthy",description:"The evocative colours and textures of rain-soaked earth."},
 "Woody":{image:"woody",description:"Warm wood tones and deep, contemplative fragrance moods."},
 "Rose Water":{image:"rose-water",description:"Rose-inspired colour, freshness and delicate botanicals."},
 "Dhoop Batti":{image:"incense",description:"An atmosphere inspired by traditional Indian incense rituals."},
 "Agarbatti":{image:"incense",description:"An atmosphere inspired by traditional Indian incense rituals."}
};
const editorialPath=name=>"/campaign/editorial-"+name+".webp";
const editorialImageProps=(name,sizes)=>({srcSet:editorialPath(name).replace(".webp","-small.webp")+" 480w, "+(import.meta.env.PROD?editorialPath(name).replace(".webp","-720.webp")+" 720w, ":"")+editorialPath(name)+" "+(name==="craft"?1200:1000)+"w",sizes,width:name==="craft"?1200:1000,height:name==="craft"?800:667});
const homeCollections=[
 {name:"Attar",label:"Attar",photo:"/campaign/palace-attar.webp"},
 {name:"Rose Water",label:"Gulab Jal",photo:"/campaign/palace-gulab.webp"},
 {name:"Dhoop Batti",label:"Dhoop Batti",photo:"/campaign/palace-dhoop.webp"},
 {name:"Agarbatti",label:"Agarbatti",photo:"/campaign/palace-agarbatti.webp"}
];
function ScentEditorial({category}){
 const mood=editorialScent[category];
 if(!mood)return null;
 return <figure className="sv-scent-editorial" aria-label="Illustrative scent inspiration"><div className="sv-scent-art"><img src={editorialPath(mood.image)} {...editorialImageProps(mood.image,"(max-width: 800px) 90vw, 46vw")} alt={category+" — illustrative fragrance mood"} fetchPriority="low" loading="lazy" decoding="async"/></div><figcaption><h2>{category==="Rose Water"?"Rose water":category} <em>inspiration.</em></h2><p>{mood.description}</p></figcaption></figure>
}
// Public campaign URLs only; never put storage credentials in VITE variables.
function CloudCampaignMedia({kind,children,priority=false}){
 const image=kind==="hero"?import.meta.env.VITE_HERO_IMAGE_URL:import.meta.env.VITE_HERITAGE_IMAGE_URL;
 const video=kind==="hero"?import.meta.env.VITE_HERO_VIDEO_URL:import.meta.env.VITE_HERITAGE_VIDEO_URL;
 const [imageFailed,setImageFailed]=useState(false),[videoFailed,setVideoFailed]=useState(false);
 const safe=value=>{try{return new URL(value).protocol==="https:"?value:""}catch{return ""}};
 const poster=safe(image),clip=safe(video);
 return <div className="sv-cloud-campaign">{clip&&!videoFailed?<video controls playsInline preload="none" poster={poster||(kind==="hero"?"/products/SV-006.webp":undefined)} aria-label={kind==="hero"?"Fragrance campaign film":"Fragrance heritage film"} onError={()=>setVideoFailed(true)}><source src={clip}/></video>:poster&&!imageFailed?<img src={poster} alt={kind==="hero"?"Illustrative luxury fragrance campaign":"Illustrative fragrance heritage scene"} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"low"} decoding="async" onError={()=>setImageFailed(true)}/>:children}</div>;
}
function ProductPlaceholder(){
 return <article className="detail-layout sv-detail-loading sv-premium-product" role="status" aria-label="Loading product"><div className="sv-photos" aria-hidden="true"><div className="sv-zoom sv-loading-block"/><div className="sv-loading-caption"/></div><div className="modal-info"><h1 className="sv-loading-heading">Loading product…</h1><div className="sv-loading-block sv-loading-line"/><div className="sv-loading-block sv-loading-line"/><div className="sv-loading-block sv-loading-controls"/></div></article>;
}
const EnquiryForm=React.lazy(()=>import("./EnquiryForm.jsx"));
// Only idempotent, public startup reads can be replayed during a cold start.
async function readStorefront(path,early){
 for(let attempt=0;attempt<3;attempt++){
  let data;
  try{
   data=attempt===0&&early?await early:await fetch(path,{
    cache:"no-store",priority:path==="/api/storefront-config"?"low":"auto",signal:AbortSignal.timeout?.(attempt===2?15000:attempt===1?30000:45000)
   }).then(r=>r.ok?r.json():{httpError:r.status});
  }catch(error){
   if(error.name==="SyntaxError")throw error;
  }
  if(data&&!data.httpError)return data;
  if(data?.httpError&&![408,502,503,504].includes(data.httpError))break;
  if(attempt<2)await new Promise(resolve=>setTimeout(resolve,800*(attempt+1)));
 }
 throw new Error("Store temporarily unavailable");
}
let catalogueInFlight=null;
function requestCatalogue(){
 if(catalogueInFlight)return catalogueInFlight;
 const early=window.svInitialCatalogue;
 delete window.svInitialCatalogue;
 catalogueInFlight=readStorefront("/api/products",early).finally(()=>{catalogueInFlight=null});
 return catalogueInFlight;
}
function ProductDeliveryCheck({subtotal}){
 const request=useRef(0), checkedPin=useRef(/^[1-9][0-9]{5}$/.test(getPin())?getPin():null),activeCheck=useRef(null);
 const [pin,setPin]=useState(getPin),[result,setResult]=useState(null),[pending,setPending]=useState(false);
 useEffect(()=>{
  setPending(false);
  setResult(null);
  if(checkedPin.current===pin&&subtotal>0)check();
  return ()=>{request.current++;activeCheck.current?.abort()};
 },[subtotal,pin]);
 async function check(e){
  e?.preventDefault();
  if(!/^[1-9][0-9]{5}$/.test(pin)){setResult({error:"Enter a valid six-digit PIN code"});return}
  checkedPin.current=pin;
  activeCheck.current?.abort();
  const controller=new AbortController();
  activeCheck.current=controller;
  const timeout=setTimeout(()=>controller.abort(),12000);
  const id=++request.current;setPending(true);setResult(null);
  try{
   const response=await fetch("/api/shipping/check?pincode="+encodeURIComponent(pin)+"&subtotal="+encodeURIComponent(subtotal.toFixed(2)),{cache:"no-store",signal:controller.signal});
   const data=await response.json();
   if(!response.ok||typeof data?.available!=="boolean"||(data.available&&(!Number.isFinite(data.shipping)||data.shipping<0)))throw Error();
   if(id===request.current)setResult(data);
  }catch(e){if(id===request.current)setResult({error:"Delivery check failed. Please try again."})}
  finally{clearTimeout(timeout);if(id===request.current)setPending(false)}
 }
 return <form className="sv-product-delivery" onSubmit={check}><label htmlFor="sv-product-delivery-pin">Check delivery to your PIN code</label><div><input id="sv-product-delivery-pin" aria-describedby={result?"product-pin-result":undefined} inputMode="numeric" pattern="[1-9][0-9]{5}" autoComplete="postal-code" value={pin} placeholder="6-digit PIN" onChange={e=>{const next=e.target.value.replace(/[^0-9]/g,"").slice(0,6);
 if(next===pin)return;
 checkedPin.current=null;
 keepPin(/^[1-9][0-9]{5}$/.test(next)?next:"");
 setPin(next);setResult(null)}}/><button type="submit" className="outline" disabled={pending||pin.length!==6||pin.startsWith("0")}>{pending?"Checking…":result?.error?"Retry":"Check"}</button></div>{pin.startsWith("0")&&<p role="status">Enter six digits starting with 1–9.</p>}{result&&<p id="product-pin-result" role="status" className={result.available?"sv-delivery-success":"sv-delivery-unavailable"}>{result.error||(!result.available?(result.reason||"Delivery is not available for this PIN code."):"COD available for "+pin+". "+[result.city,result.state].filter(Boolean).join(", ")+(result.city||result.state?". ":"")+(result.shipping===0?"No shipping charge.":"Shipping: "+currency(result.shipping)+".") )} {deliveryTiming(result)}
 {!result.available&&!result.error&&<><strong className="sv-pin-warning">Choose another PIN for cash on delivery.</strong><a href="#contact">Ask about delivery</a></>} {result.available&&result.freeShippingRemaining>0&&<>Add {currency(result.freeShippingRemaining)} more for free delivery.</>} {result.available&&!estimate(result)&&<a href="#contact">Ask about delivery timing</a>}</p>}</form>
}
function ShareProduct({code}){
 const [message,setMessage]=useState("");
 const url=location.origin+productPath(code);
 async function copy(){
  try{await navigator.clipboard.writeText(url);setMessage("Link copied")}
  catch{document.getElementById("sv-product-share-url").select();setMessage("Link selected. Copy it to share.")}
 }
 return <div className="sv-product-share"><label htmlFor="sv-product-share-url">Share this product</label><input id="sv-product-share-url" readOnly value={url} onFocus={e=>e.target.select()}/><button type="button" className="outline" onClick={copy}>Copy link</button><div className="sv-share-actions">
  <a href={"https://wa.me/?text="+encodeURIComponent(url)} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
  {typeof navigator.share==="function"&&<button type="button" onClick={async()=>{
   try{await navigator.share({url})}
   catch(error){if(error.name!=="AbortError")setMessage("Sharing unavailable. Try Copy link.")}
  }}>More sharing options</button>}
 </div><span role="status">{message}</span></div>
}
function App(){
const [route,setRoute]=useState(()=>readRoute(location));
const page=route.page;
const measured=useRef(false);
useEffect(()=>{
 if(measured.current)return;
 measured.current=true;
 return observeVisit(page);
},[page,route.code]);
const [productQty,setProductQty]=useState(1);
const customerMenuRef=useRef(null);
const checkoutSignIn=useRef(0);
function checkoutPending(){
 if(location.hash!=="#account")return false;
 let until=checkoutSignIn.current;
 try{until=until||Number(sessionStorage.getItem("sv_checkout_return"))}catch{}
 return until>Date.now();
}
function rememberCheckout(pending){
 checkoutSignIn.current=pending?Date.now()+1800000:0;
 try{
  if(pending)sessionStorage.setItem("sv_checkout_return",String(checkoutSignIn.current));
  else sessionStorage.removeItem("sv_checkout_return");
 }catch{}
}
useEffect(()=>{if(page!=="account")rememberCheckout(false)},[page]);
const [photoCodes]=useState(()=>photoManifest.codes.filter(code=>/^SV-(?:00[1-9]|01[0-9]|020)$/.test(code)));
const [wishlist,setWishlist]=useState(()=>{try{return sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]"))}catch{return []}});
const [recent,setRecent]=useState(()=>{try{return sanitizeCodes(JSON.parse(localStorage.getItem("sv_recent")||"[]"),RECENT_LIMIT)}catch{return []}});
React.useLayoutEffect(()=>{try{localStorage.setItem("sv_wishlist",JSON.stringify(wishlist))}catch{}},[wishlist]);
useEffect(()=>{try{localStorage.setItem("sv_recent",JSON.stringify(recent))}catch{}},[recent]);
useEffect(()=>{const sync=()=>{try{setWishlist(sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]")))}catch{}};window.addEventListener("sv-wishlist-sync",sync);return()=>window.removeEventListener("sv-wishlist-sync",sync)},[]);
const [packFilter,setPackFilter]=useState("");
const [sort,setSort]=useState("default"),[codOnly,setCodOnly]=useState(false),[minPrice,setMinPrice]=useState(""),[maxPrice,setMaxPrice]=useState("");
const [bestSellerCodes,setBestSellerCodes]=useState([]);
const [businessInfo,setBusinessInfo]=useState(null);
const [homeContent,setHomeContent]=useState({announcement:{enabled:false,text:""},banners:[]});
const [enquirySent,setEnquirySent]=useState(false);
useEffect(()=>{let live=true;fetch("/api/storefront/business",{cache:"default",credentials:"omit",priority:"low"}).then(r=>r.ok?r.json():null).then(d=>{if(live&&d?.categories)setBusinessInfo(d)}).catch(()=>{});return()=>{live=false}},[]);

const [storeConfig,setStoreConfig]=useState(null),[storeConfigState,setStoreConfigState]=useState("loading"),[catalogueAttempt,setCatalogueAttempt]=useState(0);
const [products,setProducts]=useState([]),[catalogueState,setCatalogueState]=useState("loading"),[category,setCategory]=useState("All"),[search,setSearch]=useState(""),[packChoice,setPackChoice]=useState(null),[bag,setBag]=useState([]),[cart,setCart]=useState(()=>{try{return validateCart(JSON.parse(sessionStorage.getItem("sv_cart")||"[]"))}catch{return []}}),[menu,setMenu]=useState(false);

const packOptions=useMemo(()=>[...new Set(products.flatMap(sellableSizes))].sort((a,b)=>a.localeCompare(b,"en",{numeric:true})),[products]);
const activePack=packOptions.includes(packFilter)?packFilter:"";
useEffect(()=>{
 if(page==="admin")return;
 const controller=new AbortController();
 let pending=false;
 async function refresh(){
  if(pending||document.hidden)return;
  pending=true;
  try{
   const response=await fetch("/api/storefront/content",{cache:"default",credentials:"omit",signal:controller.signal});
   if(response.ok){
    const data=await response.json();
    if(data?.announcement&&Array.isArray(data.banners))setHomeContent(data);
   }
  }catch{/* Keep the last successful response during transient failures. */}
  finally{pending=false}
 }
 refresh();
 const timer=page==="home"?setInterval(refresh,60000):null;
 document.addEventListener("visibilitychange",refresh);
 return()=>{controller.abort();clearInterval(timer);document.removeEventListener("visibilitychange",refresh)};
},[page==="home",page==="admin"]);
const filtersActive=category!=="All"||search.trim()!==""||sort!=="default"||!!activePack||codOnly||minPrice!==""||maxPrice!=="";
function resetCatalogueFilters(){setPackFilter("");setCategory("All");setSearch("");setSort("default");setCodOnly(false);setMinPrice("");setMaxPrice("")}
useEffect(()=>{try{sessionStorage.setItem("sv_cart",JSON.stringify(validateCart(cart)))}catch{}},[cart]);

const selected=page==="product"?products.find(p=>p.code===route.code):null;
const size=selected?(packChoice?.code===selected.code&&selected.sizes?.includes(packChoice.size)?packChoice.size:sellableSizes(selected)[0]||selected.sizes?.[0]||""):"";
const setSize=value=>setPackChoice({code:selected?.code,size:value});
useEffect(()=>{
 let last="";
 function navigate(){
  if(last===location.href)return;
  const next=readRoute(location);
  const pendingStyles=window.svRouteStyles?.ensure(next.page);
  if(pendingStyles){const intended=location.href;pendingStyles.then(()=>{if(location.href===intended)navigate()},()=>{if(location.href===intended)location.reload()});return;}
  if(next.page==="product"&&next.code&&location.hash)history.replaceState(history.state,"",productPath(next.code));
  else if(next.page!=="product"&&location.pathname.startsWith("/product/"))history.replaceState(history.state,"","/#"+next.page);
  const lastNavigation=last;last=location.href;
  setMenu(false);
  document.querySelectorAll("#public-nav details[open]").forEach(d=>d.open=false);
  setRoute(next);
  if(["shop","cart"].includes(next.page)&&lastNavigation)setCatalogueAttempt(v=>v+1);
  window.scrollTo({top:0,behavior:"instant"});
 }
 navigate();
 window.addEventListener("popstate",navigate);
 window.addEventListener("hashchange",navigate);
 return()=>{window.removeEventListener("popstate",navigate);window.removeEventListener("hashchange",navigate)};
},[]);
useEffect(()=>{
 if(!selected)return;
 setRecent(current=>recordView(current,selected.code));
 setPackChoice(null);
 setProductQty(1);
 document.getElementById("product-title")?.focus({preventScroll:true});
},[selected?.code]);
useEffect(()=>{updateHead(pageMeta(page,selected,catalogueState))},[page,selected,catalogueState]);
useEffect(()=>{
 function close(e){
  if(e.key==="Escape"){
   const dropdown=e.target.closest?.("#public-nav details[open]");
   if(dropdown){dropdown.open=false;dropdown.querySelector("summary")?.focus();return}
  }
  if(e.key==="Escape"&&e.target.closest?.("#public-nav")&&document.querySelector(".menu-trigger[aria-expanded=true]"))document.querySelector(".menu-trigger").focus({preventScroll:true});
  if(e.key==="Escape"||e.type==="pointerdown"&&!e.target.closest(".site-header")){
   setMenu(false);
   document.querySelectorAll("#public-nav details[open]").forEach(d=>d.open=false);
  }
 }
 document.addEventListener("keydown",close);
 document.addEventListener("pointerdown",close);
 return()=>{document.removeEventListener("keydown",close);document.removeEventListener("pointerdown",close)};
},[]);
useEffect(()=>{let active=true;setCatalogueState(previous=>previous==="ready"?"ready":"loading");requestCatalogue().then(json=>{if(active&&Array.isArray(json?.items)){setProducts(json.items.map((p,i)=>({...p,...storefrontMedia(p),notes:productNotes(p),i})));setCatalogueState("ready")}else if(active){setCatalogueState(previous=>previous==="ready"?"ready":"offline")}}).catch(()=>{if(active)setCatalogueState(previous=>previous==="ready"?"ready":"offline")});return()=>{active=false}},[catalogueAttempt]);
useEffect(()=>{let alive=true;readStorefront("/api/storefront-config").then(data=>{if(alive){setStoreConfig(data);setStoreConfigState("ready")}}).catch(()=>{if(alive)setStoreConfigState("offline")});return()=>{alive=false}},[]);
useEffect(()=>{let active=true;fetch("/api/storefront/bestsellers",{cache:"default",credentials:"omit",priority:"low"}).then(r=>r.ok?r.json():{codes:[]}).then(data=>{if(active)setBestSellerCodes(Array.isArray(data.codes)?data.codes:[])}).catch(()=>{});return()=>{active=false}},[]);
const invalidRange=[minPrice,maxPrice].some(v=>v!==""&&(Number(v)<0||Number(v)>10000000))||(minPrice!==""&&maxPrice!==""&&Number(maxPrice)<Number(minPrice));
const filtered=useMemo(()=>discoverProducts(products,{pack:activePack,category,search,sort,codOnly,minPrice,maxPrice}),[products,activePack,category,search,sort,codOnly,minPrice,maxPrice]);
const activeBanners=(homeContent.banners||[]).filter(b=>b.enabled&&b.title);
const [compact,setCompact]=useState(false);
useEffect(()=>{
 function scroll(){setCompact(prev=>window.scrollY>90||prev&&window.scrollY>35)}
 scroll();
 window.addEventListener("scroll",scroll,{passive:true});
 return()=>window.removeEventListener("scroll",scroll);
},[]);
const orderableProducts=products.filter(availableForCOD);
const actualBestSellers=bestSellerCodes.map(code=>products.find(p=>p.code===code)).filter(Boolean).slice(0,4);
const ranked=new Set(actualBestSellers.map(p=>p.code));
const newArrivals=orderableProducts.filter(p=>!ranked.has(p.code)&&p.createdAt&&!Number.isNaN(Date.parse(p.createdAt))).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4);
const inArrivals=new Set(newArrivals.map(p=>p.code));
const orderableFeatured=[...orderableProducts.filter(p=>p.featured),...orderableProducts.filter(p=>!p.featured)].filter(p=>!ranked.has(p.code)&&!inArrivals.has(p.code)).slice(0,4);
const categoriesWithProducts=familyDetails.map(([name,sub,symbol])=>({name,sub,symbol,count:products.filter(p=>matchesCategory(p,name)).length,display:businessInfo?.categories?.find(cat=>cat.name===name)}));
const visibleHomeCollections=homeCollections.map(collection=>({...collection,display:businessInfo?.categories?.find(cat=>cat.name===collection.name),count:products.filter(p=>matchesCategory(p,collection.name)&&businessInfo?.categories?.find(cat=>cat.name===p.category)?.enabled!==false).length})).filter(c=>c.count>0&&c.display?.enabled!==false);
// Prioritize the existing signature SKUs, then fill the four-card row from the live catalogue.
// Keep live catalog names, actual prices, and admin-selected photography authoritative.
const signaturePicks=[...new Map([...["SV-006","SV-001","SV-005"].map(code=>products.find(p=>p.code===code)),...orderableFeatured,...products].filter(p=>p&&!ranked.has(p.code)&&!inArrivals.has(p.code)).map(p=>[p.code,p])).values()].slice(0,4);
const savedProducts=useMemo(()=>resolveCodes(wishlist,products),[wishlist,products]);
const recentlyViewed=useMemo(()=>resolveCodes(recent,products).slice(0,6),[recent,products]);
function toggleSaved(e,code){e.stopPropagation();setWishlist(current=>toggleWishlist(current,code))}
function clearRecent(){setRecent([])}
const loadingCatalogue=catalogueState==="loading";
const [slowStart,setSlowStart]=useState(false);
useEffect(()=>{
 if(!loadingCatalogue){setSlowStart(false);return}
 const timer=setTimeout(()=>setSlowStart(true),6000);
 return ()=>clearTimeout(timer);
},[loadingCatalogue]);
const offlineCatalogue=catalogueState==="offline";
const waitingForProducts=(loadingCatalogue||offlineCatalogue)&&!products.length;
const catalogueNotice=loadingCatalogue?<p role="status" className="section-block">Checking latest prices and stock…</p>:
 <div className="empty-feature" role="alert"><h2>Could not load products</h2><p>Your saved items are still here.</p>
 <button type="button" className="btn" onClick={()=>setCatalogueAttempt(v=>v+1)}>Retry loading products</button></div>;
function choose(p){
 setMenu(false);
 if(selected?.code===p.code){window.scrollTo(0,0);return}
 location.hash="product/"+encodeURIComponent(p.code);
}
const rate=unitPrice(size,publicPrice(selected,size));
const best=selected?bestPack(selected,sellableSizes(selected)):null;
const existingModalLine=selected?cart.find(line=>line.code===selected.code&&line.size===size):null;
const modalRemaining=selected?Math.max(0,Math.min(10-(existingModalLine?.quantity||0),MAX_CART_UNITS-cartUnits(cart),(selected.maxOrderQuantity?.[size]??10)-(existingModalLine?.quantity||0),existingModalLine||cart.length<MAX_CART_LINES?10:0)):0;
function addToCart(goToCheckout=false){
 if(!selected||publicPrice(selected,size)===null||selected.trackInventory!==true||selected.availability?.[size]!==true||productQty<1||productQty>modalRemaining)return;
 setCart(items=>addCartQuantity(items,selected.code,size,productQty));
 setProductQty(1);
 if(goToCheckout)location.hash="cart"
}
const {phone,email,tel,wa}=supportContacts(businessInfo?.profile);
const policy=storeConfig?.policies?.[page==="shipping-policy"?"shipping":page==="return-policy"?"returns":"privacy"];
function shopFamily(family){resetCatalogueFilters();setCategory(family);location.hash="shop";window.scrollTo(0,0)}
function quickAdd(p,variant){
 const available=quickAddRemaining(p,variant,cart,{maxUnits:MAX_CART_UNITS,maxLines:MAX_CART_LINES});
 if(available<1)return;
 setCart(current=>quickAddRemaining(p,variant,current,{maxUnits:MAX_CART_UNITS,maxLines:MAX_CART_LINES})
  ?addCartQuantity(current,p.code,variant,1):current);
}
function homeCard(p){
 const packs=sellableSizes(p);
 const saved=wishlist.includes(p.code);
 const price=packs.length?Math.min(...packs.map(size=>p.prices[size])):null;
 return <article className="sv-signature-card" key={p.code}>
  <a href={productPath(p.code)} aria-label={"View "+p.name} onClick={e=>{if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();choose(p)}}}>
   <div className="sv-signature-photo"><ProductVisual product={p} photoCodes={photoCodes} background imageSizes="(max-width: 700px) 46vw, (max-width: 1023px) 31vw, 24vw"/></div>
   <div className="sv-signature-copy">
    <span className="sv-family-label">{p.category}</span>
    <h3>{p.name}</h3>
    {packs.length>0&&<span className="sv-signature-packs">{packs.join(" · ")}</span>}
    <div className="sv-signature-meta"><span>{price===null?(p.showPrice?"Sold out":"Price on request"):<>{packs.length>1&&<small>From </small>}{currency(price)}</>}</span></div>
    <span className="sv-signature-cta">View product <span aria-hidden="true">→</span></span>
   </div>
  </a>
  <button className="sv-signature-save" type="button" aria-pressed={saved} aria-label={saved?"Remove "+p.name+" from wishlist":"Save "+p.name+" to wishlist"} onClick={e=>toggleSaved(e,p.code)}><Icon name="heart"/></button>
 </article>
}
function homeShelf(title,list){
 if(!list.length)return null;
 return <section className="section-block sv-signature-section sv-home-shelf">
  <div className="section-intro"><h2>{title}</h2></div>
  <div className="sv-signature-grid">{list.map(homeCard)}</div>
 </section>;
}
function card(p){
 const preferredPack=page==="shop"?activePack:"";
 return <ShopCard key={(p.id||p.code)+"|"+preferredPack} preferredPack={preferredPack} product={p} cart={cart} saved={wishlist.includes(p.code)} toggle={toggleSaved} choose={choose} add={quickAdd} currency={currency} startingPrice={startingPrice}>
  <ProductVisual product={p} photoCodes={photoCodes} imageSizes="(max-width: 700px) 45vw, (max-width: 1023px) 30vw, min(23vw, 340px)"/>
 </ShopCard>
}
return <div className={"site"+(page==="admin"?" sv-admin-site":"")}>{page!=="admin"&&<><button type="button" className="sv-skip" onClick={()=>{
 setMenu(false);
 const main=document.getElementById("sv-main");
 main.focus({preventScroll:true});
 main.scrollIntoView({block:"start"});
}}>Skip to main content</button>{storeConfig?.orderMode==="testing"?<div className="top" role="status">Testing only · Orders will not be shipped</div>:homeContent.announcement.enabled&&homeContent.announcement.text&&<div className="top" role="status">{homeContent.announcement.text}</div>}<header className={"site-header"+(compact?" scrolled":"")}><a className="brand" href="#home"><img className="brand-icon" src="/favicon.svg?v=sv1" alt="" width="30" height="40" style={{width:"0.81em",height:"1.08em",flexShrink:0}}/><span>SUGANDH VIRASAT<small>HERITAGE FRAGRANCES</small></span></a><button className="mobile menu-trigger" type="button" aria-expanded={menu} aria-controls="public-nav" onClick={()=>setMenu(!menu)}><Icon name={menu?"close":"menu"}/>{menu?"Close":"Menu"}</button><Search products={products} query={search} setQuery={setSearch} choose={p=>{setMenu(false);choose(p)}} submit={()=>{resetCatalogueFilters();setSearch(search.trim());setMenu(false);location.hash="shop";window.scrollTo(0,0)}}/><div className="sv-header-shortcuts"><a href="#wishlist" aria-label={"Wishlist, "+wishlist.length+(wishlist.length===1?" saved product":" saved products")} title="Wishlist"><Icon name="heart"/> <span className="sv-header-label">Wishlist</span><span className="sv-header-count">{wishlist.length}</span></a><a href="#cart" aria-label={"Shopping bag, "+cartUnits(cart)+(cartUnits(cart)===1?" unit":" units")} title="Shopping bag"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span className="sv-header-label">Bag</span><span className="sv-header-count">{cartUnits(cart)}</span></a></div><nav id="public-nav" className={menu?"open":""} aria-label="Main navigation" onClick={e=>{
 const details=e.target.closest("details");
 e.currentTarget.querySelectorAll("details[open]").forEach(d=>{if(d!==details||e.target.closest("a"))d.open=false});
 if(e.target.closest("a"))setMenu(false);
}}>{[["home","Home"],["shop","Shop"],["categories","Categories"],["gallery","Packaging"],["about","Our Story"]].map(([key,label])=>key==="categories"?<Categories key={key} open={shopFamily} categories={categoriesWithProducts.filter(c=>c.count>0&&c.display?.enabled!==false).map(c=>c.name)}/>:<a key={key} onClick={key==="shop"?resetCatalogueFilters:undefined} href={"#"+key} aria-current={page===key&&(key!=="shop"||category==="All")?"page":undefined} className={page===key&&(key!=="shop"||category==="All")?"active":""}>{label}</a>)}<Support/><details ref={customerMenuRef} className={"sv-customer-nav "+(["account","my-orders","wishlist","track-order"].includes(page)?"sv-customer-nav-current":"")}><summary aria-label="Customer menu"><Icon name="user"/>My Account<Icon name="down"/></summary><div className="sv-customer-menu" aria-label="Customer pages"><a href="#account" className={page==="account"?"active":""}>Account dashboard</a><a href="#my-orders" className={page==="my-orders"?"active":""}>Saved order references</a></div></details></nav></header></>}
<main id="sv-main" tabIndex={-1} style={page==="product"?{minHeight:"100vh"}:undefined}>
{loadingCatalogue&&slowStart&&["shop","product","home","wishlist","cart","gallery"].includes(page)&&<p role="status" style={{textAlign:"center",padding:"12px 16px",background:"#faf5e9",color:"#204537"}}>Still loading the collection. This can take a minute. You can stay on this page.</p>}
<RouteBoundary key={page}><React.Suspense fallback={<p role="status" className="section-block">Loading page…</p>}>
{["shipping-policy","return-policy","privacy-policy"].includes(page)&&<section className="section-block sv-public-policy"><div className="page-heading"><h1>{page==="shipping-policy"?"Shipping & Delivery":page==="return-policy"?"Returns & Cancellations":"Privacy"} <em>Policy</em></h1></div><article>{policy&&!isPlaceholder(policy)?<p>{policy}</p>:<p>{storeConfigState==="loading"?"Loading policy details…":storeConfigState==="offline"?"Policy details are temporarily unavailable. Please contact us for current terms.":"This policy has not yet been published."}</p>}{(!policy||isPlaceholder(policy))&&storeConfigState!=="loading"&&<p>{page==="shipping-policy"?"Check your PIN on the product page for delivery coverage and charges. Contact us for dispatch timing.":page==="return-policy"?"Before ordering, ask us about cancellation deadlines, return eligibility and refunds.":"Contact us about how your information is used before sharing personal details."}</p>}</article>{page==="privacy-policy"&&<MeasurementChoice/>}<a className="outline" href="#contact">Contact us ↗</a></section>}
{page==="admin"&&<Admin testing={storeConfig?.orderMode==="testing"}/>}
{page==="track-order"&&<OrderTracking/>}
{page==="my-orders"&&<MyOrders/>}
{page==="account"&&<CustomerAccount checkout={Boolean(cart.length&&checkoutPending())} onSignedIn={()=>{
 if(checkoutPending()&&cart.length){
  rememberCheckout(false);
  location.replace("#cart");
 }
}}/>}
{page==="wishlist"&&<section className="section-block collection-page"><div className="page-heading"><h1>Your <em>wishlist.</em></h1><p>Your favourites, saved on this device. Use My Account to save or load your wishlist across devices.</p></div>{wishlist.length>0&&waitingForProducts?catalogueNotice:savedProducts.length?<div className="sv-tile-grid">{savedProducts.map(card)}</div>:<div className="empty-feature"><h2>No saved products yet</h2><p>Save favourites while exploring our collection. Unavailable or removed fragrances are automatically omitted.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>}</section>}
{page==="cart"&&(cart.length>0&&waitingForProducts?catalogueNotice:<CartCheckout testingStore={storeConfig?.orderMode==="testing"} wishlist={wishlist} toggleSaved={toggleSaved} onCheckoutSignIn={event=>{
 if(!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)rememberCheckout(true);
}} cart={cart} products={products} onChange={setCart} onCompleted={()=>setCart([])}/>)}
{page==="home"&&<>
{activeBanners.length?<Campaign items={activeBanners} resetShop={resetCatalogueFilters}/>:
<section className="hero sv-retail-hero sv-home-campaign"><div className="hero-visual"><CloudCampaignMedia kind="hero" priority><picture>{import.meta.env.PROD&&<source type="image/avif" srcSet="/campaign/palace-hero-mobile-480.avif 480w, /campaign/palace-hero-mobile-640.avif 640w, /campaign/palace-hero-mobile.avif 768w, /campaign/palace-hero-1024.avif 1024w, /campaign/palace-hero.avif 1439w" sizes="(max-width: 800px) 100vw, (max-width: 1600px) 58vw, 928px"/>}<img className="sv-reference-hero-photo" src="/campaign/palace-hero.webp" srcSet="/campaign/palace-hero-mobile.webp 768w, /campaign/palace-hero.webp 1439w" sizes="(max-width: 800px) 100vw, (max-width: 1600px) 58vw, 928px" width="1439" height="810" alt="Illustrative Indian palace garden with attar bottles, copper vessels and rose petals" fetchPriority="high" loading="eager" decoding="async"/></picture></CloudCampaignMedia></div><div className="hero-copy"><h1>Fragrance rooted <em>in heritage.</em></h1><p className="hero-lead">Explore Indian attars, rose water and incense.</p><div className="hero-actions"><a className="btn" href="#shop" onClick={resetCatalogueFilters}>Explore collection <span aria-hidden="true">→</span></a></div></div></section>}

<section className="section-block sv-retail-categories"><div className="section-intro"><h2>Shop by <em>Category</em></h2><a className="sv-view-catalogue" href="#shop" onClick={resetCatalogueFilters}>View all <span aria-hidden="true">→</span></a></div>
{loadingCatalogue?<p className="sv-load-note" role="status">Loading collections…</p>:offlineCatalogue?<p role="alert">Collections are unavailable. <button className="outline" onClick={()=>setCatalogueAttempt(v=>v+1)}>Retry</button></p>:null}
<div className="sv-retail-category-grid" aria-busy={loadingCatalogue}>{loadingCatalogue?Array.from({length:4},(_,i)=><div className="sv-category-skeleton" key={i} aria-hidden="true"><span/><span/></div>):visibleHomeCollections.map(item=>{
const merchantPhoto=!searchThumbnail(item.display?.imageUrl)&&item.display?.imageUrl;
return <button type="button" className="sv-retail-category" key={item.name} onClick={()=>shopFamily(item.name)}><img className="sv-retail-category-photo" src={merchantPhoto||item.photo} {...(!merchantPhoto&&import.meta.env.PROD?{srcSet:item.photo.replace(".webp","-200.webp")+" 200w, "+item.photo.replace(".webp","-360.webp")+" 360w, "+item.photo+" 600w",sizes:"(max-width: 700px) 46vw, (max-width: 1400px) 24vw, 320px"}:{})} width="600" height="750" alt="" loading="lazy" fetchPriority="low" decoding="async" referrerPolicy="no-referrer" onError={e=>{if(e.currentTarget.getAttribute("src")!==item.photo||e.currentTarget.hasAttribute("srcset")){e.currentTarget.removeAttribute("srcset");e.currentTarget.src=item.photo}else e.currentTarget.style.visibility="hidden"}}/><strong>{item.label}</strong></button>;
})}</div></section>
{(loadingCatalogue||offlineCatalogue||signaturePicks.length>0||!products.length)&&<section className="section-block sv-signature-section"><div className="section-intro"><h2>Signature <em>Fragrances</em></h2></div>
{loadingCatalogue?<div className="sv-signature-grid" role="status" aria-label="Loading fragrances">{Array.from({length:4},(_,i)=><div className="sv-product-skeleton" key={i}><div/><span/><span/></div>)}</div>:offlineCatalogue?<div className="sv-retail-stock-empty" role="status"><h3>Products are temporarily unavailable</h3><button className="outline" type="button" onClick={()=>setCatalogueAttempt(n=>n+1)}>Retry loading products ↻</button></div>:signaturePicks.length?<div className="sv-signature-grid">{signaturePicks.map(homeCard)}
<a className="sv-browse-all" href="#shop" onClick={resetCatalogueFilters}>Shop all fragrances <span aria-hidden="true">→</span></a></div>:<div className="sv-retail-stock-empty"><p>Explore the fragrances when the catalogue is available.</p><a className="outline" href="#shop">Browse catalogue</a></div>}
</section>}
{homeShelf(<>Bestselling <em>products</em></>,actualBestSellers)}
{homeShelf(<>New <em>arrivals</em></>,newArrivals)}
{products.length>0&&<DeferredReviews><ReviewHighlights products={products}/></DeferredReviews>}
<section className="sv-retail-editorial"><div className="sv-retail-editorial-art sv-editorial-collection"><CloudCampaignMedia kind="heritage"><img src="/campaign/atelier-heritage.webp" {...(import.meta.env.PROD?{srcSet:"/campaign/atelier-heritage-480.webp 480w, /campaign/atelier-heritage-768.webp 768w, /campaign/atelier-heritage.webp 1120w",sizes:"(max-width:800px) 92vw, 48vw"}:{})} fetchPriority="low" width="1120" height="747" alt="Illustrative Indian fragrance workshop with copper distillation vessels and fresh roses" loading="lazy" decoding="async"/></CloudCampaignMedia></div><div className="sv-palace-story-copy"><h2>Our Kannauj heritage</h2><p>From rose petals to the scent of rain on earth, discover how Kannauj’s attar tradition inspires our fragrances.</p><a href="#about" className="text-link">Our story →</a></div></section>
</>}
{page==="shop"&&<section className="section-block collection-page sv-luxury-shop"><div className={"page-heading"+(editorialScent[category]?" sv-collection-heading":"")}><div><h1>{category==="All"?<>Discover your <em>signature.</em></>:<>{category==="Rose Water"?"Gulab Jal":category} <em>collection.</em></>}</h1><p>{category==="All"?"Attars, rose water and incense.":familyDetails.find(f=>f[0]===category)?.[1]}</p></div>{editorialScent[category]&&<figure><img src={editorialPath(editorialScent[category].image)} {...editorialImageProps(editorialScent[category].image,"(max-width:700px) 90vw, 35vw")} alt={category+" — illustrative collection imagery"} loading="lazy" decoding="async"/></figure>}</div><div className="collection-tools"><CategoryRail category={category} setCategory={setCategory}/><label className="catalogue-sort">Sort by <select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="default">Catalogue order</option><option value="featured">Featured first</option><option value="name">Name A–Z</option><option value="price-asc">Price: Low to high</option><option value="price-desc">Price: High to low</option></select></label><details className="sv-refine-filters"><summary>Refine results{(activePack||codOnly||minPrice!==""||maxPrice!=="")&&<span className="sv-refine-active">Active · {Number(!!activePack)+Number(codOnly)+Number(minPrice!=="")+Number(maxPrice!=="")}</span>}</summary><div className="sv-refine-fields">
 {packOptions.length>0&&<label className="catalogue-sort">Available pack <select aria-label="Available pack" value={activePack} onChange={e=>setPackFilter(e.target.value)}><option value="">All sizes</option>{packOptions.map(size=><option key={size}>{size}</option>)}</select></label>}
 <label className="catalogue-cod-filter"><input type="checkbox" checked={codOnly} onChange={e=>setCodOnly(e.target.checked)}/> Available for COD</label><div className="sv-price-range" role="group" aria-label={activePack?activePack+" price range":"Starting price range"}><label>From ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} aria-describedby={invalidRange?"sv-price-error":undefined} placeholder="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/></label><label>To ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} aria-describedby={invalidRange?"sv-price-error":undefined} placeholder="Any" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label></div></div></details></div>
{filtersActive&&<div className="sv-applied" role="group" aria-label="Applied filters">
 {search.trim()&&<button type="button" onClick={()=>setSearch("")} aria-label="Remove search filter">Search “{search.trim()}” ×</button>}
 {category!=="All"&&<button type="button" onClick={()=>setCategory("All")} aria-label="Remove category filter">{category==="Rose Water"?"Gulab Jal":category} ×</button>}
 {sort!=="default"&&<button type="button" onClick={()=>setSort("default")} aria-label="Reset sort order">{{featured:"Featured first",name:"Name A–Z","price-asc":"Lowest price first","price-desc":"Highest price first"}[sort]} ×</button>}
 {activePack&&<button type="button" onClick={()=>setPackFilter("")} aria-label="Remove pack filter">{activePack} ×</button>}
 {codOnly&&<button type="button" onClick={()=>setCodOnly(false)} aria-label="Remove COD filter">COD available ×</button>}
 {minPrice!==""&&<button type="button" onClick={()=>setMinPrice("")} aria-label="Remove minimum price">From ₹{minPrice} ×</button>}
 {maxPrice!==""&&<button type="button" onClick={()=>setMaxPrice("")} aria-label="Remove maximum price">To ₹{maxPrice} ×</button>}
</div>}
{invalidRange&&<p id="sv-price-error" className="form-error" role="alert">Enter prices between ₹0 and ₹10,000,000 with the maximum at least as high as the minimum.</p>}<div className="sv-catalogue-results"><p className="result-count" aria-live="polite">{loadingCatalogue?"Loading products…":offlineCatalogue?"The product catalogue is temporarily unavailable. Please try again shortly.":invalidRange?"Correct the price range to view products.":`${filtered.length} ${filtered.length===1?"product":"products"} found`}</p>{filtersActive&&<button type="button" className="sv-reset-catalogue" onClick={resetCatalogueFilters} aria-label="Reset catalogue filters">Clear all filters ✕</button>}</div>{loadingCatalogue?<div className="grid sv-skeleton-grid" aria-label="Loading products" role="status">{Array.from({length:8},(_,i)=><div className="sv-product-skeleton" key={i}><div/><span/><span/><span/></div>)}</div>:invalidRange?null:filtered.length?<div className="sv-tile-grid">{filtered.map(card)}</div>:<div className="empty-feature"><h2>{loadingCatalogue?"Loading products":offlineCatalogue?"Unable to load the catalogue":"No matching products"}</h2><p>{loadingCatalogue?"The latest products will appear here.":offlineCatalogue?"The server may be starting after inactivity. Retry loading, or contact us on WhatsApp.":"Try another product name, category or price range, or clear your filters."}</p>{offlineCatalogue&&<button className="btn" type="button" onClick={()=>setCatalogueAttempt(v=>v+1)}>Retry loading products ↻</button>}{!loadingCatalogue&&!offlineCatalogue&&<button className="outline" onClick={resetCatalogueFilters}>Clear filters</button>}</div>}</section>}
{(page==="home"||page==="shop")&&recentlyViewed.length>0&&<section className="section-block sv-recent-section"><div className="section-intro"><div><h2>Recently <em>viewed.</em></h2></div><button type="button" className="outline" onClick={clearRecent}>Clear history</button></div><p className="sv-recent-note">Your browsing history is saved only in this browser.</p><div className="sv-recent-horizontal" aria-label="Recently viewed products">{recentlyViewed.map(p=><button className="sv-recent-mini" type="button" key={p.code} onClick={()=>choose(p)}><span className="sv-recent-mini-photo"><ProductVisual imageSizes="83px" product={p} photoCodes={photoCodes}/></span><span className="sv-recent-mini-info"><small>{p.category}</small><strong>{p.name}</strong><span>{startingPrice(p)!==null?currency(startingPrice(p)):"Explore details"}</span></span></button>)}</div></section>}
{page==="gallery"&&<section className="section-block"><div className="sv-atelier-collection-head"><div className="page-heading"><h1>Our <em>collections.</em></h1><p>Packaging concepts; actual packaging may differ.</p><a className="btn" href="#shop" onClick={resetCatalogueFilters}>Shop fragrances →</a></div><figure><img src="/campaign/atelier-collection.webp" width="1000" height="1000" alt="Illustrative fragrance collection with attar, rose water and incense" loading="eager" decoding="async"/></figure></div><div className="collection-gallery">{[["Classic Collection","Clear glass and gold botanical detailing","classic"],["Heritage Collection","Carved wooden presentation box concept","heritage"],["Royal Signature","Ornamental amber glass and gold cap concept","royal"],["Luxury Gift Collection","Decorative multi-bottle gift box concept","gift"]].map(([name,description,variant])=><article className="gallery-card collection-card" key={name}><div className="gallery-media"><CollectionVisual variant={variant} photoCodes={photoCodes}/></div><div><h2>{name}</h2><p>{description}</p><a href={wa("Hello, I would like to enquire about "+name)} target="_blank" rel="noopener noreferrer">Enquire about this collection ↗</a></div></article>)}</div></section>}
{page==="about"&&<><section className="about-hero sv-story-hero"><div><p className="eyebrow">THE STORY OF SUGANDH VIRASAT</p><h1>Rooted in tradition.<br/><em>Made to be remembered.</em></h1><p>“Sugandh” means fragrance, and “Virasat” means heritage. Together they express our inspiration: the enduring place of scent in Indian traditions.</p><a className="btn" href="#shop" onClick={resetCatalogueFilters}>Explore our fragrances</a></div><figure><img src={editorialPath("craft")} {...editorialImageProps("craft","(max-width:800px) 90vw, 48vw")} alt="Illustrative copper distillation vessels and rose petals" loading="eager" decoding="async"/><figcaption>Illustration, not our workshop.</figcaption></figure></section><section className="section-block two-column"><div><p className="eyebrow">OUR APPROACH</p><h2>Tradition meets <em>discovery.</em></h2></div><div><p>Our range is organised around fragrance personalities — the freshness of florals, grounding earth, comforting woods, delicate musks and expressive spices.</p><p>Browse our catalogue, explore different bottle sizes and reach out directly for personal, gifting or wholesale enquiries.</p><a className="btn" href="#shop">Discover fragrances ↗</a></div></section></>}
{page==="contact"&&<section className="section-block contact-page"><div className="contact-intro"><h1>How can we <em>help?</em></h1><p>Whether you're exploring a fragrance, planning a gift, or enquiring about wholesale quantities, tell us what you have in mind.</p><div className="contact-method"><span>WHATSAPP & PHONE</span><a href={tel}>{phone}</a></div><div className="contact-method"><span>EMAIL</span><a href={"mailto:"+email}>{email}</a></div><a className="outline" href={wa("Hello, I would like to enquire about Sugandh Virasat fragrances.")} target="_blank" rel="noopener noreferrer">Continue on WhatsApp ↗</a></div><div className="contact-card"><h2>Send an enquiry</h2><p>We’ll respond to your fragrance questions.</p><EnquiryForm/></div></section>}
{(page==="home"||page==="contact")&&<section className="section-block sv-retail-help"><div className="section-intro"><div><h2>Frequently asked <em>questions</em></h2></div></div><div className="sv-retail-faq"><details><summary>Do I need an account to shop?</summary><p>You can browse the catalogue and save a shopping bag without signing in. A verified customer account is required to place a Cash on Delivery order.</p></details><details><summary>How do I know whether delivery is available?</summary><p>Check your PIN on the product page or in your shopping bag before signing in. The store checks delivery coverage and shipping charges before allowing you to place the order.</p><a href="#shipping-policy">Read shipping information ↗</a></details><details><summary>Can I pay online?</summary><p>Currently orders are placed using Cash on Delivery only. We do not collect online payment at checkout.</p></details><details><summary>How do I find my order?</summary><p>Signed-in orders appear in My Account. You can also track an order using its reference and the phone number provided at checkout.</p><a href="#track-order">Track an order ↗</a></details></div></section>}
{page==="enquiry"&&<section className="section-block enquiry-page"><div className="page-heading"><h1>Product <em>enquiries.</em></h1><p>Contact us about products or wholesale enquiries. Shopping bag orders require verified sign-in.</p></div>{enquirySent?<div className="enquiry-confirmation" role="status"><span className="confirm-icon" aria-hidden="true">✓</span><h2>Thank you for your enquiry.</h2><p>We have received your selected fragrances and will get back to you. You can continue exploring the collection.</p><a className="btn" href="#shop" onClick={()=>setEnquirySent(false)}>Explore more fragrances ↗</a></div>:bag.length?<div className="enquiry-layout"><div className="enquiry-selections"><h2>Selected fragrances <span>({bag.length})</span></h2>{bag.length>=20&&<p role="status">Maximum 20 selections per enquiry. Remove an item to add another.</p>}{bag.map((item,i)=><div className="line" key={i}><div><strong>{item.name}</strong><small>{item.size}</small></div><button className="outline" type="button" onClick={()=>{setEnquirySent(false);setBag(old=>old.filter((_,n)=>n!==i))}}>Remove</button></div>)}<a className="outline" href="#shop">+ Browse more fragrances</a><a className="text-link" href={wa("Hello, I would like details for:\n"+bag.map(b=>b.name+" — "+b.size).join("\n"))} target="_blank" rel="noopener noreferrer">Send list on WhatsApp ↗</a></div><div className="contact-card"><h2>Submit your enquiry</h2><p>Your selected fragrances will be included automatically.</p><EnquiryForm items={bag} onSuccess={()=>{setBag([]);setEnquirySent(true)}}/></div></div>:<div className="empty-feature"><h2>Your list is empty</h2><p>Explore our fragrances and add the ones you'd like to ask about.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>}</section>}
{page==="product"&&<section className="sv-detail">
 <nav aria-label="Breadcrumb"><a href="#home">Home</a> / <a href="#shop">Shop</a>{selected&&<> / <span aria-current="page">{selected.name}</span></>}</nav>
 {selected?<React.Suspense fallback={<ProductPlaceholder/>}><ProductLayout><Photos concept={photoCodes.includes(selected.code)?"/products/"+selected.code+".webp":lifestyleConcept(selected)} key={selected.code} product={selected}><ProductVisual product={selected} photoCodes={photoCodes}/></Photos><div className="modal-info"><div className="sv-product-title-row"><div><small className="sv-product-category">{selected.category}</small><h1 tabIndex={-1} id="product-title">{selected.name}</h1></div><button className="sv-product-wishlist" type="button" aria-label={wishlist.includes(selected.code)?"Remove from wishlist":"Save to wishlist"} aria-pressed={wishlist.includes(selected.code)} onClick={()=>setWishlist(current=>toggleWishlist(current,selected.code))}><Icon name="heart"/><span>{wishlist.includes(selected.code)?"Saved":"Save"}</span></button></div>{selected.notes&&<p className="sv-product-intro">{selected.notes}</p>}{!selected.imageUrl&&!selected.gallery?.some(Boolean)&&<p className="sv-image-disclosure">Product images are illustrations; actual packaging may differ.</p>}<div className="sv-detail-stock" role="status"><span className={publicPrice(selected,size)!==null&&selected.trackInventory===true&&selected.availability?.[size]===true&&modalRemaining>0?"sv-stock-ready":"sv-stock-unavailable"}>{publicPrice(selected,size)===null?"Pricing pending":selected.trackInventory===true&&selected.availability?.[size]===true&&modalRemaining>0?"In stock · Check COD by PIN": "Not available to add"}</span></div>{publicPrice(selected,size)!==null&&<p className="modal-price" aria-live="polite">{currency(publicPrice(selected,size))} <small>for {size}{rate&&" · "+currency(rate.value)+" per "+rate.unit}</small></p>}<fieldset className="sv-pack-picker" aria-label="Choose pack / bottle size"><legend>Select size</legend>{(selected.sizes||[]).map(s=><button key={s} type="button" className={size===s?"is-active":""} aria-label={s} aria-description={publicPrice(selected,s)!==null?currency(publicPrice(selected,s))+(selected.trackInventory===true&&selected.availability?.[s]!==true?" · Unavailable":""):undefined} aria-pressed={size===s} onClick={()=>{setSize(s);setProductQty(1)}}><span>{s}</span>{publicPrice(selected,s)!==null&&<small aria-hidden="true">{currency(publicPrice(selected,s))}{selected.trackInventory===true&&selected.availability?.[s]!==true?" · Unavailable":""}</small>}</button>)}</fieldset>
{publicPrice(selected,size)===null&&<p className="sv-price-unavailable" role="status">Price not yet available. This item cannot be ordered online until pricing is enabled.</p>}{publicPrice(selected,size)!==null&&<>{selected.trackInventory===true&&selected.availability?.[size]===true?<><ProductDeliveryCheck key={selected.code} subtotal={(publicPrice(selected,size)??0)*Math.min(productQty,Math.max(0,modalRemaining))}/><div className="sv-product-quantity-row"><div className="sv-product-quantity"><span id="sv-product-qty-label">Quantity</span><div className="sv-quantity-stepper" role="group" aria-labelledby="sv-product-qty-label"><button type="button" aria-label="Decrease product quantity" disabled={productQty<=1||modalRemaining<1} onClick={()=>setProductQty(q=>Math.max(1,q-1))}>−</button><output aria-live="polite">{Math.min(productQty,Math.max(1,modalRemaining))}</output><button type="button" aria-label="Increase product quantity" disabled={productQty>=modalRemaining} onClick={()=>setProductQty(q=>Math.min(modalRemaining,q+1))}>+</button></div></div>{modalRemaining>0&&<p className="sv-product-total"><span>Item total</span><strong>{currency(publicPrice(selected,size)*Math.min(productQty,modalRemaining))}</strong></p>}</div>{modalRemaining>0?<><div className="sv-product-purchase-actions sv-purchase-dock"><div className="sv-dock-summary"><span>{size} · Qty {Math.min(productQty,modalRemaining)}</span><strong>{currency(publicPrice(selected,size)*Math.min(productQty,modalRemaining))}</strong></div><button className="outline" type="button" onClick={()=>addToCart(false)} disabled={productQty>modalRemaining}>Add {Math.min(productQty,modalRemaining)} to bag</button><button className="btn" type="button" onClick={()=>addToCart(true)} disabled={productQty>modalRemaining}>Buy now</button></div>{existingModalLine&&<p className="sv-product-bag-notice" role="status">{existingModalLine.quantity} in your shopping bag · <a href="#cart">View bag</a></p>}</>:<p className="form-error" role="status">No additional units can be added. Review your shopping bag or available stock.</p>}</>:<p className="form-error" role="status">This size is currently unavailable for online COD checkout.</p>}</>}</div><section className="sv-product-secondary" aria-label="Product information"><ScentEditorial category={selected.category}/><div className="sv-product-specs"><h2>Fragrance details</h2>{sellableSizes(selected).length>1&&<details className="sv-compare" key={"packs:"+selected.code}>
 <summary>Compare available packs</summary>
 <table aria-label="Available pack prices"><thead><tr><th>Pack</th><th>Price</th><th>Unit price</th></tr></thead>
 <tbody>{sellableSizes(selected).map(pack=>{
  const price=publicPrice(selected,pack),rate=unitPrice(pack,price);
  return <tr key={pack}><th scope="row">{pack}</th><td>{currency(price)}</td><td>{rate?currency(rate.value)+" / "+rate.unit:"—"}</td></tr>
 })}</tbody></table>
</details>}
{best&&<p className="sv-best-pack">Lowest price per {best.unit} · {best.size} at {currency(best.value)} per {best.unit}</p>}<details className="sv-product-facts-panel" key={"facts:"+selected.code} open><summary>Fragrance notes &amp; specifications</summary><Details product={selected}/></details>
<details className="sv-order-guide"><summary>Delivery, returns and product questions</summary>
<p>Delivery depends on your PIN. Sign in to order and pay on delivery.</p>
<a href="#shipping-policy">Shipping policy</a><a href="#return-policy">Returns policy</a><a href="#contact">Ask about ingredients or packaging</a>
</details></div><div className="sv-product-review-area"><ShareProduct key={"share:"+selected.code} code={selected.code}/><DeferredReviews key={"reviews:"+selected.code} reserve><ProductReviews code={selected.code}/></DeferredReviews></div></section>{products.some(p=>p.category===selected.category&&p.code!==selected.code)&&<section className="sv-product-recommendations"><h2>More in <em>{selected.category}</em></h2><div className="sv-tile-grid">{products.filter(p=>p.category===selected.category&&p.code!==selected.code).slice(0,4).map(card)}</div></section>}</ProductLayout></React.Suspense>:
 loadingCatalogue?<ProductPlaceholder/>:<div className="empty-feature" role="status"><h1>{offlineCatalogue?"Unable to load product":"Product unavailable"}</h1>
 {offlineCatalogue&&<button className="outline" onClick={()=>setCatalogueAttempt(v=>v+1)}>Try again</button>} <a href="#shop" className="btn">Browse the shop</a></div>}
</section>}
</React.Suspense></RouteBoundary></main>
{page!=="admin"&&<nav className="sv-mobile-bottom-nav" aria-label="Mobile shopping shortcuts" onClick={e=>{
 const current=e.target.closest('a[aria-current="page"]');
 if(!current||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 document.getElementById("sv-main")?.focus({preventScroll:true});
 window.scrollTo(0,0);
}}><a href="#home" aria-current={page==="home"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="home"/></span><span>Home</span></a><a href="#shop" onClick={page==="shop"?undefined:resetCatalogueFilters} aria-current={page==="shop"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="shop"/></span><span>Shop</span></a><a href="#wishlist" aria-current={page==="wishlist"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="heart"/></span><span>Saved</span>{wishlist.length>0&&<small>{wishlist.length}</small>}</a><a href="#cart" aria-current={page==="cart"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="bag"/></span><span>Bag</span>{cart.length>0&&<small>{cart.reduce((n,line)=>n+line.quantity,0)}</small>}</a><a href="#account" aria-current={page==="account"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="user"/></span><span>Account</span></a></nav>}
{page!=="admin"&&<footer className="public-footer"><div className="footer-top"><div><a className="brand footer-brand" href="#home"><img className="brand-icon" src="/favicon.svg?v=sv1" alt="" width="30" height="40" style={{width:"0.81em",height:"1.08em",flexShrink:0}}/><span>SUGANDH VIRASAT<small>HERITAGE FRAGRANCES</small></span></a><p>Indian attars · Gulab Jal · Incense</p></div><div><h3>EXPLORE</h3><a href="#shop" onClick={resetCatalogueFilters}>Shop all products</a><a href="#account">My account</a><a href="#gallery">Our packaging</a><a href="#about">Our story</a></div><div><h3>CUSTOMER SUPPORT</h3><a href="/docs">Shopping help</a><a href="#contact">Contact us</a><a href="#track-order">Track an order</a><a href={tel}>{phone}</a><a href={"mailto:"+email}>{email}</a></div><div><h3>POLICIES</h3><a href="#shipping-policy">Shipping and delivery</a><a href="#return-policy">Returns and cancellations</a><a href="#privacy-policy">Privacy policy</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Sugandh Virasat</span><span>Some imagery is AI-generated; actual products and packaging may differ.</span></div></footer>}

</div>}
const mount=()=>createRoot(document.getElementById("root")).render(<App/>);
if(window.svRouteStyles){
 window.svRouteStyles.ready.then(()=>window.svRouteStyles.ensure(readRoute(location).page)).then(mount,()=>{
  const status=document.querySelector("#root [role=status]");
  if(status){status.textContent="The storefront styles could not load. Please refresh the page.";status.setAttribute("role","alert")}
 });
}else mount();



function CategoryRail({category,setCategory}){
 const rail=useRef(null);
 const [edges,setEdges]=useState([false,false]);
 useEffect(()=>{
  const el=rail.current;
  function measure(){
   const left=el.scrollLeft>1,right=el.scrollLeft+el.clientWidth<el.scrollWidth-1;
   setEdges(old=>old[0]===left&&old[1]===right?old:[left,right]);
  }
  const observer=new ResizeObserver(measure);
  observer.observe(el);
  el.addEventListener("scroll",measure);
  measure();
  return ()=>{observer.disconnect();el.removeEventListener("scroll",measure)};
 },[]);
 useEffect(()=>{
  const el=rail.current,active=el.querySelector('[aria-pressed=true]');
  if(!active)return;
  const box=active.getBoundingClientRect(),bounds=el.getBoundingClientRect();
  if(box.left<bounds.left||box.right>bounds.right)el.scrollLeft+=box.left-bounds.left-(bounds.width-box.width)/2;
 },[category]);
 function move(direction){
  const el=rail.current;
  el.scrollBy({left:direction*el.clientWidth*.8,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 return <div className="sv-category-rail">
  <button type="button" aria-label="Previous categories" disabled={!edges[0]} onClick={()=>move(-1)}>‹</button>
  <div className="filter-pills" ref={rail} role="group" aria-label="Filter by product category">{families.map(f=><button type="button" key={f} className={category===f?"active":""} aria-pressed={category===f} onClick={()=>setCategory(f)}>{f}</button>)}</div>
  <button type="button" aria-label="More categories" disabled={!edges[1]} onClick={()=>move(1)}>›</button>
 </div>;
}
