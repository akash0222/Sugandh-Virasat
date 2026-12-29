import {whatsappNumber} from "../api/enquiry-contact.js";
import {firstPage,usePages} from "./AdminPages.jsx";
import "./secondary-pages.css";
import LaunchChecks from "./LaunchChecks.jsx";
import FieldReport,{CheckoutReport} from "./FieldReport.jsx";
import "./admin-workspace.css";
import {CataloguePlan,PriceReview,PricingPreview,ProductPhotos,ReviewFilters} from "./CatalogueReview.jsx";
import {productConceptGallery,storefrontMedia} from "./catalogue-media.js";
import {localImageProps} from "./responsive-images.js";
import {photosOf,commonSizes,checks} from "./catalogue-review.js";
import {attributes} from "../api/merchandising.js";
import {CATEGORIES,sizesForCategory,ATTAR_SIZES} from "../api/product-variants.js";
import React,{useEffect,useMemo,useRef,useState} from "react";
const CommerceAdmin=React.lazy(()=>import("./CommerceAdmin.jsx"));
const AdminOrders=React.lazy(()=>import("./AdminOrders.jsx"));
const SalesInsights=React.lazy(()=>import("./SalesInsights.jsx"));
const AdminActivity=React.lazy(()=>import("./AdminActivity.jsx"));
const AdminCustomers=React.lazy(()=>import("./AdminCustomers.jsx"));
const AdminStorefront=React.lazy(()=>import("./AdminStorefront.jsx"));
const AdminReviews=React.lazy(()=>import("./AdminReviews.jsx"));
const AdminStaff=React.lazy(()=>import("./AdminStaff.jsx"));
const AdminCoupons=React.lazy(()=>import("./AdminCoupons.jsx"));
const AdminReturns=React.lazy(()=>import("./AdminReturns.jsx"));
const AdminBusinessSettings=React.lazy(()=>import("./AdminBusinessSettings.jsx"));
import {statusTransitions} from "../api/order-workflow.js";

const categories=CATEGORIES;
const statuses=["New","Contacted","In Progress","Resolved","Closed"];
const sizes=ATTAR_SIZES;
const fresh=()=>({name:"",code:"",category:"Floral",description:"",imageUrl:"",sizes:[...sizes],active:true,featured:false,showPrice:false,prices:{}});
const draftSizes=category=>sizesForCategory(category);
const dateLabel=d=>d?new Date(d).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";
const dateTime=d=>d?new Date(d).toLocaleString("en-IN",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}):"—";
async function api(url,opts={}){
 const response=await fetch(url,{...(!opts.method?{signal:AbortSignal.timeout?.(30000),cache:"no-store"}:{}),credentials:"same-origin",headers:{"Content-Type":"application/json",...opts.headers},...opts});
 const data=await response.json().catch(()=>null);
 if(!response.ok)throw Object.assign(Error(data?.error||"Request failed (HTTP "+response.status+")"),{status:response.status});
 if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Invalid server response. Refresh to check the latest data.");
 if(["/api/admin/session","/api/admin/login"].includes(url)&&
    (typeof data.role!=="string"||!data.role.trim()||!Array.isArray(data.sections)))throw Error("Could not verify admin permissions.");
 if(!opts.method&&["/api/admin/products","/api/admin/enquiries","/api/admin/orders"].includes(url)&&!Array.isArray(data.items))throw Error("Incomplete list returned. Try again.");
 return data;
}
const contactLink=e=>{const phone=whatsappNumber(e.phone);return phone?"https://wa.me/"+phone+"?text="+encodeURIComponent("Hello "+e.name+", thank you for your "+e.type.toLowerCase()+" enquiry with Sugandh Virasat. How may we assist you?"):null};
const navItems=[["overview","▦","Overview"],["products","◇","Products"],["enquiries","✉","Enquiries"],["orders","▤","Orders"],["sales","▥","Sales Insights"],["commerce","▣","Inventory & Delivery"],["activity","◷","Activity Logs"],["customers","♙","Customers"],["storefront","✦","Homepage Content"],["reviews","★","Product Reviews"],["categories","▦","Categories"],["business","♧","Business Profile"],["staff","♙","Staff & Permissions"],["coupons","%","Coupons & Discounts"],["returns","↩","Returns & Refunds"]];

function AdminLogo({sidebar=false}){
 return <img src="/favicon.svg?v=sv1" className={sidebar?"sv-sidebar-logo":"sv-auth-logo"} width={sidebar?30:48} height={sidebar?40:64} alt={sidebar?"":"Sugandh Virasat"}/>;
}

export default function Admin({testing=false,exitGuard}){
 const [authorized,setAuthorized]=useState(false),[checking,setChecking]=useState(true);
 const [adminRole,setAdminRole]=useState("owner"),[permittedSections,setPermittedSections]=useState(["overview"]);
 const [moduleQuery,setModuleQuery]=useState("");
 const [sidebarCollapsed,setSidebarCollapsed]=useState(false),[loadingIssues,setLoadingIssues]=useState([]);
 const [reportPeriod,setReportPeriod]=useState("30");
 const [reportRefresh,setReportRefresh]=useState(0);
 const savedDraft=useRef(null);
 const [username,setUsername]=useState(""),[password,setPassword]=useState("");
 const [page,setPage]=useState("overview"),[products,setProducts]=useState([]),[enquiries,setEnquiries]=useState([]),[orders,setOrders]=useState([]);
 const [draft,setDraft]=useState(fresh),[editId,setEditId]=useState(null),[editing,setEditing]=useState(false);
 const [productQuery,setProductQuery]=useState(""),[productCategory,setProductCategory]=useState("All"),[productState,setProductState]=useState("All");
 const [enquiryQuery,setEnquiryQuery]=useState(""),[statusFilter,setStatusFilter]=useState("All"),[typeFilter,setTypeFilter]=useState("All");
 const [selectedIds,setSelectedIds]=useState([]),[bulkOpen,setBulkOpen]=useState(false),[bulkPrices,setBulkPrices]=useState({}),[bulkVisibility,setBulkVisibility]=useState("keep");
 const [busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState(""),[mobileMenu,setMobileMenu]=useState(false);

 const [refreshed,setRefreshed]=useState(null);
 const [orderPage,setOrderPage]=useState(null),[inbox,setInbox]=useState(null);
 const metrics=useMemo(()=>({
  products:products.length,active:products.filter(p=>p.active).length,
  featured:products.filter(p=>p.featured).length,enquiries:inbox?.total??enquiries.length,
  new:inbox?.counts?(inbox.counts.New||0):enquiries.filter(e=>e.status==="New").length,
  pending:inbox?.counts?(inbox.counts.Contacted||0)+(inbox.counts["In Progress"]||0):enquiries.filter(e=>["Contacted","In Progress"].includes(e.status)).length,
  done:inbox?.counts?(inbox.counts.Resolved||0)+(inbox.counts.Closed||0):enquiries.filter(e=>["Resolved","Closed"].includes(e.status)).length,
  orders:orderPage?.total??orders.length,newOrders:orderPage?.counts?(orderPage.counts.New||0):orders.filter(o=>o.status==="New").length
 }),[products,enquiries,orders,orderPage,inbox]);
 const [review,setReview]=useState("");
 const selectedProducts=products.filter(p=>selectedIds.includes(p.id));
 const shared=commonSizes(selectedProducts);
 const proposed=Object.fromEntries(shared.filter(k=>bulkPrices[k]).map(k=>[k,bulkPrices[k]]));
 const productRows=useMemo(()=>products.filter(p=>
  (!review||checks[review](p))&&
  (productCategory==="All"||p.category===productCategory)&&
  (productState==="All"||(productState==="Active"?p.active:p.active===false))&&
  [p.name,p.code,p.category,p.description].join(" ").toLowerCase().includes(productQuery.trim().toLowerCase())
 ),[products,productQuery,productCategory,productState,review]);
 const enquiryRows=useMemo(()=>enquiries.filter(e=>
  (statusFilter==="All"||e.status===statusFilter)&&
  (typeFilter==="All"||e.type===typeFilter)&&
  [e.name,e.phone,e.email,e.message,e.type,...(e.items||[]).flatMap(x=>[x.name,x.code])].join(" ").toLowerCase().includes(enquiryQuery.trim().toLowerCase())
 ),[enquiries,enquiryQuery,statusFilter,typeFilter]);

 const productPage=usePages({rows:productRows,kind:"products",filters:{query:productQuery,productCategory,productState,review}});
 const messages=usePages({rows:enquiryRows,kind:"enquiries",source:inbox,api,filters:{query:enquiryQuery,status:statusFilter,type:typeFilter},active:authorized&&page==="enquiries"});
 const latestLoad=useRef(0);
 async function load(sections=permittedSections){
  const request=++latestLoad.current;
  const urls=[["products","/api/admin/products"],["enquiries","/api/admin/enquiries"],["orders","/api/admin/orders"]].filter(([section])=>sections.includes(section)).map(([,url])=>url);
  const results=await Promise.allSettled(urls.map(url=>firstPage(api,url)));
  if(request!==latestLoad.current)return;
  const failures=results.flatMap((result,index)=>result.status==="rejected"?[urls[index]+": "+result.reason.message]:[]);
  setRefreshed(failures.length?null:new Date());setLoadingIssues(failures);setReportRefresh(n=>n+1);
  const p=results[urls.indexOf("/api/admin/products")],e=results[urls.indexOf("/api/admin/enquiries")],o=results[urls.indexOf("/api/admin/orders")];
  if(p?.status==="fulfilled"){
   const items=Array.isArray(p.value.items)?p.value.items:[];
   setProducts(items);
   setSelectedIds(current=>current.filter(id=>items.some(product=>product.id===id)));
  }
  if(e?.status==="fulfilled"){setInbox(e.value);setEnquiries(e.value.items)}
  if(o?.status==="fulfilled"){setOrderPage(o.value);setOrders(o.value.items)}
 }
 useEffect(()=>{let live=true;api("/api/admin/session").then(async session=>{if(!live)return;setAdminRole(session.role);setPermittedSections(session.sections||["overview"]);setAuthorized(true);await load(session.sections||["overview"])}).catch(e=>{if(live&&e.status!==401)setError("Unable to verify administrator session: "+e.message)}).finally(()=>{if(live)setChecking(false)});return()=>{live=false}},[]);
 async function act(fn){setBusy(true);setError("");setMessage("");try{await fn()}catch(e){setError(e.message||"Something went wrong")}finally{setBusy(false)}}
 function login(e){e.preventDefault();act(async()=>{const session=await api("/api/admin/login",{method:"POST",body:JSON.stringify({username,password})});setAdminRole(session.role);setPermittedSections(session.sections||["overview"]);await load(session.sections||["overview"]);setPassword("");setAuthorized(true);setPage("overview")})}
 function isDraftDirty(){return editing&&savedDraft.current!==null&&JSON.stringify(draft)!==savedDraft.current}
 const settingsGuard=useRef(null);
 const [homeDirty,setHomeDirty]=useState(false);
 useEffect(()=>{
  if(!mobileMenu||!authorized)return;
  const sidebar=document.getElementById("sv-admin-sidebar");
  const workspace=document.querySelector(".sv-workspace");
  const desktop=window.matchMedia("(min-width:801px)");
  function close(){setMobileMenu(false)}
  function closeOnEscape(e){if(e.key==="Escape")close()}
  workspace.inert=true;
  sidebar.querySelector('button[aria-current="page"],nav button')?.focus({preventScroll:true});
  desktop.addEventListener("change",close);
  window.addEventListener("keydown",closeOnEscape);
  return ()=>{
   workspace.inert=false;
   desktop.removeEventListener("change",close);
   window.removeEventListener("keydown",closeOnEscape);
   if(!desktop.matches)workspace.querySelector(".sv-mobile-nav")?.focus({preventScroll:true});
  };
 },[mobileMenu,authorized]);
 function confirmDiscard(){if(uploading)return false;
  const state=settingsGuard.current?.();
  if(state?.busy||busy){setError("Wait for the current save to finish before leaving.");return false}
  if(state?.dirty)return window.confirm(state.label?"Discard unsaved "+state.label+" changes?":"Discard unsaved changes in this module?");
  if(homeDirty)return window.confirm("Discard unsaved homepage changes?");return !isDraftDirty()||window.confirm("Discard unsaved product changes?")}
 React.useLayoutEffect(()=>{
  exitGuard.current=confirmDiscard;
  function warn(event){
   const state=settingsGuard.current?.();
   if(homeDirty||isDraftDirty()||state?.dirty||state?.busy||uploading||busy){
    event.preventDefault();event.returnValue="";
   }
  }
  window.addEventListener("beforeunload",warn);
  return()=>{exitGuard.current=null;window.removeEventListener("beforeunload",warn)};
 });
 function switchPage(value){
  if(!permittedSections.includes(value))return;
  setMobileMenu(false);
  if(!confirmDiscard())return;
  window.scrollTo({top:0,behavior:"instant"});setPage(value);setModuleQuery("");setEditing(false);setEditId(null);savedDraft.current=null;setError("");setMessage("")}
 function openAdd(){if(!permittedSections.includes("products")||!confirmDiscard())return;const initial=fresh();setDraft(initial);savedDraft.current=JSON.stringify(initial);setEditId(null);setEditing(true);setPage("products");window.scrollTo({top:0,behavior:"smooth"})}
 function openEdit(product){if(!confirmDiscard())return;const initial={name:product.name,code:product.code,category:product.category,description:product.description||"",imageUrl:product.imageUrl||"",gallery:product.gallery||[],...Object.fromEntries(Object.keys(attributes).map(k=>[k,product[k]||""])),sizes:product.sizes||sizes,active:product.active!==false,featured:!!product.featured,showPrice:product.showPrice===true,prices:product.prices||{}};setDraft(initial);savedDraft.current=JSON.stringify(initial);setEditId(product.id);setEditing(true);setPage("products");window.scrollTo({top:0,behavior:"smooth"})}
 function save(e){e.preventDefault();
  if(uploading||busy)return;
  const photos=photosOf(draft);
  if(photos.length>6||photos.some(u=>u.length>600||!/^https:\/\//i.test(u))){setError("Use up to six HTTPS photos, with URLs of at most 600 characters.");return}
  act(async()=>{await api(editId?"/api/admin/products/"+editId:"/api/admin/products",{method:editId?"PATCH":"POST",body:JSON.stringify({...draft,imageUrl:photos[0]||"",gallery:photos.slice(1)})});await load();setEditing(false);setEditId(null);savedDraft.current=null;setDraft(fresh());setMessage(editId?"Product updated successfully":"Product added successfully")})}
 function removeProduct(p){if(!window.confirm("Permanently delete "+p.name+"? This cannot be undone."))return;act(async()=>{await api("/api/admin/products/"+p.id,{method:"DELETE"});await load();setMessage("Product deleted")})}
 function removeEnquiry(e){if(!window.confirm("Permanently delete the enquiry from "+e.name+"?"))return;act(async()=>{await api("/api/admin/enquiries/"+e.id,{method:"DELETE"});await load();setMessage("Enquiry deleted")})}
 function updateStatus(id,status){act(async()=>{await api("/api/admin/enquiries/"+id,{method:"PATCH",body:JSON.stringify({status})});await load();setMessage("Enquiry status updated")})}

 function toggleProduct(id){if(!selectedIds.includes(id)&&selectedIds.length>=100){setError("Select up to 100 products per bulk update.");return}setBulkPrices({});setBulkVisibility("keep");setSelectedIds(items=>items.includes(id)?items.filter(x=>x!==id):[...items,id])}
 function toggleVisibleProducts(checked){
  const ids=productPage.items.map(p=>p.id);
  const next=checked?[...new Set([...selectedIds,...ids])]:selectedIds.filter(id=>!ids.includes(id));
  if(next.length>100){setError("Select up to 100 products per bulk update. Clear earlier selections first.");return}
  setBulkPrices({});setBulkVisibility("keep");setSelectedIds(next);
 }
 function applyBulkPrices(e){
  e.preventDefault();
  if(!selectedIds.length)return;
  const prices=proposed;
  if(!Object.keys(prices).length&&bulkVisibility==="keep"){setError("Enter a price or change price visibility.");return}
  if(!window.confirm("Update prices for "+selectedIds.length+" selected products? This changes stored product pricing."))return;
  act(async()=>{
   const result=await api("/api/admin/products/bulk-prices",{method:"PATCH",body:JSON.stringify({ids:selectedIds,prices,visibility:bulkVisibility})});
   await load();
   setBulkOpen(false);setBulkPrices({});setBulkVisibility("keep");setSelectedIds([]);
   setMessage("Bulk pricing updated for "+result.matched+" products.");
  });
 }
 function changeOrderStatus(id,status){
  const decline=status==="declineCancellation",approve=status==="approveCancellation";
  if(decline&&!window.confirm("Decline cancellation and continue fulfilment?"))return;
  if((approve||status==="Cancelled")&&!window.confirm("Cancel this COD order and restore reserved stock?"))return;
  const payload=decline||approve?{action:status}:{status};
  act(async()=>{
   await api("/api/admin/orders/"+id,{method:"PATCH",body:JSON.stringify(payload)});
   await load();
   setMessage(decline?"Cancellation declined":approve?"Cancellation approved":"Order status updated");
  });
 }
 function retryOrderEmail(id,key){
  act(async()=>{
   await api("/api/admin/orders/"+id+"/retry-email",{method:"POST",body:JSON.stringify({key})});
   await load();setMessage("Email accepted by the delivery service.");
  })
 }
 function saveDispatch(id,dispatch,done){act(async()=>{
  const result=await api("/api/admin/orders/"+id+"/dispatch",{method:"PATCH",body:JSON.stringify(dispatch)});
  if(result.ok!==true)throw Error("Could not confirm the dispatch update. Review the order before retrying.");
  done?.();await load();setMessage("Dispatch details updated");
 })}
 function signOut(){if(!confirmDiscard())return;act(async()=>{await api("/api/admin/logout",{method:"POST"});setAuthorized(false);setAdminRole("owner");setPermittedSections(["overview"]);latestLoad.current++;setOrderPage(null);setInbox(null);setProducts([]);setEnquiries([]);setOrders([]);setReportPeriod("30");setPassword("");setPage("overview")})}
 async function uploadImage(e){
  const files=Array.from(e.target.files||[]);
  e.target.value="";
  if(!files.length||uploading)return;
  if(files.length+photosOf(draft).length>6){setError("Choose no more than six photos per product.");return}
  if(files.some(file=>!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024)){
   setError("Choose JPG, PNG or WebP photos up to 5 MB each.");return
  }
  setUploading(true);setError("");setMessage("");
  let completed=0;
  try{
   for(const file of files){
   const signed=await api("/api/admin/image-upload-signature",{method:"POST",body:"{}"});
   const data=new FormData();data.set("file",file);
   for(const [key,value] of Object.entries(signed.params))data.set(key,String(value));
   data.set("api_key",signed.apiKey);data.set("signature",signed.signature);
   const response=await fetch("https://api.cloudinary.com/v1_1/"+encodeURIComponent(signed.cloudName)+"/image/upload",{method:"POST",body:data});
   const result=await response.json().catch(()=>({}));
   if(!response.ok||!result.secure_url)throw Error(result.error?.message||"Image upload failed");
   const url=result.secure_url;
   if(!url.startsWith("https://")||url.length>600)throw Error("Invalid image address");
   setDraft(d=>{
    const list=[...new Set([...photosOf(d),url])];
    return {...d,imageUrl:list[0],gallery:list.slice(1)};
   });
   completed++;
   }
   setMessage("Photos uploaded. Save the product to publish.");
  }catch(err){setError(completed+" of "+files.length+" uploaded. "+err.message)}finally{setUploading(false)}
 }
 function productImage(p){
  const merchant=storefrontMedia(p).imageUrl;
  const src=merchant||productConceptGallery(p)[0];
  return src?<span key={src} className="sv-admin-image-wrap"><img className="sv-admin-thumb" src={src} {...localImageProps(src,"56px")} alt={merchant?p.name:p.name+" illustration"} loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none";e.currentTarget.nextElementSibling.style.display="inline-flex"}}/><span className="sv-admin-placeholder" style={{display:"none"}} role="img" aria-label={"Image unavailable for "+p.name}>❦</span></span>:<span className="sv-admin-placeholder" role="img" aria-label={"No image for "+p.name}>❦</span>;
 }
 const enquiryCard=e=><article className="sv-enquiry-card" key={e.id}>
  <div className="sv-enquiry-top"><div className="sv-enquiry-avatar">{(e.name||"?").slice(0,1).toUpperCase()}</div><div className="sv-enquiry-customer"><strong>{e.name}</strong><span>{e.type} · {dateTime(e.createdAt)}</span></div><span className={"sv-status sv-status-"+String(e.status||"New").toLowerCase().replace(/\s+/g,"-")}>{e.status||"New"}</span></div>
  <p>{e.message}</p>
  {e.items?.length>0&&<div className="sv-enquiry-items">{e.items.map((x,i)=><span key={i}>{x.name}{x.code&&" · "+x.code} · {x.size||"All sizes"}</span>)}</div>}
  {e.phone&&<p className="sv-phone">{e.phone}</p>}
  {e.email&&<p className="sv-phone" style={{overflowWrap:"anywhere"}}><a href={"mailto:"+e.email}>{e.email}</a></p>}
  <div className="sv-enquiry-actions"><label>Status<select aria-label={"Enquiry status for "+e.name} value={e.status||"New"} disabled={busy} onChange={event=>updateStatus(e.id,event.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>{contactLink(e)&&<a className="sv-mini-action" href={contactLink(e)} target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>}{adminRole==="owner"&&<button type="button" className="sv-mini-action danger" disabled={busy} onClick={()=>removeEnquiry(e)}>Delete</button>}</div>
 </article>;
 const stat=(name,value,note,accent)=><div className={"sv-metric "+(accent?"sv-metric-accent":"")}><span>{name}</span><strong>{value}</strong><small>{note}</small></div>;
 if(checking)return <section className="admin sv-admin"><div className="sv-auth"><AdminLogo/><p>Checking your admin session…</p></div></section>;
 if(!authorized)return <section className="admin sv-admin"><div className="sv-auth"><AdminLogo/><small>PRIVATE ADMINISTRATION</small><h1>Welcome back.</h1><p>Sign in to manage products, orders and customer enquiries.</p><form onSubmit={login}><label>Username<input autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} required/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="sv-primary" disabled={busy}>{busy?"Signing in…":"Sign in securely →"}</button></form>{error&&<p className="sv-alert error" role="alert">{error}</p>}<a href="#home">← Return to public website</a></div></section>;
 return <section className="admin sv-admin">
  <div className={"sv-dashboard"+(sidebarCollapsed?" sv-dashboard-collapsed":"")}>
   {mobileMenu&&<button className="sv-sidebar-backdrop" type="button" aria-label="Close admin navigation" onClick={()=>setMobileMenu(false)}/>}

   <aside id="sv-admin-sidebar" className={"sv-sidebar "+(mobileMenu?"sv-sidebar-open":"")}>
    <div className="sv-sidebar-brand"><AdminLogo sidebar/><div><strong>SUGANDH VIRASAT</strong><small>ADMIN WORKSPACE</small></div>
     {mobileMenu&&<button className="sv-drawer-close" type="button" aria-label="Close module menu" onClick={()=>setMobileMenu(false)}>×</button>}
    </div>
    <div className="sv-sidebar-controls"><button type="button" className="sv-sidebar-collapse" aria-label={sidebarCollapsed?"Expand sidebar":"Collapse sidebar"} aria-pressed={sidebarCollapsed} onClick={()=>setSidebarCollapsed(v=>!v)}>{sidebarCollapsed?"»":"«"}</button></div><span className="sv-sidebar-label">WORKSPACE</span>
    {!sidebarCollapsed&&<label className="sv-admin-module-search"><span>Find a module</span><input type="search" value={moduleQuery} placeholder="Search modules" onKeyDown={e=>{
     if(e.nativeEvent.isComposing)return;
     if(e.key==="Escape"&&moduleQuery){e.stopPropagation();e.preventDefault();setModuleQuery("")}
     if(e.key==="Enter"&&moduleQuery.trim()){
      const matches=navItems.filter(([id,,label])=>permittedSections.includes(id)&&label.toLowerCase().includes(moduleQuery.trim().toLowerCase()));
      if(matches.length===1){e.preventDefault();switchPage(matches[0][0])}
     }
    }} onChange={e=>setModuleQuery(e.target.value)}/></label>}
    <nav aria-label="Admin sections">{[["BUSINESS",["overview","sales","activity","storefront","coupons"]],["CATALOGUE & INVENTORY",["products","categories","commerce"]],["CUSTOMERS & ORDERS",["orders","returns","customers","enquiries","reviews"]],["SETTINGS",["business","staff"]]].map(([group,ids])=>[group,navItems.filter(([id,,label])=>ids.includes(id)&&permittedSections.includes(id)&&(sidebarCollapsed||label.toLowerCase().includes(moduleQuery.trim().toLowerCase()))) ]).filter(([,links])=>links.length).map(([group,links])=><div className="sv-admin-nav-group" key={group}><span className="sv-admin-nav-heading">{group}</span>{links.map(([id,icon,label])=><button type="button" key={id} title={label} aria-label={label} aria-current={page===id?"page":undefined} className={page===id?"selected":""} onClick={()=>switchPage(id)}><span className="sv-nav-icon" aria-hidden="true">{icon}</span>{label}{((id==="enquiries"&&metrics.new>0)||(id==="orders"&&metrics.newOrders>0))&&<span className="sv-nav-count">{id==="orders"?metrics.newOrders:metrics.new}</span>}</button>)}</div>)}{!sidebarCollapsed&&moduleQuery.trim()&&!navItems.some(([id,,label])=>permittedSections.includes(id)&&label.toLowerCase().includes(moduleQuery.trim().toLowerCase()))&&<p className="sv-module-no-match" role="status">No matching modules</p>}</nav>
    <div className="sv-sidebar-bottom"><a href="#home">↗ View public website</a><button onClick={signOut} disabled={busy||uploading}>⇥ Sign out</button><small>{testing?"Test checkout enabled":"Protected administration"}</small></div>
   </aside>
   <div className="sv-workspace">
    <header className="sv-workspace-header"><button className="sv-mobile-nav" aria-label="Toggle admin navigation" aria-controls="sv-admin-sidebar" aria-expanded={mobileMenu} onClick={()=>setMobileMenu(!mobileMenu)}>{mobileMenu?"✕":"☰"}</button><div className="sv-breadcrumb">Workspace <span>/</span> {page==="overview"?"Overview":page==="products"?"Product catalogue":page==="orders"?"Orders":page==="sales"?"Sales Insights":page==="customers"?"Customers":page==="storefront"?"Homepage Content":page==="reviews"?"Product Reviews":page==="categories"?"Categories":page==="business"?"Business Profile":page==="staff"?"Staff & Permissions":page==="coupons"?"Coupons & Discounts":page==="returns"?"Returns & Refunds":page==="activity"?"Activity Logs":page==="commerce"?"Inventory & Delivery":"Customer enquiries"}</div><div className="sv-header-actions">{testing&&<span className="sv-testing-badge">Test mode</span>}<a href="#home">Visit website ↗</a><span className="sv-admin-role">{adminRole==="owner"?"Owner":adminRole.replace(/_/g," ")}</span></div></header>
    <div className="sv-workspace-inner">
     {loadingIssues.length>0&&<div className="sv-alert error" role="alert"><strong>Some admin data could not load.</strong> Your login is still active. Other modules remain available. <button type="button" className="sv-secondary" disabled={busy} onClick={()=>act(load)}>Retry data loading</button><ul>{loadingIssues.map(item=><li key={item}>{item}</li>)}</ul></div>}
     {error&&<div className="sv-alert error" role="alert">{error}<button type="button" onClick={()=>setError("")} aria-label="Dismiss error">×</button></div>}
     {message&&<div className="sv-alert success" role="status">{message}<button type="button" onClick={()=>setMessage("")} aria-label="Dismiss notification">×</button></div>}
     {page==="overview"&&<>
      <div className="sv-page-title sv-overview-title"><div><h1>Business dashboard</h1><p>{refreshed?"Last refreshed "+dateTime(refreshed):"Review orders, stock and customer requests."}</p></div><button type="button" className="sv-secondary" disabled={busy} onClick={()=>act(()=>load())}>Refresh data</button></div>
      {adminRole==="owner"&&<LaunchChecks openSection={switchPage}/>}
      {permittedSections.includes("sales")&&<React.Suspense fallback={<p role="status">Loading sales summary…</p>}><SalesInsights period={reportPeriod} onPeriodChange={setReportPeriod} compact refreshKey={reportRefresh} onOpen={()=>switchPage("sales")}/></React.Suspense>}
      {(permittedSections.includes("orders")||(permittedSections.includes("products")&&permittedSections.includes("commerce")))&&<div className="sv-dashboard-panels sv-action-dashboard">
      {permittedSections.includes("orders")&&<div className="sv-panel"><div className="sv-panel-heading"><div><small>ORDER OPERATIONS</small><h2>Orders requiring attention</h2></div><button type="button" className="sv-text-action" onClick={()=>switchPage("orders")}>Manage orders →</button></div>{loadingIssues.some(x=>x.startsWith("/api/admin/orders:"))?<p role="status">Order data unavailable. Refresh to retry.</p>:<><div className="sv-metric-grid">{stat("Total orders",metrics.orders,"All order requests")}{stat("New orders",metrics.newOrders,"Awaiting processing",true)}</div><h3>Order queue · requests first</h3>{orders.slice(0,5).map(o=><div className="sv-activity-row" key={o.id}><div><strong>#{String(o.id).slice(-8).toUpperCase()}</strong><small>{dateLabel(o.createdAt)}</small></div><span className="sv-status">{o.status}</span></div>)}{!orders.length&&<p className="sv-muted">No orders in the current list.</p>}</>}</div>}
      {permittedSections.includes("products")&&permittedSections.includes("commerce")&&<div className="sv-panel"><div className="sv-panel-heading"><div><small>INVENTORY ALERTS</small><h2>Low-stock packs</h2></div><button type="button" className="sv-text-action" onClick={()=>switchPage("commerce")}>Manage stock →</button></div><p className="sv-muted">Active tracked packs with five or fewer units.</p>{loadingIssues.some(x=>x.startsWith("/api/admin/products:"))?<p role="status">Inventory data unavailable. Refresh to retry.</p>:(()=>{const low=products.filter(p=>p.active&&p.trackInventory===true).flatMap(p=>(p.sizes||[]).filter(sz=>Number.isFinite(p.stock?.[sz])&&p.stock[sz]<=5).map(sz=>({id:p.id,name:p.name,size:sz,stock:p.stock[sz]}))).sort((a,b)=>a.stock-b.stock);return <><p><strong>{low.length}</strong> packs require attention</p>
 <div className="sv-catalogue-facts"><div><span>Sold-out packs</span><strong>{low.filter(p=>p.stock===0).length}</strong></div><div><span>1–5 units left</span><strong>{low.filter(p=>p.stock>0).length}</strong></div><div><span>Active products without tracking</span><strong>{products.filter(p=>p.active&&!p.trackInventory).length}</strong></div></div>{low.slice(0,5).map(p=><div className="sv-activity-row" key={p.id+"|"+p.size}><div><strong>{p.name}</strong><small>{p.size}</small></div><span className="sv-status">{p.stock===0?"Out of stock":p.stock+" left"}</span></div>)}{!low.length&&<p className="sv-muted">No low-stock packs in the loaded catalogue.</p>}</>})()}</div>}
      </div>}
      {(permittedSections.includes("products")||permittedSections.includes("enquiries"))&&<><div className="sv-page-title"><div><h2>Catalogue and customer activity</h2><p>Here's what's happening across your fragrance catalogue.</p></div>{permittedSections.includes("products")&&<button type="button" className="sv-primary" onClick={openAdd}>+ Add product</button>}</div>
      <div className="sv-metric-grid">{permittedSections.includes("products")&&<>{stat("Total products",loadingIssues.some(x=>x.startsWith("/api/admin/products:"))?"Unavailable":metrics.products,"Across all categories",true)}{stat("Active products",loadingIssues.some(x=>x.startsWith("/api/admin/products:"))?"Unavailable":metrics.active,"Listed as active")}</>}{permittedSections.includes("enquiries")&&<>{stat("Total enquiries",loadingIssues.some(x=>x.startsWith("/api/admin/enquiries:"))?"Unavailable":metrics.enquiries,"All customer enquiries")}{stat("New enquiries",loadingIssues.some(x=>x.startsWith("/api/admin/enquiries:"))?"Unavailable":metrics.new,"Awaiting your response")}</>}</div>
      <div className="sv-dashboard-panels">{permittedSections.includes("enquiries")&&!loadingIssues.some(x=>x.startsWith("/api/admin/enquiries:"))&&<div className="sv-panel"><div className="sv-panel-heading"><div><small>ENQUIRY PIPELINE</small><h2>Customer activity</h2></div><button className="sv-text-action" onClick={()=>switchPage("enquiries")}>View all →</button></div><div className="sv-pipeline"><div><strong>{metrics.new}</strong><span>New</span></div><div><strong>{metrics.pending}</strong><span>In progress</span></div><div><strong>{metrics.done}</strong><span>Resolved / closed</span></div></div><h3>Latest enquiries</h3>{enquiries.slice(0,3).map(e=><div key={e.id} className="sv-activity-row"><span className="sv-activity-initial">{e.name?.slice(0,1).toUpperCase()}</span><div><strong>{e.name}</strong><small>{e.type} · {dateLabel(e.createdAt)}</small></div><span className="sv-status">{e.status}</span></div>)}{enquiries.length===0&&<p className="sv-muted">No enquiries received yet.</p>}</div>}
       {permittedSections.includes("products")&&!loadingIssues.some(x=>x.startsWith("/api/admin/products:"))&&<div className="sv-panel"><div className="sv-panel-heading"><div><small>CATALOGUE HEALTH</small><h2>Product snapshot</h2></div><button className="sv-text-action" onClick={()=>switchPage("products")}>Manage →</button></div><div className="sv-catalogue-facts"><div><span>Active</span><strong>{metrics.active}</strong></div><div><span>Inactive</span><strong>{metrics.products-metrics.active}</strong></div><div><span>Featured</span><strong>{metrics.featured}</strong></div></div><div className="sv-quick-links"><button onClick={openAdd}>＋ Add new fragrance</button><button onClick={()=>switchPage("products")}>◇ Manage catalogue</button>{permittedSections.includes("enquiries")&&<button onClick={()=>switchPage("enquiries")}>✉ Review enquiries</button>}</div></div>}</div>
      </>}
      {adminRole==="owner"&&<><CheckoutReport/><FieldReport/></>}
     </>}
     {page==="products"&&<>
      <div className="sv-page-title"><div><small>CATALOGUE MANAGEMENT</small><h1>Products</h1><p>Manage product details, category-specific packs, visibility and imagery in one place.</p></div><button className="sv-primary" type="button" onClick={openAdd}>+ Add product</button></div>
      {editing&&<div className="sv-panel sv-editor"><div className="sv-panel-heading"><div><small>{editId?"UPDATE PRODUCT":"NEW PRODUCT"}</small><h2>{editId?"Edit product":"Add a product"}</h2></div><button className="sv-icon-button" onClick={()=>{if(confirmDiscard()){setEditing(false);savedDraft.current=null}}} aria-label="Close product editor">×</button></div><form onSubmit={save}><fieldset disabled={busy||uploading} style={{border:0,padding:0,margin:0,minWidth:0}}>{uploading&&<p role="status">Uploading photos…</p>}<div className="sv-form-grid"><label>Product name<input required maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>Product code<input required maxLength={40} value={draft.code} onChange={e=>setDraft({...draft,code:e.target.value})}/></label><label>Category<select value={draft.category} onChange={e=>{const category=e.target.value;if(category===draft.category)return;if(Object.values(draft.prices||{}).some(v=>v!==""&&v!=null)&&!window.confirm("Changing category resets pack sizes and prices and hides public pricing. Continue?"))return;setDraft(d=>({...d,category,sizes:[...draftSizes(category)],prices:{},showPrice:false}))}}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Image URL (HTTPS)<input type="url" value={draft.imageUrl} onChange={e=>setDraft({...draft,imageUrl:e.target.value})} placeholder="https://…"/></label></div><label>Additional packaging photos (one HTTPS URL per line, up to five)<textarea rows={3} value={(draft.gallery||[]).join("\n")} onChange={e=>setDraft({...draft,gallery:e.target.value.split("\n")})}/></label><p>Only publish verified product information. Leave unknown fields blank.</p><div className="sv-form-grid">{Object.entries(attributes).map(([key,label])=><label key={key}>{label}<textarea maxLength={500} value={draft[key]||""} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}</div><label>Product description<textarea value={draft.description} maxLength={1000} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><ProductPhotos draft={draft} setDraft={setDraft} upload={uploadImage} disabled={busy||uploading}/><div className="sv-pricing-panel"><div className="sv-pricing-top"><div><strong>Product prices (INR)</strong><small>Configure prices per selected pack size. Prices are hidden from customers unless you enable them.</small></div><label className="sv-pricing-switch"><input type="checkbox" checked={draft.showPrice} onChange={e=>setDraft(d=>({...d,showPrice:e.target.checked}))}/><span>{draft.showPrice?"Prices visible":"Prices hidden"}</span></label></div><div className="sv-price-fields">{draftSizes(draft.category).map(sz=><label key={sz} className={!draft.sizes.includes(sz)?"sv-price-disabled":""}>{sz} price (₹)<input type="number" min="0.01" max="9999999" step="0.01" inputMode="decimal" placeholder="e.g. 299" disabled={!draft.sizes.includes(sz)} required={draft.showPrice&&draft.sizes.includes(sz)} value={draft.prices?.[sz]??""} onChange={e=>setDraft(d=>({...d,prices:{...d.prices,[sz]:e.target.value}}))}/></label>)}</div><PriceReview product={draft}/><p className="sv-price-help">{draft.showPrice?"Customers will see the configured prices for all selected sizes.":"Prices will not appear anywhere in the public catalogue. You can save prices for future use."}</p></div><div className="sv-option-row">{draftSizes(draft.category).map(sz=><label key={sz}><input type="checkbox" checked={draft.sizes.includes(sz)} onChange={e=>setDraft(d=>({...d,sizes:e.target.checked?[...d.sizes,sz]:d.sizes.filter(x=>x!==sz)}))}/>{sz}</label>)}<label><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>Active</label><label><input type="checkbox" checked={draft.featured} onChange={e=>setDraft({...draft,featured:e.target.checked})}/>Featured</label></div><div className="sv-form-actions"><button className="sv-primary" disabled={busy||uploading||!draft.sizes.length}>{busy?"Saving…":editId?"Save changes":"Create product"}</button><button type="button" className="sv-secondary" onClick={()=>{if(confirmDiscard()){setEditing(false);savedDraft.current=null}}}>Cancel</button></div></fieldset></form></div>}
      <div className="sv-panel"><div className="sv-panel-heading"><div><small>ALL FRAGRANCES</small><h2>Product catalogue <span className="sv-heading-count">{products.length}</span></h2></div></div><ReviewFilters products={products} value={review} change={setReview}/><CataloguePlan items={productRows}/><div className="sv-bulk-toolbar"><div><strong>{selectedIds.length} selected</strong><label className="sv-select-all"><input type="checkbox" checked={productPage.items.length>0&&productPage.items.every(p=>selectedIds.includes(p.id))} onChange={e=>toggleVisibleProducts(e.target.checked)}/> Select this page ({productPage.items.length})</label></div><div className="sv-bulk-actions"><button type="button" className="sv-secondary" disabled={!selectedIds.length} onClick={()=>{setSelectedIds([]);setBulkPrices({});setBulkVisibility("keep");setBulkOpen(false)}}>Clear selection</button><button type="button" className="sv-primary" disabled={!selectedIds.length||busy} onClick={()=>setBulkOpen(open=>!open)}>Bulk price update</button></div></div>
      {bulkOpen&&<form className="sv-bulk-panel" onSubmit={applyBulkPrices}><div><h3>Bulk price management</h3><p>Only filled price fields are changed. Empty fields preserve each product's existing price.</p></div><div className="sv-bulk-fields">{shared.map(sz=><label key={sz}>{sz} price (₹)<input type="number" min="0.01" max="9999999" step="0.01" inputMode="decimal" placeholder="Leave unchanged" value={bulkPrices[sz]??""} onChange={e=>setBulkPrices(v=>({...v,[sz]:e.target.value}))}/></label>)}<label>Public price visibility<select value={bulkVisibility} onChange={e=>setBulkVisibility(e.target.value)}><option value="keep">Keep current setting</option><option value="show">Show prices</option><option value="hide">Hide prices</option></select></label></div>{!shared.length&&<p>No shared pack sizes. Select products with matching sizes to change amounts.</p>}<PricingPreview items={selectedProducts} prices={proposed} visibility={bulkVisibility}/><p className="sv-bulk-note">Showing prices requires valid prices for every available size of each selected fragrance. Existing product names, photos, categories and active status remain unchanged.</p><div className="sv-form-actions"><button className="sv-primary" type="submit" disabled={busy||!selectedIds.length}>{busy?"Saving…":"Apply to "+selectedIds.length+" products"}</button><button className="sv-secondary" type="button" onClick={()=>setBulkOpen(false)}>Cancel</button></div></form>}
      <div className="sv-filters"><label className="sv-search"><span>⌕</span><input type="search" placeholder="Search by name or code..." aria-label="Search products" value={productQuery} onChange={e=>setProductQuery(e.target.value)}/></label><select aria-label="Filter by category" value={productCategory} onChange={e=>setProductCategory(e.target.value)}>{["All",...categories].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Filter by visibility" value={productState} onChange={e=>setProductState(e.target.value)}>{["All","Active","Inactive"].map(x=><option key={x}>{x}</option>)}</select></div>{productPage.controls}<div className="sv-table-wrap"><table className="sv-product-table"><thead><tr><th><span className="sr-only">Select</span></th><th>Fragrance</th><th>Code</th><th>Category</th><th>Visibility</th><th>Pricing</th><th>Featured</th><th>Actions</th></tr></thead><tbody>{productPage.items.map(p=><tr key={p.id}><td><input type="checkbox" aria-label={"Select "+p.name} checked={selectedIds.includes(p.id)} onChange={()=>toggleProduct(p.id)}/></td><td><div className="sv-product-identity">{productImage(p)}<strong>{p.name}</strong></div></td><td className="sv-monospace">{p.code}</td><td>{p.category}</td><td><span className={"sv-status "+(p.active?"sv-active":"sv-inactive")}>{p.active?"Active":"Inactive"}</span></td><td><span className={"sv-status "+(p.showPrice?"sv-active":"sv-inactive")}>{p.showPrice?"Visible":"Hidden"}</span></td><td>{p.featured?"★ Yes":"—"}</td><td><div className="sv-row-actions"><button disabled={busy} onClick={()=>openEdit(p)}>Edit</button>{adminRole==="owner"&&<button className="danger" disabled={busy} onClick={()=>removeProduct(p)}>Delete</button>}</div></td></tr>)}</tbody></table>{!productRows.length&&<p className="sv-empty">No fragrances match your filters.</p>}</div></div>
     </>}
     <React.Suspense fallback={<p role="status" className="sv-muted">Loading administration module…</p>}>
     {page==="commerce"&&<CommerceAdmin guard={settingsGuard} products={products} onRefresh={load}/>}
     {page==="orders"&&<AdminOrders guard={settingsGuard} api={api} source={orderPage} orders={orders} busy={busy} onStatus={changeOrderStatus} onDispatch={saveDispatch} onRetryEmail={retryOrderEmail}/>}
     {page==="sales"&&<SalesInsights period={reportPeriod} onPeriodChange={setReportPeriod}/>}
     {page==="activity"&&<AdminActivity/>}
     {page==="customers"&&<AdminCustomers/>}
     {page==="storefront"&&<AdminStorefront onDirty={setHomeDirty}/>}
     {page==="reviews"&&<AdminReviews/>}
     {page==="categories"&&<AdminBusinessSettings guard={settingsGuard} section="categories"/>}
     {page==="business"&&<AdminBusinessSettings guard={settingsGuard} section="business"/>}
     {page==="staff"&&adminRole==="owner"&&<AdminStaff/>}
     {page==="coupons"&&adminRole==="owner"&&<AdminCoupons guard={settingsGuard}/>}
     {page==="returns"&&adminRole==="owner"&&<AdminReturns/>}
     </React.Suspense>
     {page==="enquiries"&&<>
      <div className="sv-page-title"><div><small>CUSTOMER RELATIONSHIPS</small><h1>Enquiries</h1><p>Review, respond and track customer requests.</p></div><div className="sv-enquiry-total"><strong>{metrics.new}</strong><span>New enquiries</span></div></div>
      <div className="sv-metric-grid sv-metric-grid-three">{stat("Total enquiries",metrics.enquiries,"Customer requests",true)}{stat("Awaiting reply",metrics.new,"New enquiries")}{stat("In progress",metrics.pending,"Active follow-ups")}</div>
      <div className="sv-panel"><div className="sv-panel-heading"><div><small>CUSTOMER INBOX</small><h2>All enquiries</h2></div></div><div className="sv-filters"><label className="sv-search"><span>⌕</span><input aria-label="Search enquiries" type="search" placeholder="Search customers or messages..." value={enquiryQuery} onChange={e=>setEnquiryQuery(e.target.value)}/></label><select aria-label="Filter enquiry status" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{["All",...statuses].map(x=><option key={x}>{x}</option>)}</select><select aria-label="Filter enquiry type" value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>{["All","Retail","Wholesale","Gifting"].map(x=><option key={x}>{x}</option>)}</select></div>{messages.controls}<div className="sv-enquiries-grid">{messages.items.map(enquiryCard)}{messages.empty&&<p className="sv-empty">No enquiries match your filters.</p>}</div></div>
     </>}
    </div>
   </div>
  </div>
 </section>;
}
