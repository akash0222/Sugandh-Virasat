import {shippingQuote} from "../api/commerce.js";
import DeliveryAreas from "./DeliveryAreas.jsx";
import React,{useEffect,useState} from "react";
import BulkInventory from "./BulkInventory.jsx";

const initial=()=>({shipping:{enabled:false,flatRate:null,freeShippingThreshold:null,pincodes:[]},policies:{shipping:"",returns:"",privacy:""}});
async function call(url,options={}){
 const res=await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json"},...options});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw Error(data.error||"Request failed");return data;
}
export default function CommerceAdmin({products,onRefresh,guard}){
 const [settings,setSettings]=useState(initial),[pinText,setPinText]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 const [inventoryQuery,setInventoryQuery]=useState("");
 const [inventory,setInventory]=useState({}),[editingId,setEditingId]=useState(null);
 const [settingsReady,setSettingsReady]=useState(false),[settingsRetry,setSettingsRetry]=useState(0),[stockRevision,setStockRevision]=useState(null);
 const [saved,setSaved]=useState(""),[originalStock,setOriginalStock]=useState("");
 const formRef=React.useRef(null),bulk=React.useRef(null);
 const stockDirty=!!editingId&&JSON.stringify(inventory)!==originalStock;
 const settingsDirty=settingsReady&&JSON.stringify([settings,pinText])!==saved;
 useEffect(()=>{
  guard.current=()=>({busy:busy||bulk.current?.busy,dirty:bulk.current?.dirty||stockDirty||settingsDirty||!!formRef.current?.querySelector('[data-zone-dirty="yes"],[data-pending="yes"]')});
  return()=>{guard.current=null};
 },[guard,stockDirty,settingsDirty,busy]);
 function canCloseStock(){return !stockDirty||window.confirm("Discard unsaved inventory changes?")}
 useEffect(()=>{let active=true;setLoading(true);setSettingsReady(false);call("/api/admin/store-settings").then(data=>{if(!active)return;if(!data?.shipping||!data?.policies)throw Error("Store settings response is incomplete");const pins=(data.shipping.pincodes||[]).join(", ");setSettings(data);setPinText(pins);setSaved(JSON.stringify([data,pins]));setSettingsReady(true);setError("")}).catch(e=>{if(active){setSettingsReady(false);setError("Could not load store settings: "+e.message+". Saving is disabled to protect your existing configuration.")}}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[settingsRetry]);
 const updateShipping=(key,value)=>setSettings(s=>({...s,shipping:{...s.shipping,[key]:value}}));
 const updatePolicy=(key,value)=>setSettings(s=>({...s,policies:{...s.policies,[key]:value}}));
 const updateInventory=(key,value)=>setInventory(s=>({...s,[key]:value}));
 async function saveSettings(e){
  e.preventDefault();
  const pending=e.currentTarget.querySelector('[data-pending="yes"]');
  if(pending){pending.focus();setError("Apply or clear the pasted PINs before saving.");return}
  if(pinList(pinText).error){setError(pinList(pinText).error);return}
  const draft=e.currentTarget.querySelector('[data-zone-dirty="yes"]');
  if(draft){draft.focus();setError("Apply or discard your PIN edits before saving.");return}
  if(busy)return;if(!settingsReady||loading){setError("Load the current store settings successfully before saving.");return}setBusy(true);setError("");setMessage("");
  const pincodes=[...new Set(pinText.split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean))];
  try{
   const payload={...settings,shipping:{...settings.shipping,pincodes,flatRate:settings.shipping.flatRate===""?null:settings.shipping.flatRate,freeShippingThreshold:settings.shipping.freeShippingThreshold===""?null:settings.shipping.freeShippingThreshold}};
   const result=await call("/api/admin/store-settings",{method:"PUT",body:JSON.stringify(payload)});
   if(result?.ok!==true)throw Error("Could not confirm the save. Your edits are still here.");
   setSaved(JSON.stringify([payload,pinText]));setSettings(payload);setMessage("Delivery configuration and policy text saved.");
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 function openStock(product){
  if(!canCloseStock())return;
  setEditingId(product.id);
  setStockRevision(product.updatedAt??null);
  const next={trackInventory:product.trackInventory===true,stock:Object.fromEntries((product.sizes||[]).map(size=>[size,product.stock?.[size]??0]))};
  setInventory(next);setOriginalStock(JSON.stringify(next));
  setMessage("");setError("");
 }
 async function saveStock(e){
  e.preventDefault();setBusy(true);setError("");setMessage("");
  try{
   const product=products.find(p=>p.id===editingId);if(!product)throw Error("Product not found");
   const stock=Object.fromEntries(product.sizes.map(sz=>[sz,Number(inventory.stock?.[sz])]));
   await call("/api/admin/products/"+editingId+"/stock",{method:"PATCH",body:JSON.stringify({trackInventory:inventory.trackInventory,stock,expectedUpdatedAt:stockRevision})});
   await onRefresh();
   setMessage("Inventory updated for "+product.name);
   setEditingId(null);
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <div className="sv-commerce-settings">
 <div className="sv-page-title"><div><small>STORE OPERATIONS</small><h1>Inventory & delivery</h1><p>Configure stock, COD delivery coverage, shipping rates and customer policies.</p></div></div>
 {message&&<div className="sv-alert success" role="status">{message}</div>}
 {error&&<div className="sv-alert error" role="alert">{error}</div>}
 <div className="sv-panel"><div className="sv-panel-heading"><div><small>STOCK CONTROL</small><h2>Product inventory</h2></div><a className="sv-secondary sv-inventory-download" href="/api/admin/inventory/export" download="sugandh-virasat-inventory.csv">↓ Export all inventory (CSV)</a></div>
 <p className="sv-muted">Stock tracking must be enabled for each product before it can be ordered. Quantities are per selected product pack or bottle size. COD requests reserve stock; cancelling an order restores it.</p>
 <BulkInventory guard={bulk} products={products} onRefresh={onRefresh}/>
 <label>Search inventory<input type="search" placeholder="Product name or code" value={inventoryQuery} onChange={e=>setInventoryQuery(e.target.value)}/></label><div className="sv-inventory-table"><table><thead><tr><th>Product</th><th>Pack stock</th><th>Tracking</th><th>Action</th></tr></thead><tbody>{products.filter(p=>p.id===editingId||[p.name,p.code].some(v=>String(v||"").toLowerCase().includes(inventoryQuery.trim().toLowerCase()))).map(p=><React.Fragment key={p.id}><tr className={editingId===p.id?"sv-inventory-active-row":""}><td><strong>{p.name}</strong><small>{p.code}</small></td><td>{(p.sizes||[]).map(sz=><div key={sz}>{sz}: {p.trackInventory===true?(p.stock?.[sz]??0):"—"}</div>)}</td><td>{p.trackInventory===true?"Enabled":"Off"}</td><td><button className="sv-secondary" type="button" aria-expanded={editingId===p.id} aria-controls={"sv-stock-editor-"+p.id} onClick={()=>editingId===p.id?canCloseStock()&&setEditingId(null):openStock(p)} disabled={busy}>{editingId===p.id?"Close editor":"Edit stock"}</button></td></tr>{editingId===p.id&&<tr className="sv-inventory-editor-row"><td colSpan={4}><form id={"sv-stock-editor-"+p.id} className="sv-inventory-editor" onSubmit={saveStock}><div className="sv-inventory-editor-heading"><h3>Edit stock — {p.name}</h3><small>{p.code} · Changes apply only when saved.</small></div><label><input type="checkbox" checked={inventory.trackInventory} disabled={busy} onChange={e=>updateInventory("trackInventory",e.target.checked)}/> Enable inventory tracking</label><div className="sv-bulk-fields">{(p.sizes||[]).map(sz=><label key={sz}>Available {sz}<input type="number" min="0" max="1000000" step="1" required disabled={busy||!inventory.trackInventory} value={inventory.stock?.[sz]??0} onChange={e=>setInventory(x=>({...x,stock:{...x.stock,[sz]:e.target.value}}))}/></label>)}</div><div className="sv-form-actions"><button className="sv-primary" type="submit" disabled={busy}>{busy?"Saving…":"Save inventory"}</button><button type="button" className="sv-secondary" disabled={busy} onClick={()=>canCloseStock()&&setEditingId(null)}>Cancel</button></div></form></td></tr>}</React.Fragment>)}</tbody></table></div>
 </div>
 {loading?<p role="status">Loading store configuration…</p>:!settingsReady?<div className="sv-panel sv-settings-recovery"><h2>Store settings unavailable</h2><p>Current settings could not be retrieved. Existing shipping rates and policies have not been changed. Editing and saving remain disabled until the settings load successfully.</p><button type="button" className="sv-primary" onClick={()=>setSettingsRetry(n=>n+1)}>Retry loading settings</button></div>:<form className="sv-panel sv-commerce-form" ref={formRef} onSubmit={saveSettings} onChange={()=>setMessage("")}><fieldset aria-label="Delivery and policy settings" disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0,display:"flex",flexDirection:"column",gap:19}}><div className="sv-panel-heading"><div><small>CASH ON DELIVERY</small><h2>Shipping & coverage</h2></div></div><p className="sv-muted">COD only. Delivery is disabled until you enter a fee and supported PIN codes. No default delivery promises are assumed.</p><div className="sv-commerce-grid"><label>Flat shipping charge (₹)<input type="number" min="0" max="9999999" step="0.01" required={settings.shipping.enabled} value={settings.shipping.flatRate??""} onChange={e=>updateShipping("flatRate",e.target.value)} placeholder="Enter your shipping rate"/></label><label>Free shipping above subtotal (₹) — optional<input type="number" min="0.01" max="9999999" step="0.01" value={settings.shipping.freeShippingThreshold??""} onChange={e=>updateShipping("freeShippingThreshold",e.target.value)} placeholder="Leave empty for no threshold"/></label><label className="wide">Serviceable six-digit PIN codes<textarea value={pinText} onChange={e=>setPinText(e.target.value)} placeholder="Enter PIN codes separated by comma, space or line break" rows={4}/></label><CoverageTools pinText={pinText} change={setPinText} busy={busy} shipping={settings.shipping}/><div className="wide"><strong>Default delivery window (optional)</strong><p>Calendar days from order placement for covered PINs without their own estimate. Leave both blank if timing is unknown.</p></div>
{[["defaultMinDays","Minimum calendar days"],["defaultMaxDays","Maximum calendar days"]].map(([key,label])=><label key={key}>{label}<input type="number" min="0" max="99" step="1" value={settings.shipping[key]??""} onChange={e=>updateShipping(key,e.target.value)}/></label>)}
<label className="wide">Delivery areas and estimated calendar days (optional)<textarea rows={4} value={settings.shipping.zoneText||""} onChange={e=>updateShipping("zoneText",e.target.value)} placeholder="PIN,City,State,Minimum days,Maximum days"/><small>One serviceable PIN per line. Omit both day columns to use the default window.</small></label><DeliveryAreas defaultMinDays={settings.shipping.defaultMinDays} defaultMaxDays={settings.shipping.defaultMaxDays} pinText={pinText} text={settings.shipping.zoneText} update={v=>updateShipping("zoneText",v)}/><label className="sv-commerce-toggle"><input type="checkbox" checked={settings.shipping.enabled} onChange={e=>updateShipping("enabled",e.target.checked)}/> Enable COD checkout for configured PIN codes</label></div><div className="sv-panel-heading"><div><small>CUSTOMER INFORMATION</small><h2>Store policies</h2></div></div><p className="sv-muted">Write and review your actual business commitments. Blank policies display a not-yet-published notice; Online return requests close seven days after recorded delivery. Keep the published policy consistent with this window.</p><div className="sv-commerce-policies">{[["shipping","Shipping & delivery policy"],["returns","Returns & cancellations policy"],["privacy","Privacy policy"]].map(([key,title])=><label key={key}>{title}<textarea rows={6} maxLength={12000} value={settings.policies[key]||""} onChange={e=>updatePolicy(key,e.target.value)} placeholder={"Enter your "+title.toLowerCase()+"..."}/></label>)}</div><button className="sv-primary" disabled={busy||loading||!settingsReady}>{busy?"Saving…":"Save store configuration"}</button>{settingsDirty&&<small role="status">Unsaved configuration changes</small>}</fieldset></form>}
 </div>;
}

function pinList(text){
 const tokens=text.split(/[\s,;]+/).filter(Boolean);
 const pins=[...new Set(tokens)];
 const invalid=pins.filter(p=>! /^[1-9]\d{5}$/.test(p));
 return {pins,duplicates:tokens.length-pins.length,error:invalid.length?"Invalid PINs: "+invalid.slice(0,5).join(", "):pins.length>1000?"Use at most 1,000 unique PINs.":""};
}

function CoverageTools({pinText,change,shipping,busy}){
 const [batch,setBatch]=useState(""),[pin,setPin]=useState(""),[amount,setAmount]=useState("");
 const current=pinList(pinText),incoming=pinList(batch);
 const existing=new Set(current.pins),group=new Set(incoming.pins);
 const add=incoming.pins.filter(p=>!existing.has(p));
 const remove=current.pins.filter(p=>group.has(p));
 const blocked=(shipping.zoneText||"").split(/\r?\n/).some(row=>group.has(row.split(",")[0].trim()));
 const disabled=busy||!!current.error||!!incoming.error;
 function apply(next){change(next.join(", "));setBatch("")}
 const rate=value=>value==null||value===""?null:Number(value);
 const threshold=rate(shipping.freeShippingThreshold);
 const quote=pin&&amount!==""&&!current.error&&Number.isFinite(Number(amount))&&Number(amount)>=0?
  shippingQuote({shipping:{...shipping,pincodes:current.pins,flatRate:rate(shipping.flatRate),freeShippingThreshold:threshold}},pin,Number(amount)):null;
 return <fieldset className="wide sv-zone" onKeyDown={e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT")e.preventDefault()}}>
  <legend>Bulk PIN management</legend>
  <p role="status">{current.pins.length} unique PINs · {current.duplicates} duplicates ignored</p>
  {current.error&&<p role="alert">{current.error}</p>}
  <label>Paste PIN codes<textarea data-pending={batch.trim()?"yes":"no"} rows={3} value={batch} onChange={e=>setBatch(e.target.value)} placeholder="Separate with spaces, commas or new lines"/></label>
  {incoming.error&&<p role="alert">{incoming.error}</p>}
  {blocked&&<p>Remove the matching delivery area details before removing those PINs.</p>}
  {existing.size+add.length>1000&&<p role="alert">Adding this batch would exceed 1,000 PINs.</p>}
  <button className="outline" type="button" disabled={disabled||!add.length||existing.size+add.length>1000} onClick={()=>apply([...existing,...add])}>Add {add.length} new PINs</button>
  <button className="outline" type="button" disabled={disabled||blocked||!remove.length} onClick={e=>{if(e.currentTarget.form.querySelector('[data-zone-dirty="yes"]')){window.alert("Apply or discard delivery area edits first.");return}if(window.confirm("Remove "+remove.length+" PINs from draft coverage?"))apply(current.pins.filter(p=>!group.has(p)))}}>Remove {remove.length} matching PINs</button>
  <button className="outline" type="button" disabled={!batch||busy} onClick={()=>setBatch("")}>Clear batch</button>
  <p>Save store configuration to publish coverage changes.</p>
  <h3>Preview draft shipping</h3>
  <label>Test PIN<input inputMode="numeric" maxLength={6} value={pin} onChange={e=>setPin(e.target.value)}/></label>
  <label>Test subtotal (₹)<input inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value.trim())}/></label>
  <p role="status">{!quote?"Enter a PIN and valid subtotal.":threshold!==null&&threshold<=0?"Use a positive threshold or leave it blank.":!quote.available?quote.reason:"Shipping ₹"+quote.shipping+(quote.freeShippingApplied?" · Free shipping threshold reached":"")}</p>
 </fieldset>;
}
