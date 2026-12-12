import {CATEGORIES} from "./product-variants.js";

export const defaultBusinessSettings=()=>({
 categories:CATEGORIES.map(name=>({name,enabled:true,imageUrl:""})),
 profile:{displayName:"Sugandh Virasat",supportEmail:"",supportPhone:"",businessAddress:"",gstin:"",invoicePrefix:"SV"}
});
const asText=(s,max)=>typeof s==="string"&&s.trim().length<=max?s.trim():null;
const validHttps=s=>{if(!s)return true;try{return new URL(s).protocol==="https:"}catch{return false}};
export function validateBusinessSettings(input){
 if(!input||typeof input!=="object"||!Array.isArray(input.categories)||!input.profile)return {error:"Invalid business settings"};
 if(input.categories.length!==CATEGORIES.length||new Set(input.categories.map(x=>x.name)).size!==CATEGORIES.length||input.categories.some(x=>!CATEGORIES.includes(x.name)))return {error:"Every existing product category must be included exactly once"};
 const categories=[];
 for(const cat of input.categories){
  const imageUrl=asText(cat.imageUrl,600);
  if(typeof cat.enabled!=="boolean"||imageUrl===null||!validHttps(imageUrl))return {error:"Invalid category settings or image URL"};
  categories.push({name:cat.name,enabled:cat.enabled,imageUrl});
 }
 const p=input.profile,profile={};
 for(const [field,max] of Object.entries({displayName:100,supportEmail:180,supportPhone:30,businessAddress:500,gstin:15,invoicePrefix:12})){
  const text=asText(p[field],max);
  if(text===null)return {error:"Invalid "+field};
  profile[field]=text;
 }
 if(!profile.displayName)return {error:"Business name is required"};
 if(profile.supportEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.supportEmail))return {error:"Invalid support email"};
 if(profile.supportPhone&&!/^\+?[0-9 ()-]{8,30}$/.test(profile.supportPhone))return {error:"Invalid support phone"};
 if(profile.gstin&&!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(profile.gstin.toUpperCase()))return {error:"Invalid GSTIN format"};
 profile.gstin=profile.gstin.toUpperCase();
 if(!/^[A-Za-z0-9-]{1,12}$/.test(profile.invoicePrefix))return {error:"Invoice prefix can contain letters, numbers and hyphens only"};
 return {settings:{categories,profile}};
}
