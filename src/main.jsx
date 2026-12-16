import {MeasurementChoice,observeVisit} from "./field-performance.jsx";
import {lifestyleConcept,storefrontMedia,searchThumbnail} from "./catalogue-media.js";
import {localImageProps} from "./responsive-images.js";
import photoManifest from "../public/products/manifest.json";
import {unitPrice,bestPack} from "./pack-units.js";
import {pageMeta,updateHead} from "./page-meta.js";
import {readRoute,productPath} from "./shop-routing.js";
import {Icon,Support,Search,Photos,Details,ProfilePreview} from "./ShopTools.jsx";
import {deliveryTiming,getPin,keepPin} from "./delivery.js";
import {supportContacts,productNotes} from "./storefront.js";
import {isPlaceholder} from "../api/policy-text.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
import{createRoot}from"react-dom/client";
const Admin=React.lazy(()=>import("./Admin.jsx"));
const CartCheckout=React.lazy(()=>import("./CartCheckout.jsx"));
import {validateCart,addCartQuantity,MAX_CART_UNITS,MAX_CART_LINES,cartUnits} from "./cart-utils.js";
import {sellableSizes,quickAddRemaining} from "./quick-add.js";
const ProductReviews=React.lazy(()=>import("./ProductReviews.jsx"));
const ReviewHighlights=React.lazy(()=>import("./ProductReviews.jsx").then(module=>({default:module.ReviewHighlights})));
function DeferredReviews({children,reserve=false}){
 const ref=useRef(null),[visible,setVisible]=useState(false);
 useEffect(()=>{if(typeof IntersectionObserver==="undefined"){setVisible(true);return}const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect()}},{rootMargin:"400px"});if(ref.current)observer.observe(ref.current);return()=>observer.disconnect()},[]);
 return <div ref={ref} style={reserve?{minHeight:120}:undefined}>{visible&&<React.Suspense fallback={reserve?<p role="status">Loading customer reviews…</p>:null}>{children}</React.Suspense>}</div>;
}
const OrderTracking=React.lazy(()=>import("./OrderTracking.jsx"));
const MyOrders=React.lazy(()=>import("./MyOrders.jsx"));
const CustomerAccount=React.lazy(()=>import("./CustomerAccount.jsx"));
import {discoverProducts,availableForCOD,visibleStartingPrice} from "./catalogue-discovery.js";
import {sanitizeCodes,toggleWishlist,recordView,resolveCodes,RECENT_LIMIT} from "./customer-collections.js";
import {Campaign,Categories,ShopCard} from "./CompactShop.jsx";
import "./style.css";
import "./compact-shop.css";
import "./product-page.css";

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
const families=["All","Floral","Earthy","Woody","Musk","Spiced","Rose Water","Dhoop Batti","Agarbatti"];
const familyDetails=[["Floral","Petals & blossoms","✿"],["Earthy","Rain & rooted notes","◈"],["Woody","Warm & profound","♧"],["Musk","Soft & delicate","◇"],["Spiced","Warm & expressive","✧"],["Rose Water","Rose water","✿"],["Dhoop Batti","Traditional dhoop","♨"],["Agarbatti","Incense sticks","✧"]];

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
// Editorial hero reuses the project's labelled AI concept photographs.
function LuxuryHeroArt(){
 return <div className="sv-luxury-art" role="img" aria-label="Illustrative collection of Sugandh Virasat attar bottles with botanical accents">
  <div className="sv-luxury-halo" aria-hidden="true"/>
  <div className="sv-luxury-ornament" aria-hidden="true">❦</div>
  <div className="sv-luxury-bottles" aria-hidden="true">
   <img className="sv-luxury-bottle sv-luxury-left" src="/products/SV-001.webp" {...localImageProps("/products/SV-001.webp","(max-width: 800px) 40vw, 22vw")} alt="" loading="eager" decoding="async"/>
   <img className="sv-luxury-bottle sv-luxury-middle" src="/products/SV-006.webp" {...localImageProps("/products/SV-006.webp","(max-width: 800px) 40vw, 22vw")} alt="" loading="eager" fetchPriority="high" decoding="async"/>
   <img className="sv-luxury-bottle sv-luxury-right" src="/products/SV-005.webp" {...localImageProps("/products/SV-005.webp","(max-width: 800px) 40vw, 22vw")} alt="" loading="eager" decoding="async"/>
  </div>
  <span className="sv-luxury-art-caption">ATTAR · ROSE · OUD · SANDALWOOD</span>
 </div>
}
const categoryConceptImage={
 "Floral":"/campaign/attar.webp",
 "Earthy":"/products/SV-003.webp",
 "Woody":"/products/SV-005.webp",
 "Musk":"/products/SV-007.webp",
 "Spiced":"/products/SV-009.webp",
 "Rose Water":"/campaign/gulab-jal.webp",
 "Dhoop Batti":"/campaign/dhoop-batti.webp",
 "Agarbatti":"/campaign/agarbatti.webp"
};
// Public campaign URLs only; never put storage credentials in VITE variables.
function CloudCampaignMedia({kind,children,priority=false}){
 const image=kind==="hero"?import.meta.env.VITE_HERO_IMAGE_URL:import.meta.env.VITE_HERITAGE_IMAGE_URL;
 const video=kind==="hero"?import.meta.env.VITE_HERO_VIDEO_URL:import.meta.env.VITE_HERITAGE_VIDEO_URL;
 const [imageFailed,setImageFailed]=useState(false),[videoFailed,setVideoFailed]=useState(false);
 const safe=value=>{try{return new URL(value).protocol==="https:"?value:""}catch{return ""}};
 const poster=safe(image),clip=safe(video);
 return <div className="sv-cloud-campaign">{clip&&!videoFailed?<video controls playsInline preload="none" poster={poster||(kind==="hero"?"/products/SV-006.webp":undefined)} aria-label={kind==="hero"?"Fragrance campaign film":"Fragrance heritage film"} onError={()=>setVideoFailed(true)}><source src={clip}/></video>:poster&&!imageFailed?<img src={poster} alt={kind==="hero"?"Illustrative luxury fragrance campaign":"Illustrative fragrance heritage scene"} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" onError={()=>setImageFailed(true)}/>:children}</div>;
}
const EnquiryForm=React.lazy(()=>import("./EnquiryForm.jsx"));
function requestCatalogue(){
 const early=window.svInitialCatalogue;
 delete window.svInitialCatalogue;
 return early||fetch("/api/products",{cache:"no-store"}).then(r=>r.ok?r.json():null);
}
function ProductDeliveryCheck({subtotal}){
 const request=useRef(0), checkedPin=useRef(null),activeCheck=useRef(null);
 const [pin,setPin]=useState(getPin),[result,setResult]=useState(null),[pending,setPending]=useState(false);
 useEffect(()=>{
  setPending(false);
  setResult(null);
  if(checkedPin.current===pin)check();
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
 return <form className="sv-product-delivery" onSubmit={check}><label htmlFor="sv-product-delivery-pin">Check delivery to your PIN code</label><div><input id="sv-product-delivery-pin" inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" autoComplete="postal-code" value={pin} placeholder="6-digit PIN" onChange={e=>{checkedPin.current=null;keepPin(e.target.value.replace(/[^0-9]/g,"").slice(0,6));setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,6));setResult(null)}}/><button type="submit" className="outline" disabled={pending||pin.length!==6||pin.startsWith("0")}>{pending?"Checking…":result?.error?"Retry":"Check"}</button></div>{pin.startsWith("0")&&<p role="status">Enter six digits starting with 1–9.</p>}{result&&<p role="status" className={result.available?"sv-delivery-success":"sv-delivery-unavailable"}>{result.error||(!result.available?(result.reason||"Delivery is not available for this PIN code."):"Delivery available. "+[result.city,result.state].filter(Boolean).join(", ")+(result.city||result.state?". ":"")+(result.shipping===0?"No shipping charge.":"Shipping: "+currency(result.shipping)+".") )} {deliveryTiming(result)} {result.available&&result.freeShippingRemaining>0&&<>Add {currency(result.freeShippingRemaining)} more for free delivery.</>} {result.available&&result.minDays==null&&<a href="#contact">Ask about delivery timing</a>}</p>}</form>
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
const [photoCodes]=useState(()=>photoManifest.codes.filter(code=>/^SV-(?:00[1-9]|01[0-9]|020)$/.test(code)));
const [wishlist,setWishlist]=useState(()=>{try{return sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]"))}catch{return []}});
const [recent,setRecent]=useState(()=>{try{return sanitizeCodes(JSON.parse(localStorage.getItem("sv_recent")||"[]"),RECENT_LIMIT)}catch{return []}});
useEffect(()=>{try{localStorage.setItem("sv_wishlist",JSON.stringify(wishlist))}catch{}},[wishlist]);
useEffect(()=>{try{localStorage.setItem("sv_recent",JSON.stringify(recent))}catch{}},[recent]);
useEffect(()=>{const sync=()=>{try{setWishlist(sanitizeCodes(JSON.parse(localStorage.getItem("sv_wishlist")||"[]")))}catch{}};window.addEventListener("sv-wishlist-sync",sync);return()=>window.removeEventListener("sv-wishlist-sync",sync)},[]);
const [sort,setSort]=useState("default"),[codOnly,setCodOnly]=useState(false),[minPrice,setMinPrice]=useState(""),[maxPrice,setMaxPrice]=useState("");
const [bestSellerCodes,setBestSellerCodes]=useState([]);
const [businessInfo,setBusinessInfo]=useState(null);
const [homeContent,setHomeContent]=useState({announcement:{enabled:false,text:""},banners:[]});
const [enquirySent,setEnquirySent]=useState(false);
useEffect(()=>{let live=true;fetch("/api/storefront/business",{cache:"default",credentials:"omit"}).then(r=>r.ok?r.json():null).then(d=>{if(live&&d?.categories)setBusinessInfo(d)}).catch(()=>{});return()=>{live=false}},[]);

const [storeConfig,setStoreConfig]=useState(null),[storeConfigState,setStoreConfigState]=useState("loading"),[catalogueAttempt,setCatalogueAttempt]=useState(0);
const [products,setProducts]=useState([]),[catalogueState,setCatalogueState]=useState("loading"),[category,setCategory]=useState("All"),[search,setSearch]=useState(""),[packChoice,setPackChoice]=useState(null),[bag,setBag]=useState([]),[cart,setCart]=useState(()=>{try{return validateCart(JSON.parse(sessionStorage.getItem("sv_cart")||"[]"))}catch{return []}}),[menu,setMenu]=useState(false);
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
const filtersActive=category!=="All"||search.trim()!==""||sort!=="default"||codOnly||minPrice!==""||maxPrice!=="";
function resetCatalogueFilters(){setCategory("All");setSearch("");setSort("default");setCodOnly(false);setMinPrice("");setMaxPrice("")}
useEffect(()=>{try{sessionStorage.setItem("sv_cart",JSON.stringify(validateCart(cart)))}catch{}},[cart]);
useEffect(()=>{const dismiss=(event)=>{if(event.key==="Escape"){if(customerMenuRef.current?.open){customerMenuRef.current.open=false;customerMenuRef.current.querySelector("summary")?.focus()}}else if(event.type==="pointerdown"&&!event.target.closest?.("#public-nav")&&!customerMenuRef.current?.contains(event.target)&&customerMenuRef.current?.open){customerMenuRef.current.open=false}};document.addEventListener("pointerdown",dismiss);document.addEventListener("keydown",dismiss);return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",dismiss)}},[]);
const selected=page==="product"?products.find(p=>p.code===route.code):null;
const size=selected?(packChoice?.code===selected.code&&selected.sizes?.includes(packChoice.size)?packChoice.size:sellableSizes(selected)[0]||selected.sizes?.[0]||""):"";
const setSize=value=>setPackChoice({code:selected?.code,size:value});
useEffect(()=>{
 let last="";
 function navigate(){
  if(last===location.href)return;
  const next=readRoute(location);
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
useEffect(()=>{let active=true;setCatalogueState(previous=>previous==="ready"?"ready":"loading");requestCatalogue().then(json=>{if(active&&Array.isArray(json.items)){setProducts(json.items.map((p,i)=>({...p,...storefrontMedia(p),notes:productNotes(p),i})));setCatalogueState("ready")}else if(active){setCatalogueState("offline")}}).catch(()=>{if(active)setCatalogueState(previous=>previous==="ready"?"ready":"offline")});return()=>{active=false}},[catalogueAttempt]);
useEffect(()=>{let alive=true;fetch("/api/storefront-config").then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()}).then(data=>{if(alive){setStoreConfig(data);setStoreConfigState("ready")}}).catch(()=>{if(alive)setStoreConfigState("offline")});return()=>{alive=false}},[]);
useEffect(()=>{let active=true;fetch("/api/storefront/bestsellers",{cache:"default",credentials:"omit"}).then(r=>r.ok?r.json():{codes:[]}).then(data=>{if(active)setBestSellerCodes(Array.isArray(data.codes)?data.codes:[])}).catch(()=>{});return()=>{active=false}},[]);
const invalidRange=[minPrice,maxPrice].some(v=>v!==""&&(Number(v)<0||Number(v)>10000000))||(minPrice!==""&&maxPrice!==""&&Number(maxPrice)<Number(minPrice));
const filtered=useMemo(()=>discoverProducts(products,{category,search,sort,codOnly,minPrice,maxPrice}),[products,category,search,sort,codOnly,minPrice,maxPrice]);
const activeBanners=(homeContent.banners||[]).filter(b=>b.enabled&&b.title);
const [compact,setCompact]=useState(false);
useEffect(()=>{
 function scroll(){setCompact(prev=>window.scrollY>90||prev&&window.scrollY>35)}
 scroll();
 window.addEventListener("scroll",scroll,{passive:true});
 return()=>window.removeEventListener("scroll",scroll);
},[]);
const orderableProducts=products.filter(availableForCOD);
const heroAttars=orderableProducts.filter(p=>["Floral","Earthy","Woody","Musk","Spiced"].includes(p.category));
const heroProduct=heroAttars.find(p=>p.featured&&p.imageUrl)||heroAttars.find(p=>p.imageUrl)||heroAttars.find(p=>p.featured)||heroAttars[0]||orderableProducts.find(p=>p.featured&&p.imageUrl)||orderableProducts.find(p=>Boolean(p.imageUrl))||orderableProducts[0];
const actualBestSellers=bestSellerCodes.map(code=>products.find(p=>p.code===code)).filter(Boolean).slice(0,5);
const ranked=new Set(actualBestSellers.map(p=>p.code));
const newArrivals=products.filter(p=>!ranked.has(p.code)&&p.createdAt&&!Number.isNaN(Date.parse(p.createdAt))).sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,5);
const inArrivals=new Set(newArrivals.map(p=>p.code));
const orderableFeatured=[...orderableProducts.filter(p=>p.featured),...orderableProducts.filter(p=>!p.featured)].filter(p=>!ranked.has(p.code)&&!inArrivals.has(p.code)).slice(0,5);
const categoriesWithProducts=familyDetails.map(([name,sub,symbol])=>({name,sub,symbol,count:products.filter(p=>p.category===name).length,display:businessInfo?.categories?.find(cat=>cat.name===name)}));
const savedProducts=useMemo(()=>resolveCodes(wishlist,products),[wishlist,products]);
const recentlyViewed=useMemo(()=>resolveCodes(recent,products).slice(0,6),[recent,products]);
function toggleSaved(e,code){e.stopPropagation();setWishlist(current=>toggleWishlist(current,code))}
function clearRecent(){setRecent([])}
const loadingCatalogue=catalogueState==="loading";
const offlineCatalogue=catalogueState==="offline";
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
function card(p){
 return <ShopCard key={p.id||p.code} product={p} cart={cart} saved={wishlist.includes(p.code)} toggle={toggleSaved} choose={choose} add={quickAdd} currency={currency} startingPrice={startingPrice}>
  <ProductVisual product={p} photoCodes={photoCodes}/>
 </ShopCard>
}
return <div className={"site"+(page==="admin"?" sv-admin-site":"")}>{page!=="admin"&&<><button type="button" className="sv-skip" onClick={()=>{
 setMenu(false);
 const main=document.getElementById("sv-main");
 main.focus({preventScroll:true});
 main.scrollIntoView({block:"start"});
}}>Skip to main content</button>{homeContent.announcement.enabled&&homeContent.announcement.text&&<div className="top" role="status">{homeContent.announcement.text}</div>}<header className={"site-header"+(compact?" scrolled":"")}><a className="brand" href="#home"><span aria-hidden="true" className="brand-icon">❦</span><span>SUGANDH VIRASAT<small>सुगंध विरासत · HERITAGE FRAGRANCES</small></span></a><button className="mobile menu-trigger" type="button" aria-expanded={menu} aria-controls="public-nav" onClick={()=>setMenu(!menu)}><Icon name={menu?"close":"menu"}/>{menu?"Close":"Menu"}</button><Search products={products} query={search} setQuery={setSearch} choose={p=>{setMenu(false);choose(p)}} submit={()=>{resetCatalogueFilters();setSearch(search.trim());setMenu(false);location.hash="shop";window.scrollTo(0,0)}}/><div className="sv-header-shortcuts"><a className="sv-header-account" href="#account" aria-label="Open my account"><Icon name="user"/><span className="sv-header-label">Account</span></a><a href="#wishlist" aria-label={"Wishlist, "+wishlist.length+(wishlist.length===1?" saved product":" saved products")} title="Wishlist"><Icon name="heart"/> <span className="sv-header-label">Wishlist</span><span>{wishlist.length}</span></a><a href="#cart" aria-label={"Shopping bag, "+cartUnits(cart)+(cartUnits(cart)===1?" unit":" units")} title="Shopping bag"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span className="sv-header-label">Cart</span><span>{cartUnits(cart)}</span></a></div><nav id="public-nav" className={menu?"open":""} aria-label="Main navigation" onClick={e=>{
 const details=e.target.closest("details");
 e.currentTarget.querySelectorAll("details[open]").forEach(d=>{if(d!==details||e.target.closest("a"))d.open=false});
 if(e.target.closest("a"))setMenu(false);
}}>{[["home","Home"],["shop","Shop"],["categories","Categories"],["gallery","Collections"],["about","Our Story"]].map(([key,label])=>key==="categories"?<Categories key={key} open={shopFamily} categories={categoriesWithProducts.filter(c=>c.count>0&&c.display?.enabled!==false&&!["Rose Water","Dhoop Batti","Agarbatti"].includes(c.name)).map(c=>c.name)}/>:<a key={key} onClick={key==="shop"?resetCatalogueFilters:undefined} href={"#"+key} aria-current={page===key&&(key!=="shop"||category==="All")?"page":undefined} className={page===key&&(key!=="shop"||category==="All")?"active":""}>{label}</a>)}{["Rose Water","Dhoop Batti","Agarbatti"].filter(name=>categoriesWithProducts.some(c=>c.name===name&&c.count>0&&c.display?.enabled!==false)).map(name=><a key={name} href="#shop" onClick={()=>shopFamily(name)} aria-current={page==="shop"&&category===name?"page":undefined} className={page==="shop"&&category===name?"active":""}>{name==="Rose Water"?"Gulab Jal":name}</a>)}<Support/><details ref={customerMenuRef} className={"sv-customer-nav "+(["account","my-orders","wishlist","track-order"].includes(page)?"sv-customer-nav-current":"")}><summary aria-label="Customer menu"><Icon name="user"/>My Account<Icon name="down"/></summary><div className="sv-customer-menu" aria-label="Customer pages"><a href="#account" className={page==="account"?"active":""}>Account dashboard</a><a href="#my-orders" className={page==="my-orders"?"active":""}>My orders</a><a href="#wishlist" className={page==="wishlist"?"active":""}>Wishlist <span>{wishlist.length}</span></a><a href="#track-order" className={page==="track-order"?"active":""}>Track order</a></div></details></nav></header></>}
<main id="sv-main" tabIndex={-1}>
<RouteBoundary key={page}><React.Suspense fallback={<p role="status" className="section-block">Loading page…</p>}>
{["shipping-policy","return-policy","privacy-policy"].includes(page)&&<section className="section-block sv-public-policy"><div className="page-heading"><p className="eyebrow">CUSTOMER INFORMATION</p><h1>{page==="shipping-policy"?"Shipping & Delivery":page==="return-policy"?"Returns & Cancellations":"Privacy"} <em>Policy</em></h1></div><article>{policy&&!isPlaceholder(policy)?<p>{policy}</p>:<p>{storeConfigState==="loading"?"Loading policy details…":storeConfigState==="offline"?"Policy details are temporarily unavailable. Please contact us for current terms.":"This policy has not yet been published."}</p>}{(!policy||isPlaceholder(policy))&&storeConfigState!=="loading"&&<p>{page==="shipping-policy"?"Check your PIN on the product page for delivery coverage and charges. Contact us for dispatch timing.":page==="return-policy"?"Before ordering, ask us about cancellation deadlines, return eligibility and refunds.":"Contact us about how your information is used before sharing personal details."}</p>}</article>{page==="privacy-policy"&&<MeasurementChoice/>}<a className="outline" href="#contact">Contact us ↗</a></section>}
{page==="admin"&&<Admin/>}
{page==="track-order"&&<OrderTracking/>}
{page==="my-orders"&&<MyOrders/>}
{page==="account"&&<CustomerAccount/>}
{page==="wishlist"&&<section className="section-block collection-page"><div className="page-heading"><p className="eyebrow">YOUR SAVED SCENTS</p><h1>Saved <em>products.</em></h1><p>Saved on this device. Sign in to optionally sync your wishlist across devices. Product availability and prices are refreshed from the catalogue.</p></div>{savedProducts.length?<div className="sv-tile-grid">{savedProducts.map(card)}</div>:<div className="empty-feature"><h2>No saved products yet</h2><p>Save favourites while exploring our collection. Unavailable or removed fragrances are automatically omitted.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>}</section>}
{page==="cart"&&<CartCheckout cart={cart} products={products} onChange={setCart} onCompleted={()=>setCart([])}/>}
{page==="home"&&<>
{activeBanners.length?<Campaign items={activeBanners} resetShop={resetCatalogueFilters}/>:
<section className="hero sv-retail-hero sv-home-campaign"><div className="hero-visual"><CloudCampaignMedia kind="hero" priority><img className="sv-reference-hero-photo" src="/campaign/hero.webp" alt="Illustrative luxury attar bottles, roses and traditional copper distillation equipment" fetchPriority="high" loading="eager" decoding="async"/></CloudCampaignMedia><small className="sv-campaign-disclosure">Illustrative collection</small></div><div className="hero-copy"><p className="eyebrow">SUGANDH VIRASAT · INDIAN AROMATICS</p><h1>Fragrance rooted<br/><em>in heritage.</em></h1><p className="hero-lead">Discover the timeless elegance of Indian attars, rose water and incense.</p><div className="hero-actions"><a className="btn" href="#shop" onClick={resetCatalogueFilters}>Explore collection ↗</a><a className="text-link" href="#shop" onClick={()=>{resetCatalogueFilters();setCodOnly(true)}}>Shop COD-available products ↗</a></div></div></section>}

<div className="sv-home-service-strip" aria-label="Shopping information"><a href="#shop" onClick={resetCatalogueFilters}><Icon name="leaf"/><span><strong>Explore our collection</strong><small>Indian fragrances</small></span></a><a href="#shipping-policy"><Icon name="bag"/><span><strong>Check delivery coverage</strong><small>Delivery information</small></span></a><a href="#track-order"><Icon name="support"/><span><strong>Track your order</strong><small>Order updates</small></span></a></div>
<section className="section-block sv-retail-categories"><div className="section-intro"><div><p className="eyebrow">SHOP BY CATEGORY</p><h2>Shop by <em>Category</em></h2></div><a className="text-link" href="#shop" onClick={resetCatalogueFilters}>Browse everything ↗</a></div>{loadingCatalogue?<p className="sv-load-note" role="status">Loading categories…</p>:offlineCatalogue?<p role="alert">Categories are unavailable. <button className="outline" onClick={()=>setCatalogueAttempt(v=>v+1)}>Retry</button></p>:null}<div className="sv-retail-category-grid" aria-busy={loadingCatalogue}>{loadingCatalogue?Array.from({length:8},(_,i)=><div className="sv-category-skeleton" key={i} aria-hidden="true"><span/><span/><span/></div>):categoriesWithProducts.filter(c=>c.count>0&&c.display?.enabled!==false).map(item=><button type="button" className="sv-retail-category" key={item.name} onClick={()=>shopFamily(item.name)}>{(()=>{const customPhoto=(!searchThumbnail(item.display?.imageUrl)&&item.display?.imageUrl)||products.find(p=>p.category===item.name&&p.imageUrl?.startsWith("https://"))?.imageUrl;const photo=customPhoto||categoryConceptImage[item.name];return photo?<><img className="sv-retail-category-photo" src={photo} {...localImageProps(photo,"(max-width: 700px) 42vw, (max-width: 1100px) 22vw, 15vw")} alt={customPhoto?item.name+" category product photograph":item.name+" — illustrative category visual"} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none";if(e.currentTarget.nextElementSibling)e.currentTarget.nextElementSibling.style.display="inline-block"}}/><span className="sv-retail-category-symbol" style={{display:"none"}} aria-hidden="true"><Icon name="leaf"/></span></>:<span className="sv-retail-category-symbol" aria-hidden="true"><Icon name="leaf"/></span>})()}<strong>{item.name}</strong>{item.sub?.toLowerCase()!==item.name.toLowerCase()&&<small>{item.sub}</small>}<span className="sv-retail-category-count">{item.count} {item.count===1?"product":"products"} <span aria-hidden="true">↗</span></span></button>)}</div></section>
{actualBestSellers.length>0&&<section className="section-block sv-verified-bestsellers"><div className="section-intro"><div><p className="eyebrow">FROM DELIVERED ORDERS</p><h2>Our <em>Bestsellers</em></h2><p>Our most popular picks, based on delivered orders.</p></div></div><div className="sv-tile-grid">{actualBestSellers.slice(0,5).map(card)}</div></section>}
{(orderableFeatured.length>0||!orderableProducts.length)&&<section className="section-block sv-retail-ready-section"><div className="section-intro"><div><p className="eyebrow">IN STOCK</p><h2>Featured <em>products.</em></h2></div><a href="#shop" className="text-link" onClick={()=>{resetCatalogueFilters();setCodOnly(true)}}>See COD-available products ↗</a></div>{loadingCatalogue?<div className="grid sv-skeleton-grid" role="status" aria-label="Loading available products">{Array.from({length:5},(_,i)=><div className="sv-product-skeleton" key={i}><div/><span/><span/><span/></div>)}</div>:offlineCatalogue?<div className="sv-retail-stock-empty" role="status"><h3>Products are temporarily unavailable</h3><p>We could not reach the catalogue. Please try again.</p><button className="outline" type="button" onClick={()=>setCatalogueAttempt(n=>n+1)}>Retry loading products ↻</button></div>:orderableFeatured.length?<div className="sv-tile-grid">{orderableFeatured.map(card)}</div>:<div className="sv-retail-stock-empty"><h3>Our orderable range is being prepared</h3><p>Feel free to explore the complete catalogue. Individual products become available to order once their prices and stock are confirmed.</p><a className="outline" href="#shop">Explore catalogue ↗</a></div>}</section>}
{newArrivals.length>0&&<section className="section-block sv-new-arrivals"><div className="section-intro"><div><p className="eyebrow">RECENTLY ADDED</p><h2>New <em>arrivals.</em></h2></div></div><div className="sv-tile-grid">{newArrivals.map(card)}</div></section>}
{recentlyViewed.length>0&&<section className="section-block sv-home-recent"><div className="section-intro"><div><p className="eyebrow">YOUR BROWSING</p><h2>Recently <em>viewed.</em></h2></div><button type="button" className="outline" onClick={clearRecent}>Clear history</button></div><div className="sv-recent-horizontal" aria-label="Recently viewed products">{recentlyViewed.map(p=><button className="sv-recent-mini" type="button" key={p.code} onClick={()=>choose(p)}><span className="sv-recent-mini-photo"><ProductVisual imageSizes="83px" product={p} photoCodes={photoCodes}/></span><span className="sv-recent-mini-info"><small>{p.category}</small><strong>{p.name}</strong><span>{startingPrice(p)!==null?currency(startingPrice(p)):"Explore details"}</span></span></button>)}</div></section>}
<DeferredReviews><ReviewHighlights/></DeferredReviews>
<section className="sv-retail-editorial"><div><p className="eyebrow">THE ART OF ATTAR</p><h2>The fragrances of <em>Kannauj.</em></h2><p>In Kannauj, Uttar Pradesh, traditional perfume making lives alongside modern fragrance research. Explore the city’s <a href="https://kannauj.nic.in/tourist-place/ffdc/" target="_blank" rel="noopener noreferrer">Fragrance &amp; Flavour Development Centre</a> to learn about this craft.</p><a href="#about" className="text-link">Our story ↗</a></div><div className="sv-retail-editorial-art sv-editorial-collection"><CloudCampaignMedia kind="heritage"><CollectionVisual variant="heritage" photoCodes={photoCodes}/></CloudCampaignMedia><small>Illustrative heritage imagery</small></div></section>
{!loadingCatalogue&&!offlineCatalogue&&categoriesWithProducts.some(c=>c.count>0&&c.display?.enabled!==false&&["Floral","Earthy","Woody","Musk","Spiced"].includes(c.name))&&<section className="section-block sv-scent-discovery" aria-labelledby="sv-scent-heading"><div className="section-intro"><div><p className="eyebrow">FIND YOUR FRAGRANCE</p><h2 id="sv-scent-heading">Explore by <em>scent family.</em></h2><p>Discover fragrances by the notes you enjoy.</p></div></div><div className="sv-scent-grid">{categoriesWithProducts.filter(c=>c.count>0&&c.display?.enabled!==false&&["Floral","Earthy","Woody","Musk","Spiced"].includes(c.name)).map(c=><button type="button" key={c.name} onClick={()=>shopFamily(c.name)}><span aria-hidden="true">{c.symbol}</span><strong>{c.name}</strong><small>{c.sub}</small><small>{c.count} {c.count===1?"product":"products"} ↗</small></button>)}</div></section>}
<section className="section-block sv-retail-help"><div className="section-intro"><div><p className="eyebrow">HELP & ORDER INFORMATION</p><h2>Shopping made <em>clear.</em></h2></div><a className="text-link" href="#contact">Need assistance? ↗</a></div><div className="sv-retail-faq"><details><summary>Do I need an account to shop?</summary><p>You can browse the catalogue and save a shopping bag without signing in. A verified customer account is required to place a Cash on Delivery order.</p></details><details><summary>How do I know whether delivery is available?</summary><p>Enter your delivery PIN code during checkout. The store checks delivery coverage and shipping charges before allowing you to place the order.</p><a href="#shipping-policy">Read shipping information ↗</a></details><details><summary>Can I pay online?</summary><p>Currently orders are placed using Cash on Delivery only. We do not collect online payment at checkout.</p></details><details><summary>How do I find my order?</summary><p>Signed-in orders appear in My Account. You can also track an order using its reference and the phone number provided at checkout.</p><a href="#track-order">Track an order ↗</a></details></div><div className="sv-retail-policy-links"><a href="#shipping-policy">Shipping policy ↗</a><a href="#return-policy">Returns policy ↗</a><a href="#privacy-policy">Privacy policy ↗</a><a href="#contact">Contact us ↗</a></div></section>
</>}
{page==="shop"&&<section className="section-block collection-page sv-luxury-shop"><div className="page-heading"><p className="eyebrow">THE AROMATIC COLLECTION</p><h1>Discover your <em>signature.</em></h1><p>Choose an attar, rose water or incense product, select a pack size and add available items to your bag.</p></div><div className="collection-tools"><div className="filter-pills" role="group" aria-label="Filter by product category">{families.map(f=><button type="button" key={f} className={category===f?"active":""} aria-pressed={category===f} onClick={()=>setCategory(f)}>{f}</button>)}</div><label className="search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} type="search" placeholder="Search products" aria-label="Search products"/></label><label className="catalogue-sort">Sort by <select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="default">Catalogue order</option><option value="featured">Featured first</option><option value="name">Name A–Z</option><option value="price-asc">Price: Low to high</option><option value="price-desc">Price: High to low</option></select></label><label className="catalogue-cod-filter"><input type="checkbox" checked={codOnly} onChange={e=>setCodOnly(e.target.checked)}/> Available for COD</label><div className="sv-price-range" role="group" aria-label="Starting price range"><label>From ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} placeholder="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/></label><label>To ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} placeholder="Any" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label></div></div>{invalidRange&&<p className="form-error" role="alert">Enter prices between ₹0 and ₹10,000,000 with the maximum at least as high as the minimum.</p>}<div className="sv-catalogue-results"><p className="result-count" aria-live="polite">{loadingCatalogue?"Loading products…":offlineCatalogue?"The product catalogue is temporarily unavailable. Please try again shortly.":invalidRange?"Correct the price range to view products.":`${filtered.length} ${filtered.length===1?"product":"products"} found`}</p>{filtersActive&&<button type="button" className="sv-reset-catalogue" onClick={resetCatalogueFilters} aria-label="Reset catalogue filters">Clear all filters ✕</button>}</div>{loadingCatalogue?<div className="grid sv-skeleton-grid" aria-label="Loading products" role="status">{Array.from({length:8},(_,i)=><div className="sv-product-skeleton" key={i}><div/><span/><span/><span/></div>)}</div>:invalidRange?null:filtered.length?<div className="sv-tile-grid">{filtered.map(card)}</div>:<div className="empty-feature"><h2>{loadingCatalogue?"Loading products":offlineCatalogue?"Unable to load the catalogue":"No matching products"}</h2><p>{loadingCatalogue?"The latest products will appear here.":offlineCatalogue?"The server may be starting after inactivity. Retry loading, or contact us on WhatsApp.":"Try another product name, category or price range, or clear your filters."}</p>{offlineCatalogue&&<button className="btn" type="button" onClick={()=>setCatalogueAttempt(v=>v+1)}>Retry loading products ↻</button>}{!loadingCatalogue&&!offlineCatalogue&&<button className="outline" onClick={resetCatalogueFilters}>Clear filters</button>}</div>}</section>}
{page==="shop"&&recentlyViewed.length>0&&<section className="section-block sv-recent-section"><div className="section-intro"><div><p className="eyebrow">WELCOME BACK</p><h2>Recently <em>viewed.</em></h2></div><button type="button" className="outline" onClick={clearRecent}>Clear history</button></div><p className="sv-recent-note">Your browsing history is saved only in this browser.</p><div className="sv-recent-horizontal" aria-label="Recently viewed products">{recentlyViewed.map(p=><button className="sv-recent-mini" type="button" key={p.code} onClick={()=>choose(p)}><span className="sv-recent-mini-photo"><ProductVisual imageSizes="83px" product={p} photoCodes={photoCodes}/></span><span className="sv-recent-mini-info"><small>{p.category}</small><strong>{p.name}</strong><span>{startingPrice(p)!==null?currency(startingPrice(p)):"Explore details"}</span></span></button>)}</div></section>}
{page==="gallery"&&<section className="section-block"><div className="page-heading"><p className="eyebrow">INSPIRED PRESENTATION</p><h1>Our <em>collections.</em></h1><p>A visual exploration of packaging directions. These are illustrative concepts; final products may differ.</p></div><div className="collection-gallery">{[["Classic Collection","Clear glass and gold botanical detailing","classic"],["Heritage Collection","Carved wooden presentation box concept","heritage"],["Royal Signature","Ornamental amber glass and gold cap concept","royal"],["Luxury Gift Collection","Decorative multi-bottle gift box concept","gift"]].map(([name,description,variant])=><article className="gallery-card collection-card" key={name}><div className="gallery-media"><CollectionVisual variant={variant} photoCodes={photoCodes}/><span className="gallery-photo-label">ILLUSTRATIVE CONCEPT</span></div><div><small>PACKAGING CONCEPT</small><h2>{name}</h2><p>{description}</p><a href={wa("Hello, I would like to enquire about "+name)} target="_blank" rel="noopener noreferrer">Enquire about this collection ↗</a></div></article>)}</div></section>}
{page==="about"&&<><section className="about-hero"><p className="eyebrow">THE STORY OF SUGANDH VIRASAT</p><h1>Rooted in tradition.<br/><em>Made to be remembered.</em></h1><p>“Sugandh” means fragrance, and “Virasat” means heritage. Together they express our inspiration: the enduring place of scent in Indian traditions.</p></section><section className="section-block two-column"><div><p className="eyebrow">OUR APPROACH</p><h2>Tradition meets <em>discovery.</em></h2></div><div><p>Our range is organised around fragrance personalities — the freshness of florals, grounding earth, comforting woods, delicate musks and expressive spices.</p><p>Browse our catalogue, explore different bottle sizes and reach out directly for personal, gifting or wholesale enquiries.</p><a className="btn" href="#shop">Discover fragrances ↗</a></div></section></>}
{page==="contact"&&<section className="section-block contact-page"><div className="contact-intro"><p className="eyebrow">WE'D LOVE TO HEAR FROM YOU</p><h1>Begin a <em>conversation.</em></h1><p>Whether you're exploring a fragrance, planning a gift, or enquiring about wholesale quantities, tell us what you have in mind.</p><div className="contact-method"><span>WHATSAPP & PHONE</span><a href={tel}>{phone}</a></div><div className="contact-method"><span>EMAIL</span><a href={"mailto:"+email}>{email}</a></div><a className="outline" href={wa("Hello, I would like to enquire about Sugandh Virasat fragrances.")} target="_blank" rel="noopener noreferrer">Continue on WhatsApp ↗</a></div><div className="contact-card"><h2>Send an enquiry</h2><p>We’ll respond to your fragrance questions.</p><EnquiryForm/></div></section>}
{page==="enquiry"&&<section className="section-block enquiry-page"><div className="page-heading"><p className="eyebrow">PRODUCT ENQUIRIES</p><h1>Enquiry <em>list.</em></h1><p>Contact us about products or wholesale enquiries. Shopping bag orders require verified sign-in.</p></div>{enquirySent?<div className="enquiry-confirmation" role="status"><span className="confirm-icon" aria-hidden="true">✓</span><h2>Thank you for your enquiry.</h2><p>We have received your selected fragrances and will get back to you. You can continue exploring the collection.</p><a className="btn" href="#shop" onClick={()=>setEnquirySent(false)}>Explore more fragrances ↗</a></div>:bag.length?<div className="enquiry-layout"><div className="enquiry-selections"><h2>Selected fragrances <span>({bag.length})</span></h2>{bag.length>=20&&<p role="status">Maximum 20 selections per enquiry. Remove an item to add another.</p>}{bag.map((item,i)=><div className="line" key={i}><div><strong>{item.name}</strong><small>{item.size}</small></div><button className="outline" type="button" onClick={()=>{setEnquirySent(false);setBag(old=>old.filter((_,n)=>n!==i))}}>Remove</button></div>)}<a className="outline" href="#shop">+ Browse more fragrances</a><a className="text-link" href={wa("Hello, I would like details for:\n"+bag.map(b=>b.name+" — "+b.size).join("\n"))} target="_blank" rel="noopener noreferrer">Send list on WhatsApp ↗</a></div><div className="contact-card"><h2>Submit your enquiry</h2><p>Your selected fragrances will be included automatically.</p><EnquiryForm items={bag} onSuccess={()=>{setBag([]);setEnquirySent(true)}}/></div></div>:<div className="empty-feature"><h2>Your list is empty</h2><p>Explore our fragrances and add the ones you'd like to ask about.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>}</section>}
{page==="product"&&<section className="sv-detail">
 <nav aria-label="Breadcrumb"><a href="#home">Home</a> / <a href="#shop">Shop</a>{selected&&<> / <span>{selected.name}</span></>}</nav>
 {selected?<article className="detail-layout"><Photos concept={photoCodes.includes(selected.code)?"/products/"+selected.code+".webp":lifestyleConcept(selected)} key={selected.code} product={selected}><ProductVisual product={selected} photoCodes={photoCodes}/></Photos><div className="modal-info"><p className="sv-detail-kicker">SUGANDH VIRASAT · THE COLLECTION</p><small>{selected.category} · {selected.code}</small><h1 tabIndex={-1} id="product-title">{selected.name}</h1><p>{selected.notes||"Explore the available pack sizes and details for this product."}</p><div className="sv-detail-stock" role="status"><span className={publicPrice(selected,size)!==null&&selected.trackInventory===true&&selected.availability?.[size]===true&&modalRemaining>0?"sv-stock-ready":"sv-stock-unavailable"}>{publicPrice(selected,size)===null?"Pricing pending":selected.trackInventory===true&&selected.availability?.[size]===true&&modalRemaining>0?"Available for COD": "Not available to add"}</span><span>{size}</span></div><fieldset className="sv-pack-picker"><legend>Choose pack / bottle size</legend>{(selected.sizes||[]).map(s=><button key={s} type="button" className={size===s?"is-active":""} aria-pressed={size===s} onClick={()=>{setSize(s);setProductQty(1)}}>{s}</button>)}</fieldset>{publicPrice(selected,size)!==null&&<p className="modal-price">{currency(publicPrice(selected,size))} <small>for {size}{rate&&" · "+currency(rate.value)+" per "+rate.unit}</small></p>}
{sellableSizes(selected).length>1&&<details className="sv-compare" key={"packs:"+selected.code}>
 <summary>Compare available packs</summary>
 <table aria-label="Available pack prices"><thead><tr><th>Pack</th><th>Price</th><th>Unit price</th></tr></thead>
 <tbody>{sellableSizes(selected).map(pack=>{
  const price=publicPrice(selected,pack),rate=unitPrice(pack,price);
  return <tr key={pack}><th scope="row">{pack}</th><td>{currency(price)}</td><td>{rate?currency(rate.value)+" / "+rate.unit:"—"}</td></tr>
 })}</tbody></table>
</details>}
{best&&<p className="sv-best-pack">Lowest price per {best.unit} · {best.size} at {currency(best.value)} per {best.unit}</p>}{publicPrice(selected,size)===null&&<p className="sv-price-unavailable" role="status">Price not yet available. This item cannot be ordered online until pricing is enabled.</p>}{publicPrice(selected,size)!==null&&<>{selected.trackInventory===true&&selected.availability?.[size]===true?<><div className="sv-product-quantity"><span id="sv-product-qty-label">Quantity</span><div className="sv-quantity-stepper" role="group" aria-labelledby="sv-product-qty-label"><button type="button" aria-label="Decrease product quantity" disabled={productQty<=1||modalRemaining<1} onClick={()=>setProductQty(q=>Math.max(1,q-1))}>−</button><output aria-live="polite">{Math.min(productQty,Math.max(1,modalRemaining))}</output><button type="button" aria-label="Increase product quantity" disabled={productQty>=modalRemaining} onClick={()=>setProductQty(q=>Math.min(modalRemaining,q+1))}>+</button></div></div>{modalRemaining>0?<><p className="sv-product-total">Total: <strong>{currency(publicPrice(selected,size)*Math.min(productQty,modalRemaining))}</strong></p><div className="sv-product-purchase-actions"><button className="outline" type="button" onClick={()=>addToCart(false)} disabled={productQty>modalRemaining}>Add {Math.min(productQty,modalRemaining)} to bag +</button><button className="btn" type="button" onClick={()=>addToCart(true)} disabled={productQty>modalRemaining}>Buy now ↗</button></div>{existingModalLine&&<p className="sv-product-bag-notice" role="status">{existingModalLine.quantity} in your shopping bag · <a href="#cart">View bag</a></p>}</>:<p className="form-error" role="status">No additional units can be added. Review your shopping bag or available stock.</p>}</>:<p className="form-error" role="status">This size is currently unavailable for online COD checkout.</p>}</>}<button className="outline" type="button" aria-pressed={wishlist.includes(selected.code)} onClick={()=>setWishlist(current=>toggleWishlist(current,selected.code))}>{wishlist.includes(selected.code)?"♥ Remove from wishlist":"♡ Save to wishlist"}</button><Details product={selected}/>
<details className="sv-order-guide"><summary>Delivery, returns and product questions</summary>
<p>Check your PIN below for delivery coverage. Sign in to order and pay on delivery.</p>
<a href="#shipping-policy">Shipping policy</a><a href="#return-policy">Returns policy</a><a href="#contact">Ask about ingredients or packaging</a>
</details><ProductDeliveryCheck key={selected.code+"|"+size} subtotal={(publicPrice(selected,size)??0)*Math.min(productQty,Math.max(0,modalRemaining))}/><ShareProduct key={"share:"+selected.code} code={selected.code}/>{products.some(p=>p.category===selected.category&&p.code!==selected.code)&&<div className="sv-related-products"><h3>More in {selected.category}</h3><div>{products.filter(p=>p.category===selected.category&&p.code!==selected.code).slice(0,3).map(p=><button type="button" key={p.code} onClick={()=>choose(p)}><span className="sv-related-photo"><ProductVisual imageSizes="64px" product={p} photoCodes={photoCodes}/></span><span className="sv-related-copy"><strong>{p.name}</strong><ProfilePreview product={p}/><small>{startingPrice(p)!==null?`From ${currency(startingPrice(p))}`:"View details"} ↗</small></span></button>)}</div></div>}<DeferredReviews key={"reviews:"+selected.code} reserve><ProductReviews code={selected.code}/></DeferredReviews></div></article>:
 loadingCatalogue?<article className="detail-layout sv-detail-loading" role="status" aria-label="Loading product"><div className="sv-photos" aria-hidden="true"><div className="sv-zoom sv-loading-block"/><div className="sv-loading-caption"/></div><div className="modal-info"><h1 className="sv-loading-heading">Loading product…</h1><div className="sv-loading-block sv-loading-line"/><div className="sv-loading-block sv-loading-line"/><div className="sv-loading-block sv-loading-controls"/></div></article>:<div className="empty-feature" role="status"><h1>{offlineCatalogue?"Unable to load product":"Product unavailable"}</h1>
 {offlineCatalogue&&<button className="outline" onClick={()=>setCatalogueAttempt(v=>v+1)}>Try again</button>} <a href="#shop" className="btn">Browse the shop</a></div>}
</section>}
</React.Suspense></RouteBoundary></main>
{page!=="admin"&&<nav className="sv-mobile-bottom-nav" aria-label="Mobile shopping shortcuts"><a href="#home" aria-current={page==="home"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="home"/></span><span>Home</span></a><a href="#shop" onClick={resetCatalogueFilters} aria-current={page==="shop"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="shop"/></span><span>Shop</span></a><a href="#wishlist" aria-current={page==="wishlist"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="heart"/></span><span>Saved</span>{wishlist.length>0&&<small>{wishlist.length}</small>}</a><a href="#cart" aria-current={page==="cart"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="bag"/></span><span>Bag</span>{cart.length>0&&<small>{cart.reduce((n,line)=>n+line.quantity,0)}</small>}</a><a href="#account" aria-current={page==="account"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="user"/></span><span>Account</span></a></nav>}
{page!=="admin"&&<footer className="public-footer"><div className="footer-top"><div><a className="brand footer-brand" href="#home"><span className="brand-icon">❦</span><span>SUGANDH VIRASAT<small>सुगंध विरासत</small></span></a><p>Explore Indian attars, Gulab Jal and incense. Verified-account Cash on Delivery ordering, subject to available stock and PIN code coverage.</p></div><div><h3>EXPLORE</h3><a href="#shop" onClick={resetCatalogueFilters}>Shop all products</a><a href="#wishlist">My wishlist</a><a href="#my-orders">My orders</a><a href="#account">My account</a><a href="#gallery">Our collections</a><a href="#about">Our story</a><a href="#privacy-policy">Privacy policy</a></div><div><h3>CUSTOMER SUPPORT</h3><a href="#contact">Contact us</a><a href="#track-order">Track an order</a><a href="#shipping-policy">Delivery coverage and shipping</a><a href="#return-policy">Returns and cancellations</a><a href={tel}>{phone}</a><a href={"mailto:"+email}>{email}</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Sugandh Virasat</span><span>Illustrative mockups; actual products and packaging may differ.</span><a href="#home">Back to top ↑</a></div></footer>}

</div>}
createRoot(document.getElementById("root")).render(<App/>);
