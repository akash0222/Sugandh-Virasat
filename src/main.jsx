import {unitPrice,bestPack} from "./pack-units.js";
import {pageMeta,updateHead} from "./page-meta.js";
import {readRoute,productPath} from "./shop-routing.js";
import {Icon,Support,Search,Photos,Details} from "./ShopTools.jsx";
import {deliveryTiming,getPin,keepPin} from "./delivery.js";
import {supportContacts,productNotes,addSelection} from "./storefront.js";
import {isPlaceholder} from "../api/policy-text.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
import{createRoot}from"react-dom/client";
const Admin=React.lazy(()=>import("./Admin.jsx"));
const CartCheckout=React.lazy(()=>import("./CartCheckout.jsx"));
import {validateCart,addCartQuantity,MAX_CART_UNITS,MAX_CART_LINES,cartUnits} from "./cart-utils.js";
import {sellableSizes,quickAddRemaining} from "./quick-add.js";
import ProductReviews,{ReviewHighlights} from "./ProductReviews.jsx";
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

const currency=value=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(value);
const publicPrice=(p,size)=>p?.showPrice===true&&typeof p.prices?.[size]==="number"&&p.prices[size]>0?p.prices[size]:null;
const startingPrice=p=>{const available=(p.sizes||[]).map(sz=>publicPrice(p,sz)).filter(v=>v!==null);return available.length?Math.min(...available):null;};
function Bottle({index=0,label,variant=""}){return <div className={"art "+variant} role="img" aria-label={"Illustrative bottle for "+(label||names[index])}><span className="art-orbit art-orbit-one"/><span className="art-orbit art-orbit-two"/><span className="art-ornament">✳</span><div className="bottle"><div className="cap"/><div className="neck"/><div className="glass"><div className="glasslabel"><span className="mini-mark">❦</span><small>SUGANDH<br/>VIRASAT</small><b>{label||names[index]}</b></div></div></div><span className="art-caption">CONCEPT VISUAL</span></div>}
// Never display an unrelated stock image as a fragrance photo.
// Real product photographs added in Admin always take priority.
// While those photos are unavailable, use an ingredient-themed branded concept.
const scentStyles={
 "SV-001":["rose","✿"],"SV-002":["jasmine","❀"],"SV-003":["earth","◈"],
 "SV-004":["vetiver","❧"],"SV-005":["sandalwood","♧"],"SV-006":["oud","✧"],
 "SV-007":["musk","✦"],"SV-008":["shamama","❈"],"SV-009":["saffron","✺"],
 "SV-010":["kewra","✿"],
 "SV-011":["nightjasmine","✽"],"SV-012":["bela","❀"],"SV-013":["nargis","✿"],
 "SV-014":["hina","❧"],"SV-015":["baarish","◈"],"SV-016":["amber","✧"],
 "SV-017":["oudgarden","❦"],"SV-018":["kasturi","✦"],
 "SV-019":["cardamom","❈"],"SV-020":["zafran","✺"]
};
// Photo assets are served as ordinary optimized WebP files from public/products.
// Keep admin-selected image URLs authoritative and fall back to the drawn bottle.
function ProductVisual({product,priority=false,photoCodes=[]}){
 const [failed,setFailed]=useState(false);
 const nonAttar=["Rose Water","Dhoop Batti","Agarbatti"].includes(product.category);
 const code=String(product.code||"");
 const supported=/^SV-(?:00[1-9]|01[0-9]|020)$/.test(code);
 const hasConcept=photoCodes.includes(code)&&supported;
 const localPhoto=hasConcept?"/products/"+code+".webp":null;
 const photo=product.imageUrl||localPhoto;
 useEffect(()=>setFailed(false),[photo]);
 if(photo&&!failed)return <div className="photo-frame"><img className="product-image" src={photo} alt={product.imageUrl?product.name+" product image":product.name+" — AI-generated luxury attar concept"} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>{!product.imageUrl&&<span className="concept-tag">DIGITAL PRODUCT CONCEPT</span>}</div>;
 if(nonAttar)return <div className="sv-lifestyle-placeholder" role="img" aria-label={product.name+" — product photo pending"}><span aria-hidden="true">{product.category==="Rose Water"?"✿":product.category==="Dhoop Batti"?"♨":"❋"}</span><strong>{product.category}</strong><small>PRODUCT PHOTO COMING SOON</small></div>;
 if(hasConcept&&Number(code.slice(3))<=10){
  const index=Number(code.slice(3))-1;
  const column=index%5,row=Math.floor(index/5);
  return <div className="photo-frame"><div className="attar-photo-sprite" role="img" aria-label={product.name+" — AI-generated luxury attar bottle concept"} style={{backgroundPosition:(column*25)+"% "+(row*100)+"%"}}/><span className="concept-tag">DIGITAL PRODUCT CONCEPT</span></div>;
 }
 const [theme,motif]=scentStyles[product.code]||["classic","❦"];
 return <div className={"scent-concept scent-"+theme}><span className="scent-motif" aria-hidden="true">{motif}</span><Bottle index={product.i||0} label={product.name}/><span className="scent-concept-label">ILLUSTRATIVE BOTTLE CONCEPT</span></div>;
}

function CollectionVisual({variant,photoCodes}){
 const has=(code)=>photoCodes.includes(code);
 const photo=(code,label)=>has(code)?<img src={"/products/"+code+".webp"} alt={label} loading="lazy" decoding="async"/>:null;
 if(variant==="classic")return <div className="collection-visual collection-classic" role="img" aria-label="Illustrative classic attar collection featuring three golden-capped glass bottles">
  <div className="classic-vials">{["SV-001","SV-002","SV-010"].map((code,i)=><div className={"classic-vial classic-vial-"+i} key={code}>{photo(code,"Classic attar bottle concept")||<span className="vial-fallback">❦</span>}</div>)}</div><span className="collection-watermark">CLASSIC</span>
 </div>;
 if(variant==="heritage")return <div className="collection-visual collection-heritage" role="img" aria-label="Illustrative carved wooden presentation case with an attar bottle">
  <div className="wooden-case"><div className="wooden-arch">❦</div><span>SUGANDH<br/>VIRASAT</span></div><div className="heritage-vial">{photo("SV-003","Mitti Ki Khushboo attar concept")||<span className="vial-fallback">❦</span>}</div>
 </div>;
 if(variant==="royal")return <div className="collection-visual collection-royal">{photo("SV-006","Oud-e-Sultan ornamental amber attar concept")||<span className="vial-fallback">❦</span>}<span className="royal-gilt">ROYAL SIGNATURE</span></div>;
 return <div className="collection-visual collection-gift" role="img" aria-label="Illustrative gift presentation case containing five attar fragrance bottles">
 <div className="gift-lid"><span>❦</span><strong>SUGANDH VIRASAT</strong><small>HERITAGE FRAGRANCES</small></div><div className="gift-tray">{["SV-001","SV-002","SV-003","SV-006","SV-009"].map(code=><div className="gift-vial" key={code}>{photo(code,code+" gift bottle concept")||<span className="vial-fallback">❦</span>}</div>)}</div>
 </div>;
}
function EnquiryForm({items=[],onSuccess}){const [state,setState]=useState({busy:false,error:"",success:""});async function submit(e){e.preventDefault();const form=e.currentTarget;const data=new FormData(form);const name=String(data.get("name")||"").trim(),message=String(data.get("message")||"").trim(),phone=String(data.get("phone")||"").trim(),type=String(data.get("type")||"Retail");if(!name||message.length<5){setState({busy:false,error:"Please enter your name and a message of at least 5 characters.",success:""});return}setState({busy:true,error:"",success:""});try{const response=await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,phone,type,message,items,website:data.get("website")})});const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||"Unable to send enquiry");form.reset();setState({busy:false,error:"",success:"Thank you. Your enquiry has been received."});onSuccess?.()}catch(err){setState({busy:false,error:err.message||"We couldn't send your enquiry. Please try again or use WhatsApp.",success:""})}}
return <form className="enquiry-form" onSubmit={submit}><div className="form-columns"><label>Your name <span>*</span><input name="name" autoComplete="name" placeholder="Full name" maxLength={100} required/></label><label>WhatsApp number <small>(optional)</small><input type="tel" name="phone" autoComplete="tel" inputMode="tel" placeholder="+91 98765 43210" maxLength={24}/></label></div><label>Enquiry type<select name="type"><option>Retail</option><option>Wholesale</option><option>Gifting</option></select></label><label>Your message <span>*</span><textarea name="message" minLength={5} maxLength={1000} placeholder="Tell us which fragrances or bottle sizes interest you..." required/></label><label className="hidden-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label><button className="btn submit-btn" type="submit" disabled={state.busy}>{state.busy?"Sending enquiry…":"Send enquiry"} <span aria-hidden="true">↗</span></button>{state.error&&<p className="form-error" role="alert">{state.error}</p>}{state.success&&<p className="form-success" role="status">{state.success}</p>}<small>We use your details only to respond to your enquiry. Enquiries are free to submit. No online payment is collected.</small></form>}
function ProductDeliveryCheck({subtotal}){
 const request=useRef(0);
 const [pin,setPin]=useState(getPin),[result,setResult]=useState(null),[pending,setPending]=useState(false);
 useEffect(()=>{request.current++;setPending(false);setResult(null)},[subtotal,pin]);
 async function check(e){
  e.preventDefault();
  if(!/^[0-9]{6}$/.test(pin)){setResult({error:"Enter a valid six-digit PIN code"});return}
  const id=++request.current;setPending(true);setResult(null);
  try{
   const response=await fetch("/api/shipping/check?pincode="+encodeURIComponent(pin)+"&subtotal="+encodeURIComponent(subtotal),{cache:"no-store"});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||"Could not check delivery");
   if(id===request.current)setResult(data);
  }catch(e){if(id===request.current)setResult({error:e.message||"Delivery check unavailable"})}
  finally{if(id===request.current)setPending(false)}
 }
 return <form className="sv-product-delivery" onSubmit={check}><label htmlFor="sv-product-delivery-pin">Check delivery to your PIN code</label><div><input id="sv-product-delivery-pin" inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={pin} placeholder="6-digit PIN" onChange={e=>{keepPin(e.target.value.replace(/[^0-9]/g,"").slice(0,6));setPin(e.target.value.replace(/[^0-9]/g,"").slice(0,6));setResult(null)}}/><button type="submit" className="outline" disabled={pending||pin.length!==6}>{pending?"Checking…":"Check"}</button></div>{result&&<p role="status" className={result.available?"sv-delivery-success":"sv-delivery-unavailable"}>{result.error||(!result.available?"Delivery is not available for this PIN code.":"Delivery available. "+(result.shipping===0?"No shipping charge.":"Shipping: "+currency(result.shipping)+".") )} {deliveryTiming(result)}</p>}</form>
}
function ShareProduct({code}){
 const [message,setMessage]=useState("");
 const url=location.origin+productPath(code);
 async function copy(){
  try{await navigator.clipboard.writeText(url);setMessage("Link copied")}
  catch{document.getElementById("sv-product-share-url").select();setMessage("Link selected. Copy it to share.")}
 }
 return <div className="sv-product-share"><label htmlFor="sv-product-share-url">Share this product</label><input id="sv-product-share-url" readOnly value={url} onFocus={e=>e.target.select()}/><button type="button" className="outline" onClick={copy}>Copy link</button><span role="status">{message}</span></div>
}
function App(){
const [route,setRoute]=useState(()=>readRoute(location));
const page=route.page;
const [productQty,setProductQty]=useState(1);
const customerMenuRef=useRef(null);
const [photoCodes,setPhotoCodes]=useState([]);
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
useEffect(()=>{let live=true;fetch("/api/storefront/business",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{if(live&&d?.categories)setBusinessInfo(d)}).catch(()=>{});return()=>{live=false}},[]);

const [storeConfig,setStoreConfig]=useState(null),[storeConfigState,setStoreConfigState]=useState("loading"),[catalogueAttempt,setCatalogueAttempt]=useState(0);
const [products,setProducts]=useState([]),[catalogueState,setCatalogueState]=useState("loading"),[category,setCategory]=useState("All"),[search,setSearch]=useState(""),[size,setSize]=useState("6 ml"),[bag,setBag]=useState([]),[cart,setCart]=useState(()=>{try{return validateCart(JSON.parse(sessionStorage.getItem("sv_cart")||"[]"))}catch{return []}}),[menu,setMenu]=useState(false);
useEffect(()=>{
 if(page==="admin")return;
 const controller=new AbortController();
 let pending=false;
 async function refresh(){
  if(pending||document.hidden)return;
  pending=true;
  try{
   const response=await fetch("/api/storefront/content",{cache:"no-store",signal:controller.signal});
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
useEffect(()=>{const dismiss=(event)=>{if(event.key==="Escape"){if(customerMenuRef.current?.open){customerMenuRef.current.open=false;customerMenuRef.current.querySelector("summary")?.focus()}}else if(!customerMenuRef.current?.contains(event.target)&&customerMenuRef.current?.open){customerMenuRef.current.open=false}};document.addEventListener("pointerdown",dismiss);document.addEventListener("keydown",dismiss);return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",dismiss)}},[]);
const selected=page==="product"?products.find(p=>p.code===route.code):null;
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
 setSize(sellableSizes(selected)[0]||selected.sizes?.[0]||"");
 setProductQty(1);
 document.getElementById("product-title")?.focus({preventScroll:true});
},[selected?.code]);
useEffect(()=>{updateHead(pageMeta(page,selected,catalogueState))},[page,selected,catalogueState]);
useEffect(()=>{
 function close(e){
  if(e.key==="Escape"||e.type==="pointerdown"&&!e.target.closest(".site-header")){
   setMenu(false);
   document.querySelectorAll("#public-nav details[open]").forEach(d=>d.open=false);
  }
 }
 document.addEventListener("keydown",close);
 document.addEventListener("pointerdown",close);
 return()=>{document.removeEventListener("keydown",close);document.removeEventListener("pointerdown",close)};
},[]);
useEffect(()=>{let active=true;fetch("/products/manifest.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Missing photos");return r.json()}).then(j=>{if(active&&j?.version===1&&Array.isArray(j.codes))setPhotoCodes(j.codes.filter(code=>/^SV-(?:00[1-9]|01[0-9]|020)$/.test(code)))}).catch(()=>{});return()=>{active=false}},[]);
useEffect(()=>{let active=true;setCatalogueState(previous=>previous==="ready"?"ready":"loading");fetch("/api/products",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()}).then(json=>{if(active&&Array.isArray(json.items)){setProducts(json.items.map((p,i)=>({...p,imageUrl:p.imageUrl||p.gallery?.[0]||"",notes:productNotes(p),i})));setCatalogueState("ready")}else if(active){setCatalogueState("offline")}}).catch(()=>{if(active)setCatalogueState(previous=>previous==="ready"?"ready":"offline")});return()=>{active=false}},[catalogueAttempt]);
useEffect(()=>{let alive=true;fetch("/api/storefront-config").then(r=>{if(!r.ok)throw Error("Unavailable");return r.json()}).then(data=>{if(alive){setStoreConfig(data);setStoreConfigState("ready")}}).catch(()=>{if(alive)setStoreConfigState("offline")});return()=>{alive=false}},[]);
useEffect(()=>{let active=true;fetch("/api/storefront/bestsellers",{cache:"no-store"}).then(r=>r.ok?r.json():{codes:[]}).then(data=>{if(active)setBestSellerCodes(Array.isArray(data.codes)?data.codes:[])}).catch(()=>{});return()=>{active=false}},[]);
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
const heroProduct=orderableProducts.find(p=>Boolean(p.imageUrl))||orderableProducts[0];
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
const listed=selected&&bag.some(item=>item.code===selected.code&&item.size===size);
function enquire(){
 setBag(old=>addSelection(old,selected,size));
 setEnquirySent(false);

 location.hash="enquiry";
}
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
}}>Skip to main content</button>{homeContent.announcement.enabled&&homeContent.announcement.text&&<div className="top" role="status">{homeContent.announcement.text}</div>}<header className={"site-header"+(compact?" scrolled":"")}><a className="brand" href="#home"><span aria-hidden="true" className="brand-icon">❦</span><span>SUGANDH VIRASAT<small>सुगंध विरासत · HERITAGE FRAGRANCES</small></span></a><button className="mobile menu-trigger" type="button" aria-expanded={menu} aria-controls="public-nav" onClick={()=>setMenu(!menu)}><Icon name={menu?"close":"menu"}/>{menu?"Close":"Menu"}</button><Search products={products} query={search} setQuery={setSearch} choose={p=>{setMenu(false);choose(p)}} submit={()=>{resetCatalogueFilters();setSearch(search.trim());setMenu(false);location.hash="shop";window.scrollTo(0,0)}}/><div className="sv-header-shortcuts"><a href="#wishlist" aria-label={"Wishlist, "+wishlist.length+" saved products"} title="Wishlist"><Icon name="heart"/> <span>{wishlist.length}</span></a><a href="#cart" aria-label={"Shopping bag, "+cartUnits(cart)+" units"} title="Shopping bag"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg><span>{cartUnits(cart)}</span></a></div><nav id="public-nav" className={menu?"open":""} aria-label="Main navigation" onClick={e=>{
 const details=e.target.closest("details");
 e.currentTarget.querySelectorAll("details[open]").forEach(d=>{if(d!==details||e.target.closest("a"))d.open=false});
 if(e.target.closest("a"))setMenu(false);
}}>{[["home","Home"],["shop","Shop"],["categories","Categories"],["gallery","Collections"],["about","Our Story"]].map(([key,label])=>key==="categories"?<Categories key={key} open={shopFamily} categories={categoriesWithProducts.filter(c=>c.count>0).map(c=>c.name)}/>:<a key={key} onClick={key==="shop"?resetCatalogueFilters:undefined} href={"#"+key} aria-current={page===key?"page":undefined} className={page===key?"active":""}>{label}</a>)}<Support/><details ref={customerMenuRef} className={"sv-customer-nav "+(["account","my-orders","wishlist","track-order"].includes(page)?"sv-customer-nav-current":"")}><summary aria-label="Customer menu"><Icon name="user"/>My Account<Icon name="down"/></summary><div className="sv-customer-menu" aria-label="Customer pages"><a href="#account" className={page==="account"?"active":""}>Account dashboard</a><a href="#my-orders" className={page==="my-orders"?"active":""}>My orders</a><a href="#wishlist" className={page==="wishlist"?"active":""}>Wishlist <span>{wishlist.length}</span></a><a href="#track-order" className={page==="track-order"?"active":""}>Track order</a></div></details></nav></header></>}
<main id="sv-main" tabIndex={-1}>
<RouteBoundary key={page}><React.Suspense fallback={<p role="status" className="section-block">Loading page…</p>}>
{["shipping-policy","return-policy","privacy-policy"].includes(page)&&<section className="section-block sv-public-policy"><div className="page-heading"><p className="eyebrow">CUSTOMER INFORMATION</p><h1>{page==="shipping-policy"?"Shipping & Delivery":page==="return-policy"?"Returns & Cancellations":"Privacy"} <em>Policy</em></h1></div><article>{policy&&!isPlaceholder(policy)?<p>{policy}</p>:<p>{storeConfigState==="loading"?"Loading policy details…":storeConfigState==="offline"?"Policy details are temporarily unavailable. Please contact us for current terms.":"This policy has not yet been published."}</p>}{(!policy||isPlaceholder(policy))&&storeConfigState!=="loading"&&<p>{page==="shipping-policy"?"Check your PIN on the product page for delivery coverage and charges. Contact us for dispatch timing.":page==="return-policy"?"Before ordering, ask us about cancellation deadlines, return eligibility and refunds.":"Contact us about how your information is used before sharing personal details."}</p>}</article><a className="outline" href="#contact">Contact us ↗</a></section>}
{page==="admin"&&<Admin/>}
{page==="track-order"&&<OrderTracking/>}
{page==="my-orders"&&<MyOrders/>}
{page==="account"&&<CustomerAccount/>}
{page==="wishlist"&&<section className="section-block collection-page"><div className="page-heading"><p className="eyebrow">YOUR SAVED SCENTS</p><h1>Saved <em>products.</em></h1><p>Saved on this device. Sign in to optionally sync your wishlist across devices. Product availability and prices are refreshed from the catalogue.</p></div>{savedProducts.length?<div className="sv-tile-grid">{savedProducts.map(card)}</div>:<div className="empty-feature"><h2>No saved products yet</h2><p>Save favourites while exploring our collection. Unavailable or removed fragrances are automatically omitted.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>}</section>}
{page==="cart"&&<CartCheckout cart={cart} products={products} onChange={setCart} onCompleted={()=>setCart([])}/>}
{page==="home"&&<>
{activeBanners.length?<Campaign items={activeBanners} resetShop={resetCatalogueFilters}/>:
<section className="hero sv-retail-hero"><div className="hero-copy"><p className="eyebrow"><span className="accent-line"/> SUGANDH VIRASAT · INDIAN AROMATICS</p><h1>Find your next<br/><em>signature scent.</em></h1><p className="hero-lead">Discover Indian attars, rose water and incense. Choose your favourite and pay on delivery.</p><div className="hero-actions"><a className="btn" href="#shop" onClick={resetCatalogueFilters}>Shop all products <span aria-hidden="true">↗</span></a><a className="text-link" href="#shop" onClick={()=>{resetCatalogueFilters();setCodOnly(true)}}>Shop available now <span aria-hidden="true">↗</span></a></div><div className="hero-foot"><span>✓ &nbsp; Prices shown before ordering</span><span>✓ &nbsp; Verified-account checkout</span><span>✓ &nbsp; Cash on Delivery</span></div></div><div className="hero-visual">{heroProduct?<div className="sv-hero-live-product"><div className="sv-hero-live-photo"><ProductVisual priority product={heroProduct} photoCodes={photoCodes}/></div><div className="sv-hero-live-details"><span className="eyebrow">AVAILABLE TO ORDER · {heroProduct.category}</span><h2>{heroProduct.name}</h2><p>From {currency(visibleStartingPrice(heroProduct))}</p><button className="btn" type="button" onClick={()=>choose(heroProduct)}>Shop now</button></div></div>:<div className="home-monogram" aria-hidden="true">सुगंध विरासत</div>}</div></section>}
<section className="sv-retail-assurance" aria-label="How your order works"><div><span aria-hidden="true"><Icon name="heart"/></span><strong>Discover your favourites</strong><small>Browse categories and select a pack</small></div><div><span aria-hidden="true"><Icon name="bag"/></span><strong>See your total</strong><small>Live price, quantity and delivery check</small></div><div><span aria-hidden="true"><Icon name="user"/></span><strong>Sign in to place an order</strong><small>Verified account and COD checkout</small></div><div><span aria-hidden="true"><Icon name="search"/></span><strong>Track your order</strong><small>Follow order status after purchase</small></div></section>
<section className="section-block sv-retail-categories"><div className="section-intro"><div><p className="eyebrow">SHOP BY CATEGORY</p><h2>Explore <em>the collection.</em></h2></div><a className="text-link" href="#shop" onClick={resetCatalogueFilters}>Browse everything ↗</a></div><div className="sv-retail-category-grid" aria-busy={loadingCatalogue}>{loadingCatalogue?Array.from({length:8},(_,i)=><div className="sv-category-skeleton" key={i} aria-hidden="true"><span/><span/><span/></div>):categoriesWithProducts.filter(c=>c.count>0&&c.display?.enabled!==false).map(item=><button type="button" className="sv-retail-category" key={item.name} onClick={()=>shopFamily(item.name)}>{(()=>{const photo=item.display?.imageUrl||products.find(p=>p.category===item.name&&p.imageUrl?.startsWith("https://"))?.imageUrl;return photo?<><img className="sv-retail-category-photo" src={photo} alt={item.name+" category product photograph"} loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none";if(e.currentTarget.nextElementSibling)e.currentTarget.nextElementSibling.style.display="inline-block"}}/><span className="sv-retail-category-symbol" style={{display:"none"}} aria-hidden="true"><Icon name="leaf"/></span></>:<span className="sv-retail-category-symbol" aria-hidden="true"><Icon name="leaf"/></span>})()}<strong>{item.name}</strong><small>{item.sub}</small><span className="sv-retail-category-count">{item.count} {item.count===1?"product":"products"} <span aria-hidden="true">↗</span></span></button>)}</div></section>
{actualBestSellers.length>0&&<section className="section-block sv-verified-bestsellers"><div className="section-intro"><div><p className="eyebrow">FROM DELIVERED ORDERS</p><h2>Customer <em>favourites.</em></h2><p>Our most popular picks, based on delivered orders.</p></div></div><div className="sv-tile-grid">{actualBestSellers.slice(0,5).map(card)}</div></section>}
{(orderableFeatured.length>0||!orderableProducts.length)&&<section className="section-block sv-retail-ready-section"><div className="section-intro"><div><p className="eyebrow">AVAILABLE FOR COD</p><h2>Ready to <em>order.</em></h2><p>Choose your pack and pay when it arrives.</p></div><a href="#shop" className="text-link" onClick={()=>{resetCatalogueFilters();setCodOnly(true)}}>See all available products ↗</a></div>{loadingCatalogue?<div className="grid sv-skeleton-grid" role="status" aria-label="Loading available products">{Array.from({length:5},(_,i)=><div className="sv-product-skeleton" key={i}><div/><span/><span/><span/></div>)}</div>:offlineCatalogue?<div className="sv-retail-stock-empty" role="status"><h3>Products are temporarily unavailable</h3><p>We could not reach the catalogue. Please try again.</p><button className="outline" type="button" onClick={()=>setCatalogueAttempt(n=>n+1)}>Retry loading products ↻</button></div>:orderableFeatured.length?<div className="sv-tile-grid">{orderableFeatured.map(card)}</div>:<div className="sv-retail-stock-empty"><h3>Our orderable range is being prepared</h3><p>Feel free to explore the complete catalogue. Individual products become available to order once their prices and stock are confirmed.</p><a className="outline" href="#shop">Explore catalogue ↗</a></div>}</section>}
{newArrivals.length>0&&<section className="section-block sv-new-arrivals"><div className="section-intro"><div><p className="eyebrow">RECENTLY ADDED</p><h2>New <em>arrivals.</em></h2></div></div><div className="sv-tile-grid">{newArrivals.map(card)}</div></section>}
{recentlyViewed.length>0&&<section className="section-block sv-home-recent"><div className="section-intro"><div><p className="eyebrow">YOUR BROWSING</p><h2>Recently <em>viewed.</em></h2></div><button type="button" className="outline" onClick={clearRecent}>Clear history</button></div><div className="sv-recent-horizontal" aria-label="Recently viewed products">{recentlyViewed.map(p=><button className="sv-recent-mini" type="button" key={p.code} onClick={()=>choose(p)}><span className="sv-recent-mini-photo"><ProductVisual product={p} photoCodes={photoCodes}/></span><span className="sv-recent-mini-info"><small>{p.category}</small><strong>{p.name}</strong><span>{startingPrice(p)!==null?currency(startingPrice(p)):"Explore details"}</span></span></button>)}</div></section>}
<ReviewHighlights/>
<section className="sv-retail-editorial"><div><p className="eyebrow">THE ART OF ATTAR</p><h2>The fragrances of <em>Kannauj.</em></h2><p>In Kannauj, Uttar Pradesh, traditional perfume making lives alongside modern fragrance research. Explore the city’s <a href="https://kannauj.nic.in/tourist-place/ffdc/" target="_blank" rel="noopener noreferrer">Fragrance &amp; Flavour Development Centre</a> to learn about this craft.</p><a href="#about" className="text-link">Our story ↗</a></div><div className="sv-retail-editorial-art"><span aria-hidden="true">❦</span><strong>सुगंध विरासत</strong><small>Indian aromatic heritage</small></div></section>
<section className="section-block sv-retail-help"><div className="section-intro"><div><p className="eyebrow">HELP & ORDER INFORMATION</p><h2>Shopping made <em>clear.</em></h2></div><a className="text-link" href="#contact">Need assistance? ↗</a></div><div className="sv-retail-faq"><details><summary>Do I need an account to shop?</summary><p>You can browse the catalogue and save a shopping bag without signing in. A verified customer account is required to place a Cash on Delivery order.</p></details><details><summary>How do I know whether delivery is available?</summary><p>Enter your delivery PIN code during checkout. The store checks delivery coverage and shipping charges before allowing you to place the order.</p><a href="#shipping-policy">Read shipping information ↗</a></details><details><summary>Can I pay online?</summary><p>Currently orders are placed using Cash on Delivery only. We do not collect online payment at checkout.</p></details><details><summary>How do I find my order?</summary><p>Signed-in orders appear in My Account. You can also track an order using its reference and the phone number provided at checkout.</p><a href="#track-order">Track an order ↗</a></details></div><div className="sv-retail-policy-links"><a href="#shipping-policy">Shipping policy ↗</a><a href="#return-policy">Returns policy ↗</a><a href="#privacy-policy">Privacy policy ↗</a><a href="#contact">Contact us ↗</a></div></section>
</>}
{page==="shop"&&<section className="section-block collection-page"><div className="page-heading"><p className="eyebrow">THE AROMATIC COLLECTION</p><h1>Discover your <em>signature.</em></h1><p>Choose an attar, rose water or incense product, select a pack size and add available items to your bag.</p></div><div className="collection-tools"><div className="filter-pills" role="group" aria-label="Filter by product category">{families.map(f=><button type="button" key={f} className={category===f?"active":""} aria-pressed={category===f} onClick={()=>setCategory(f)}>{f}</button>)}</div><label className="search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} type="search" placeholder="Search products" aria-label="Search products"/></label><label className="catalogue-sort">Sort by <select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="default">Catalogue order</option><option value="featured">Featured first</option><option value="name">Name A–Z</option><option value="price-asc">Price: Low to high</option><option value="price-desc">Price: High to low</option></select></label><label className="catalogue-cod-filter"><input type="checkbox" checked={codOnly} onChange={e=>setCodOnly(e.target.checked)}/> Available for COD</label><div className="sv-price-range" role="group" aria-label="Starting price range"><label>From ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} placeholder="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/></label><label>To ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} placeholder="Any" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></label></div></div>{invalidRange&&<p className="form-error" role="alert">Enter prices between ₹0 and ₹10,000,000 with the maximum at least as high as the minimum.</p>}<div className="sv-catalogue-results"><p className="result-count" aria-live="polite">{loadingCatalogue?"Loading products…":offlineCatalogue?"The product catalogue is temporarily unavailable. Please try again shortly.":`${filtered.length} ${filtered.length===1?"product":"products"} found`}</p>{filtersActive&&<button type="button" className="sv-reset-catalogue" onClick={resetCatalogueFilters} aria-label="Reset catalogue filters">Clear all filters ✕</button>}</div>{loadingCatalogue?<div className="grid sv-skeleton-grid" aria-label="Loading products" role="status">{Array.from({length:8},(_,i)=><div className="sv-product-skeleton" key={i}><div/><span/><span/><span/></div>)}</div>:invalidRange?null:filtered.length?<div className="sv-tile-grid">{filtered.map(card)}</div>:<div className="empty-feature"><h2>{loadingCatalogue?"Loading products":offlineCatalogue?"Unable to load the catalogue":"No matching products"}</h2><p>{loadingCatalogue?"The latest products will appear here.":offlineCatalogue?"The server may be starting after inactivity. Retry loading, or contact us on WhatsApp.":"Try another product name or category."}</p>{offlineCatalogue&&<button className="btn" type="button" onClick={()=>setCatalogueAttempt(v=>v+1)}>Retry loading products ↻</button>}{!loadingCatalogue&&!offlineCatalogue&&<button className="outline" onClick={resetCatalogueFilters}>Clear filters</button>}</div>}</section>}
{page==="shop"&&recentlyViewed.length>0&&<section className="section-block sv-recent-section"><div className="section-intro"><div><p className="eyebrow">WELCOME BACK</p><h2>Recently <em>viewed.</em></h2></div><button type="button" className="outline" onClick={clearRecent}>Clear history</button></div><p className="sv-recent-note">Your browsing history is saved only in this browser.</p><div className="sv-recent-horizontal" aria-label="Recently viewed products">{recentlyViewed.map(p=><button className="sv-recent-mini" type="button" key={p.code} onClick={()=>choose(p)}><span className="sv-recent-mini-photo"><ProductVisual product={p} photoCodes={photoCodes}/></span><span className="sv-recent-mini-info"><small>{p.category}</small><strong>{p.name}</strong><span>{startingPrice(p)!==null?currency(startingPrice(p)):"Explore details"}</span></span></button>)}</div></section>}
{page==="gallery"&&<section className="section-block"><div className="page-heading"><p className="eyebrow">INSPIRED PRESENTATION</p><h1>Our <em>collections.</em></h1><p>A visual exploration of packaging directions. These are illustrative concepts; final products may differ.</p></div><div className="collection-gallery">{[["Classic Collection","Clear glass and gold botanical detailing","classic"],["Heritage Collection","Carved wooden presentation box concept","heritage"],["Royal Signature","Ornamental amber glass and gold cap concept","royal"],["Luxury Gift Collection","Decorative multi-bottle gift box concept","gift"]].map(([name,description,variant])=><article className="gallery-card collection-card" key={name}><div className="gallery-media"><CollectionVisual variant={variant} photoCodes={photoCodes}/><span className="gallery-photo-label">ILLUSTRATIVE CONCEPT</span></div><div><small>PACKAGING CONCEPT</small><h2>{name}</h2><p>{description}</p><a href={wa("Hello, I would like to enquire about "+name)} target="_blank" rel="noopener noreferrer">Enquire about this collection ↗</a></div></article>)}</div></section>}
{page==="about"&&<><section className="about-hero"><p className="eyebrow">THE STORY OF SUGANDH VIRASAT</p><h1>Rooted in tradition.<br/><em>Made to be remembered.</em></h1><p>“Sugandh” means fragrance, and “Virasat” means heritage. Together they express our inspiration: the enduring place of scent in Indian traditions.</p></section><section className="section-block two-column"><div><p className="eyebrow">OUR APPROACH</p><h2>Tradition meets <em>discovery.</em></h2></div><div><p>Our range is organised around fragrance personalities — the freshness of florals, grounding earth, comforting woods, delicate musks and expressive spices.</p><p>Browse our catalogue, explore different bottle sizes and reach out directly for personal, gifting or wholesale enquiries.</p><a className="btn" href="#shop">Discover fragrances ↗</a></div></section></>}
{page==="contact"&&<section className="section-block contact-page"><div className="contact-intro"><p className="eyebrow">WE'D LOVE TO HEAR FROM YOU</p><h1>Begin a <em>conversation.</em></h1><p>Whether you're exploring a fragrance, planning a gift, or enquiring about wholesale quantities, tell us what you have in mind.</p><div className="contact-method"><span>WHATSAPP & PHONE</span><a href={tel}>{phone}</a></div><div className="contact-method"><span>EMAIL</span><a href={"mailto:"+email}>{email}</a></div><a className="outline" href={wa("Hello, I would like to enquire about Sugandh Virasat fragrances.")} target="_blank" rel="noopener noreferrer">Continue on WhatsApp ↗</a></div><div className="contact-card"><h2>Send an enquiry</h2><p>We’ll respond to your fragrance questions.</p><EnquiryForm/></div></section>}
{page==="enquiry"&&<section className="section-block enquiry-page"><div className="page-heading"><p className="eyebrow">PRODUCT ENQUIRIES</p><h1>Enquiry <em>list.</em></h1><p>Contact us about products or wholesale enquiries. Shopping bag orders require verified sign-in.</p></div>{enquirySent?<div className="enquiry-confirmation" role="status"><span className="confirm-icon" aria-hidden="true">✓</span><h2>Thank you for your enquiry.</h2><p>We have received your selected fragrances and will get back to you. You can continue exploring the collection.</p><a className="btn" href="#shop" onClick={()=>setEnquirySent(false)}>Explore more fragrances ↗</a></div>:bag.length?<div className="enquiry-layout"><div className="enquiry-selections"><h2>Selected fragrances <span>({bag.length})</span></h2>{bag.length>=20&&<p role="status">Maximum 20 selections per enquiry. Remove an item to add another.</p>}{bag.map((item,i)=><div className="line" key={i}><div><strong>{item.name}</strong><small>{item.size}</small></div><button className="outline" type="button" onClick={()=>{setEnquirySent(false);setBag(old=>old.filter((_,n)=>n!==i))}}>Remove</button></div>)}<a className="outline" href="#shop">+ Browse more fragrances</a><a className="text-link" href={wa("Hello, I would like details for:\n"+bag.map(b=>b.name+" — "+b.size).join("\n"))} target="_blank" rel="noopener noreferrer">Send list on WhatsApp ↗</a></div><div className="contact-card"><h2>Submit your enquiry</h2><p>Your selected fragrances will be included automatically.</p><EnquiryForm items={bag} onSuccess={()=>{setBag([]);setEnquirySent(true)}}/></div></div>:<div className="empty-feature"><h2>Your list is empty</h2><p>Explore our fragrances and add the ones you'd like to ask about.</p><a className="btn" href="#shop">Explore fragrances ↗</a></div>}</section>}
{page==="product"&&<section className="sv-detail">
 <nav aria-label="Breadcrumb"><a href="#home">Home</a> / <a href="#shop">Shop</a>{selected&&<> / <span>{selected.name}</span></>}</nav>
 {selected?<article className="detail-layout"><Photos concept={photoCodes.includes(selected.code)?"/products/"+selected.code+".webp":null} key={selected.code} product={selected}><ProductVisual product={selected} photoCodes={photoCodes}/></Photos><div className="modal-info"><small>{selected.category} · {selected.code}</small><h1 tabIndex={-1} id="product-title">{selected.name}</h1><p>{selected.notes||"Explore the available pack sizes and details for this product."}</p><fieldset className="sv-pack-picker"><legend>Choose pack / bottle size</legend>{(selected.sizes||[]).map(s=><button key={s} type="button" className={size===s?"is-active":""} aria-pressed={size===s} onClick={()=>{setSize(s);setProductQty(1)}}>{s}</button>)}</fieldset>{publicPrice(selected,size)!==null&&<p className="modal-price">{currency(publicPrice(selected,size))} <small>for {size}{rate&&" · "+currency(rate.value)+" per "+rate.unit}</small></p>}
{best&&<p className="sv-best-pack">Lowest price per {best.unit} · {best.size} at {currency(best.value)} per {best.unit}</p>}{publicPrice(selected,size)===null&&<p className="sv-price-unavailable" role="status">Price not yet available. This item cannot be ordered online until pricing is enabled.</p>}{publicPrice(selected,size)!==null&&<>{selected.trackInventory===true&&selected.availability?.[size]===true?<><div className="sv-product-quantity"><span id="sv-product-qty-label">Quantity</span><div className="sv-quantity-stepper" role="group" aria-labelledby="sv-product-qty-label"><button type="button" aria-label="Decrease product quantity" disabled={productQty<=1||modalRemaining<1} onClick={()=>setProductQty(q=>Math.max(1,q-1))}>−</button><output aria-live="polite">{Math.min(productQty,Math.max(1,modalRemaining))}</output><button type="button" aria-label="Increase product quantity" disabled={productQty>=modalRemaining} onClick={()=>setProductQty(q=>Math.min(modalRemaining,q+1))}>+</button></div></div>{modalRemaining>0?<><p className="sv-product-total">Total: <strong>{currency(publicPrice(selected,size)*Math.min(productQty,modalRemaining))}</strong></p><div className="sv-product-purchase-actions"><button className="outline" type="button" onClick={()=>addToCart(false)} disabled={productQty>modalRemaining}>Add {Math.min(productQty,modalRemaining)} to bag +</button><button className="btn" type="button" onClick={()=>addToCart(true)} disabled={productQty>modalRemaining}>Buy now ↗</button></div>{existingModalLine&&<p className="sv-product-bag-notice" role="status">{existingModalLine.quantity} in your shopping bag · <a href="#cart">View bag</a></p>}</>:<p className="form-error" role="status">No additional units can be added. Review your shopping bag or available stock.</p>}</>:<p className="form-error" role="status">This size is currently unavailable for online COD checkout.</p>}</>}<button className="outline" type="button" aria-pressed={wishlist.includes(selected.code)} onClick={()=>setWishlist(current=>toggleWishlist(current,selected.code))}>{wishlist.includes(selected.code)?"♥ Remove from wishlist":"♡ Save to wishlist"}</button><Details product={selected}/><ProductDeliveryCheck key={selected.code+"|"+size} subtotal={(publicPrice(selected,size)??0)*productQty}/><ShareProduct key={selected.code} code={selected.code}/>{products.some(p=>p.category===selected.category&&p.code!==selected.code)&&<div className="sv-related-products"><h3>More in {selected.category}</h3><div>{products.filter(p=>p.category===selected.category&&p.code!==selected.code).slice(0,3).map(p=><button type="button" key={p.code} onClick={()=>choose(p)}><strong>{p.name}</strong><small>{startingPrice(p)!==null?`From ${currency(startingPrice(p))}`:"View details"} ↗</small></button>)}</div></div>}<ProductReviews key={selected.code} code={selected.code}/><button className="outline" type="button" onClick={enquire} disabled={!listed&&bag.length>=20}>{listed?"View enquiry list":bag.length>=20?"Enquiry limit reached (20)":"Add to enquiry list"}</button><div className="sv-product-help-links"><p><strong>Checkout information</strong> · COD only. Sign in before ordering. Delivery availability and charges are checked at checkout.</p><a href="#shipping-policy">Shipping</a><a href="#return-policy">Returns</a><a href="#contact">Ask a general question</a></div></div></article>:
 <div className="empty-feature" role="status"><h1>{loadingCatalogue?"Loading product…":offlineCatalogue?"Unable to load product":"Product unavailable"}</h1>
 {offlineCatalogue&&<button className="outline" onClick={()=>setCatalogueAttempt(v=>v+1)}>Try again</button>} <a href="#shop" className="btn">Browse the shop</a></div>}
</section>}
</React.Suspense></RouteBoundary></main>
{page!=="admin"&&<nav className="sv-mobile-bottom-nav" aria-label="Mobile shopping shortcuts"><a href="#home" aria-current={page==="home"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="home"/></span><span>Home</span></a><a href="#shop" onClick={resetCatalogueFilters} aria-current={page==="shop"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="shop"/></span><span>Shop</span></a><a href="#wishlist" aria-current={page==="wishlist"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="heart"/></span><span>Saved</span>{wishlist.length>0&&<small>{wishlist.length}</small>}</a><a href="#cart" aria-current={page==="cart"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="bag"/></span><span>Bag</span>{cart.length>0&&<small>{cart.reduce((n,line)=>n+line.quantity,0)}</small>}</a><a href="#account" aria-current={page==="account"?"page":undefined}><span className="sv-tab-icon" aria-hidden="true"><Icon name="user"/></span><span>Account</span></a></nav>}
{page!=="admin"&&<footer className="public-footer"><div className="footer-top"><div><a className="brand footer-brand" href="#home"><span className="brand-icon">❦</span><span>SUGANDH VIRASAT<small>सुगंध विरासत</small></span></a><p>Explore Indian attars, Gulab Jal and incense. Verified-account Cash on Delivery ordering, subject to available stock and PIN code coverage.</p></div><div><h3>EXPLORE</h3><a href="#shop" onClick={resetCatalogueFilters}>Shop all products</a><a href="#wishlist">My wishlist</a><a href="#my-orders">My orders</a><a href="#account">My account</a><a href="#gallery">Our collections</a><a href="#about">Our story</a><a href="#shipping-policy">Shipping policy</a><a href="#return-policy">Returns policy</a><a href="#privacy-policy">Privacy policy</a><a href="#track-order">Track your order</a></div><div><h3>CUSTOMER SUPPORT</h3><a href="#contact">Contact us</a><a href="#track-order">Track an order</a><a href="#shipping-policy">Delivery coverage and shipping</a><a href="#return-policy">Returns and cancellations</a><a href={tel}>{phone}</a><a href={"mailto:"+email}>{email}</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Sugandh Virasat</span><span>Illustrative mockups; actual products and packaging may differ.</span><a href="#home">Back to top ↑</a></div></footer>}

</div>}
createRoot(document.getElementById("root")).render(<App/>);
