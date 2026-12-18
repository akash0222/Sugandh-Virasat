import {isPlaceholder} from "./policy-text.js";

// Evaluate the same public product and delivery fields that customers receive.
// A configuration check cannot confirm an external login or a courier pickup.
export function launchChecks({items=[],config={},auth={},profile,activeCount=items.length}){
 const checks=[];
 function add(title,ok,detail,section,required=true){
  checks.push({title,ok:Boolean(ok),detail,section,required});
 }
 let packs=0,products=0;
 for(const p of items){
  const available=(Array.isArray(p.sizes)?p.sizes:[]).filter(size=>p.showPrice===true&&
   p.trackInventory===true&&Number.isFinite(p.prices?.[size])&&p.prices[size]>0&&
   p.availability?.[size]===true&&Number.isInteger(p.maxOrderQuantity?.[size])&&p.maxOrderQuantity[size]>0);
  packs+=available.length;
  if(available.length)products++;
 }
 add("Catalogue",packs>0,products+" of "+items.length+" listed products have stock and visible prices. "+packs+" packs available.","products");
 if(activeCount>items.length)add("Catalogue coverage",false,(activeCount-items.length)+" more active products exceed the storefront limit.","products",false);
 const methods=[auth.googleEnabled===true&&"Google",auth.emailEnabled===true&&"email code"].filter(Boolean);
 add("Customer sign-in",methods.length>0,methods.length?"Configured via "+methods.join(" and ")+".":"Configure Google or email sign-in before accepting orders.",null);
 const shipping=config.shipping||{};
 const covered=shipping.deliveryCoverageConfigured===true||Array.isArray(shipping.pincodes)&&shipping.pincodes.some(pin=>/^[1-9]\d{5}$/.test(pin));
 const priced=Number.isFinite(shipping.flatRate)&&shipping.flatRate>=0&&shipping.flatRate<=9999999;
 add("Cash on delivery",shipping.enabled===true&&covered&&priced,
  shipping.enabled!==true?"COD ordering is switched off.":!covered?"No delivery PINs configured.":!priced?"Delivery rate unavailable.":
  "Coverage configured. "+(shipping.flatRate===0?"Free delivery.":"Base delivery charge ₹"+shipping.flatRate+"."),"commerce");
 const missing=["shipping","returns","privacy"].filter(key=>{
  const value=config.policies?.[key];
  return typeof value!=="string"||!value.trim()||isPlaceholder(value);
 });
 add("Store policies",!missing.length,missing.length?"Missing or draft text for "+missing.join(", ")+".":"Shipping, returns and privacy text published.","commerce");
 if(profile!==undefined){
  const complete=["displayName","businessAddress","invoicePrefix","supportEmail","supportPhone"].every(k=>profile?.[k]?.trim());
  add("Order copy details",complete,complete?"Seller details and a reference prefix are set.":"Review the seller name, address, contacts and prefix. Blank seller fields are omitted from order copies.","business",false);
 }
 add("Order emails",auth.emailEnabled===true,auth.emailEnabled?"Email updates available by opt-in.":"Optional updates are off. Customers can track orders in My Account.","business",false);
 return {checks,products,packs,blocked:checks.filter(c=>c.required&&!c.ok).length};
}
