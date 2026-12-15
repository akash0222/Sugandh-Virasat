import {ALL_SIZES} from "./product-variants.js";
export const priceSizes=ALL_SIZES;
const validAmount=raw=>{
 if(typeof raw!=="number"&&typeof raw!=="string")return null;
 const str=String(raw).trim();
 if(!/^(?:0\.\d{1,2}|[1-9]\d{0,6}(?:\.\d{1,2})?)$/.test(str))return null;
 const value=Number(str);
 return Number.isFinite(value)&&value>0&&value<=9999999?value:null;
};
// Build an identical, narrow $set for all selected products. Never overwrite
// other fields and never erase prices that were not explicitly provided.
export function bulkPricePlan(payload,products){
 if(!payload||typeof payload!=="object"||Array.isArray(payload))return {error:"Invalid request"};
 const {ids,prices={},visibility="keep"}=payload;
 if(!Array.isArray(ids)||!ids.length||ids.length>100||ids.some(id=>typeof id!=="string"||!/^[a-f\d]{24}$/i.test(id))||new Set(ids).size!==ids.length)
  return {error:"Select 1 to 100 unique products"};
 if(!["keep","show","hide"].includes(visibility))return {error:"Invalid price visibility"};
 if(!prices||typeof prices!=="object"||Array.isArray(prices)||Object.keys(prices).some(k=>!priceSizes.includes(k)))return {error:"Invalid price fields"};
 if(!products||products.length!==ids.length)return {error:"One or more selected products no longer exist"};
 const values={};
 for(const [size,raw] of Object.entries(prices)){
  if(raw===""||raw===null||raw===undefined)continue;
  const parsed=validAmount(raw);
  if(parsed===null)return {error:"Enter a valid positive INR price (max 2 decimal places) for "+size};
  if(products.some(p=>!p.sizes?.includes(size)))return {error:"Choose a pack size shared by every selected product"};
  values[size]=parsed;
 }
 if(!Object.keys(values).length&&visibility==="keep")return {error:"Enter at least one price or change visibility"};
 if(visibility==="show"){
  const incomplete=products.find(p=>(p.sizes||[]).some(size=>!priceSizes.includes(size)||!Number.isFinite(values[size]??p.prices?.[size])||(values[size]??p.prices?.[size])<=0));
  if(incomplete)return {error:"Add prices for all available sizes before showing prices (first incomplete: "+incomplete.code+")"};
 }
 const update={$set:{updatedAt:new Date()}};
 for(const [size,amount] of Object.entries(values))update.$set["prices."+size]=amount;
 if(visibility!=="keep")update.$set.showPrice=visibility==="show";
 return {update,updatedPrices:values,visibility};
}
