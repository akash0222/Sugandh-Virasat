import React,{useEffect,useMemo,useState} from "react";

const empty=()=>({name:"",code:"",category:"Floral",description:"",imageUrl:"",sizes:["3 ml","6 ml","12 ml"],active:true,featured:false});
const statuses=["New","Contacted","In Progress","Resolved","Closed"];
const categories=["Floral","Earthy","Woody","Musk","Spiced"];
const sizes=["3 ml","6 ml","12 ml"];
async function request(url,options={}){
 const response=await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json",...options.headers},...options});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(result.error||"Request failed (HTTP "+response.status+")");
 return result;
}
function whatsappLink(enquiry){
 const phone=(enquiry.phone||"").replace(/\D/g,"");
 if(!phone)return null;
 const text="Hello "+enquiry.name+", thank you for contacting Sugandh Virasat about your "+enquiry.type.toLowerCase()+" enquiry. How may we assist you?";
 return "https://wa.me/"+phone+"?text="+encodeURIComponent(text);
}
export default function Admin(){
 const [authorized,setAuthorized]=useState(false),[checking,setChecking]=useState(true),[username,setUsername]=useState(""),[password,setPassword]=useState("");
 const [tab,setTab]=useState("overview"),[products,setProducts]=useState([]),[enquiries,setEnquiries]=useState([]),[draft,setDraft]=useState(empty),[editId,setEditId]=useState(null);
 const [query,setQuery]=useState(""),[statusFilter,setStatusFilter]=useState("All"),[typeFilter,setTypeFilter]=useState("All");
 const [busy,setBusy]=useState(false),[uploading,setUploading]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
 const counts=useMemo(()=>Object.fromEntries(statuses.map(s=>[s,enquiries.filter(e=>e.status===s).length])),[enquiries]);
 const filtered=useMemo(()=>enquiries.filter(e=>(statusFilter==="All"||e.status===statusFilter)&&(typeFilter==="All"||e.type===typeFilter)&&[e.name,e.phone,e.message,e.type,...(e.items||[]).map(i=>i.name)].join(" ").toLowerCase().includes(query.trim().toLowerCase())),[enquiries,statusFilter,typeFilter,query]);
 async function load(){const [p,e]=await Promise.all([request("/api/admin/products"),request("/api/admin/enquiries")]);setProducts(p.items);setEnquiries(e.items)}
 useEffect(()=>{let alive=true;request("/api/admin/session").then(async()=>{if(!alive)return;setAuthorized(true);await load()}).catch(()=>{}).finally(()=>{if(alive)setChecking(false)});return()=>{alive=false}},[]);
 async function run(action){setBusy(true);setError("");setMessage("");try{await action()}catch(e){setError(e.message)}finally{setBusy(false)}}
 function login(e){e.preventDefault();run(async()=>{await request("/api/admin/login",{method:"POST",body:JSON.stringify({username,password})});setPassword("");await load();setAuthorized(true);setTab("overview")})}
 function save(e){e.preventDefault();run(async()=>{await request(editId?"/api/admin/products/"+editId:"/api/admin/products",{method:editId?"PATCH":"POST",body:JSON.stringify(draft)});await load();setEditId(null);setDraft(empty());setMessage("Product saved successfully")})}
 function edit(p){setDraft({name:p.name,code:p.code,category:p.category,description:p.description||"",imageUrl:p.imageUrl||"",sizes:p.sizes||sizes,active:p.active!==false,featured:!!p.featured});setEditId(p.id);setTab("products");window.scrollTo({top:0,behavior:"smooth"})}
 function removeProduct(p){if(!window.confirm("Permanently delete product "+p.name+"?"))return;run(async()=>{await request("/api/admin/products/"+p.id,{method:"DELETE"});await load();setMessage("Product deleted")})}
 function removeEnquiry(e){if(!window.confirm("Permanently delete enquiry from "+e.name+"? This cannot be undone."))return;run(async()=>{await request("/api/admin/enquiries/"+e.id,{method:"DELETE"});await load();setMessage("Enquiry deleted")})}
 function updateStatus(id,status){run(async()=>{await request("/api/admin/enquiries/"+id,{method:"PATCH",body:JSON.stringify({status})});await load();setMessage("Status updated")})}
 async function uploadImage(event){
  const file=event.target.files?.[0];if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){setError("Select a JPG, PNG or WebP image up to 5 MB.");event.target.value="";return}
  setUploading(true);setError("");setMessage("");
  try{
   const signed=await request("/api/admin/image-upload-signature",{method:"POST",body:"{}"});
   const data=new FormData();data.set("file",file);for(const [key,value] of Object.entries(signed.params))data.set(key,String(value));data.set("api_key",signed.apiKey);data.set("signature",signed.signature);
   const response=await fetch("https://api.cloudinary.com/v1_1/"+encodeURIComponent(signed.cloudName)+"/image/upload",{method:"POST",body:data});
   const result=await response.json().catch(()=>({}));if(!response.ok||!result.secure_url)throw Error(result.error?.message||"Image upload failed");
   setDraft(d=>({...d,imageUrl:result.secure_url}));setMessage("Image uploaded. Save the product to apply it.");
  }catch(e){setError(e.message)}finally{setUploading(false);event.target.value=""}
 }
 const enquiryRow=e=><div className="admin-item" key={e.id}><div className="admin-enquiry-details"><strong>{e.name} · {e.type}</strong><small>{new Date(e.createdAt).toLocaleString()}</small><p>{e.message}</p>{e.items?.length>0&&<small>{e.items.map(i=>i.name+" ("+i.size+")").join(", ")}</small>}{e.phone&&<small>WhatsApp: {e.phone}</small>}</div><div className="admin-actions"><select aria-label={"Status for "+e.name} value={e.status} disabled={busy} onChange={v=>updateStatus(e.id,v.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select>{whatsappLink(e)?<a className="outline" href={whatsappLink(e)} target="_blank" rel="noopener noreferrer">WhatsApp follow-up</a>:<small>No phone supplied</small>}<button className="outline" type="button" disabled={busy} onClick={()=>removeEnquiry(e)}>Delete</button></div></div>;
 return <section className="admin"><div className="heading"><small>PRIVATE ADMINISTRATION</small><h1>Sugandh Virasat Admin</h1></div>
 {checking?<p>Checking session…</p>:!authorized?<div className="admin-box"><h2>Sign in</h2><form onSubmit={login}><label>Username<input autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="btn" disabled={busy}>Sign in</button></form></div>:<>
 <nav className="admin-toolbar" aria-label="Admin modules"><button className="outline" onClick={()=>setTab("overview")}>Overview</button><button className="outline" onClick={()=>setTab("products")}>Products ({products.length})</button><button className="outline" onClick={()=>setTab("enquiries")}>Enquiries ({enquiries.length})</button><button className="outline" onClick={()=>run(async()=>{await request("/api/admin/logout",{method:"POST"});setAuthorized(false);setProducts([]);setEnquiries([])})}>Sign out</button></nav>
 {tab==="overview"&&<><div className="admin-stats"><div><small>Total products</small><strong>{products.length}</strong></div><div><small>Active products</small><strong>{products.filter(p=>p.active).length}</strong></div><div><small>Total enquiries</small><strong>{enquiries.length}</strong></div><div><small>New enquiries</small><strong>{counts.New||0}</strong></div><div><small>In progress</small><strong>{(counts.Contacted||0)+(counts["In Progress"]||0)}</strong></div><div><small>Resolved / closed</small><strong>{(counts.Resolved||0)+(counts.Closed||0)}</strong></div></div><div className="admin-box"><h2>Recent enquiries</h2>{enquiries.slice(0,5).map(enquiryRow)}{!enquiries.length&&<p>No enquiries received yet.</p>}<button className="outline" onClick={()=>setTab("enquiries")}>View all enquiries</button></div></>}
 {tab==="products"&&<><div className="admin-box"><h2>{editId?"Edit product":"Add product"}</h2><form onSubmit={save}><div className="admin-fields"><label>Product name<input required maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>Product code<input required maxLength={40} value={draft.code} onChange={e=>setDraft({...draft,code:e.target.value})}/></label><label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(x=><option key={x}>{x}</option>)}</select></label><label>Image URL (HTTPS)<input type="url" value={draft.imageUrl} onChange={e=>setDraft({...draft,imageUrl:e.target.value})}/></label></div><label>Upload product image (JPG, PNG or WebP; up to 5 MB)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||uploading} onChange={uploadImage}/></label>{uploading&&<p role="status">Uploading image…</p>}{draft.imageUrl&&<img className="admin-image-preview" src={draft.imageUrl} alt="Selected product preview"/>}<small>Uploading uses Cloudinary when configured. You can also paste an existing HTTPS image URL.</small><label>Description<textarea maxLength={1000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><div className="admin-checks">{sizes.map(x=><label key={x}><input type="checkbox" checked={draft.sizes.includes(x)} onChange={e=>setDraft({...draft,sizes:e.target.checked?[...draft.sizes,x]:draft.sizes.filter(s=>s!==x)})}/>{x}</label>)}<label><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>Active</label><label><input type="checkbox" checked={draft.featured} onChange={e=>setDraft({...draft,featured:e.target.checked})}/>Featured</label></div><div className="admin-actions"><button className="btn" disabled={busy||uploading||!draft.sizes.length}>Save product</button>{editId&&<button type="button" className="outline" onClick={()=>{setEditId(null);setDraft(empty())}}>Cancel edit</button>}</div></form></div><div className="admin-box"><h2>Products</h2>{products.map(p=><div className="admin-item" key={p.id}><div><strong>{p.name}</strong><small>{p.code} · {p.category} · {p.active?"Active":"Inactive"}{p.featured?" · Featured":""}</small></div><div className="admin-actions"><button className="outline" disabled={busy} onClick={()=>edit(p)}>Edit</button><button className="outline" disabled={busy} onClick={()=>removeProduct(p)}>Delete</button></div></div>)}{!products.length&&<p>No products in the database.</p>}</div></>}
 {tab==="enquiries"&&<div className="admin-box"><h2>Customer enquiries</h2><div className="admin-fields"><label>Search enquiries<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, message, phone or fragrance"/></label><label>Status<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{["All",...statuses].map(x=><option key={x}>{x}</option>)}</select></label><label>Enquiry type<select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}>{["All","Retail","Wholesale","Gifting"].map(x=><option key={x}>{x}</option>)}</select></label></div><p>{filtered.length} of {enquiries.length} enquiries shown</p>{filtered.map(enquiryRow)}{!filtered.length&&<p>No enquiries match these filters.</p>}</div>}
 </>}
 {error&&<p role="alert" className="error">{error}</p>}{message&&<p role="status">{message}</p>}
 </section>;
}
