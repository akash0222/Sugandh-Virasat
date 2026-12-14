import {parseZones} from "./merchandising.js";
import {isPlaceholder} from "./policy-text.js";
import {ALL_SIZES} from "./product-variants.js";
export const SIZES=ALL_SIZES;
export const defaultCommerce=()=>({
 shipping:{enabled:false,flatRate:null,freeShippingThreshold:null,pincodes:[]},
 policies:{shipping:"",returns:"",privacy:""}
});
const cents=x=>Math.round(x*100);
const price=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=9999999&&Math.abs(x*100-cents(x))<1e-6;
export function validateCommerce(value){
 if(!value||typeof value!=="object"||Array.isArray(value))return {error:"Invalid settings"};
 const ship=value.shipping,pol=value.policies;
 if(!ship||typeof ship!=="object"||Array.isArray(ship)||!pol||typeof pol!=="object"||Array.isArray(pol))return {error:"Missing settings"};
 const pinInput=ship.pincodes;
 if(!Array.isArray(pinInput)||pinInput.length>1000)return {error:"Enter up to 1,000 serviceable PIN codes"};
 const pincodes=[...new Set(pinInput.map(x=>typeof x==="string"?x.trim():""))];
 if(pincodes.some(x=>!/^[1-9]\d{5}$/.test(x)))return {error:"All delivery PIN codes must have six digits"};
 const zoneText=ship.zoneText??"";
 if(!parseZones(zoneText,pincodes))return {error:"Use one row per serviceable PIN with city, state and optional minimum and maximum days (0–99)."};
 const flat=ship.flatRate===null||ship.flatRate===""?null:Number(ship.flatRate);
 const threshold=ship.freeShippingThreshold===null||ship.freeShippingThreshold===""?null:Number(ship.freeShippingThreshold);
 if(flat!==null&&!price(flat))return {error:"Enter a valid shipping fee"};
 if(threshold!==null&&(!price(threshold)||threshold===0))return {error:"Enter a valid free-shipping threshold"};
 if(ship.enabled===true&&(flat===null||pincodes.length===0))return {error:"Add a shipping fee and at least one delivery PIN before enabling checkout"};
 const policies={};
 for(const field of ["shipping","returns","privacy"]){
  if(typeof pol[field]!=="string"||pol[field].length>12000)return {error:"Invalid "+field+" policy"};
  if(isPlaceholder(pol[field]))return {error:"Replace the draft "+field+" policy with approved text before saving."};
  policies[field]=pol[field].trim();
 }
 if(ship.enabled===true&&Object.values(policies).some(value=>!value))return {error:"Publish shipping, returns and privacy policies before enabling COD checkout"};
 return {settings:{shipping:{enabled:ship.enabled===true,flatRate:flat,freeShippingThreshold:threshold,pincodes,...(zoneText?{zoneText}:{})},policies}};
}
export function shippingQuote(settings,pincode,subtotal){
 const ship=settings?.shipping||defaultCommerce().shipping;
 if(!ship.enabled)return {available:false,reason:"COD delivery is not yet configured for online orders"};
 if(!/^[1-9]\d{5}$/.test(String(pincode||"")))return {available:false,reason:"Enter a valid six-digit PIN code"};
 if(!ship.pincodes?.includes(String(pincode)))return {available:false,reason:"COD delivery is not available at this PIN code"};
 if(!price(ship.flatRate)||!price(subtotal))return {available:false,reason:"Shipping rate unavailable"};
 const free=ship.freeShippingThreshold!==null&&ship.freeShippingThreshold!==undefined&&subtotal>=ship.freeShippingThreshold;
 return {available:true,shipping:free?0:ship.flatRate,freeShippingApplied:free};
}
export function stockInput(value,sizes){
 if(value.trackInventory!==true)return {trackInventory:false,stock:{}};
 const result={};
 if(!Array.isArray(sizes)||!sizes.length)return null;
 for(const size of sizes){
  const n=value.stock?.[size];
  if(!SIZES.includes(size)||!Number.isInteger(n)||n<0||n>1000000)return null;
  result[size]=n;
 }
 return {trackInventory:true,stock:result};
}
