// Merchant-controlled storefront messages. No unverified offers or stock claims are seeded.
export const defaultStorefrontContent=()=>({announcement:{enabled:false,text:""},banners:[]});
const safeText=(value,max)=>typeof value==="string"&&value.trim().length<=max?value.trim():null;
const validImage=value=>{
 if(value==="")return true;
 try{const parsed=new URL(value);return parsed.protocol==="https:"&&Boolean(parsed.hostname)&&value.length<=600}
 catch{return false}
};
export function validateStorefrontContent(body){
 if(!body||typeof body!=="object"||Array.isArray(body))return {error:"Invalid storefront configuration"};
 const announcement=body.announcement;
 if(!announcement||typeof announcement!=="object"||typeof announcement.enabled!=="boolean")return {error:"Invalid announcement"};
 const text=safeText(announcement.text,180);
 if(text===null||(announcement.enabled&&!text))return {error:"Enter an announcement of up to 180 characters"};
 if(!Array.isArray(body.banners)||body.banners.length>5)return {error:"Create no more than five promotional banners"};
 const banners=[],ids=new Set();
 for(const banner of body.banners){
  if(!banner||typeof banner!=="object"||typeof banner.enabled!=="boolean")return {error:"Invalid banner"};
  const id=safeText(banner.id,80),title=safeText(banner.title,90),subtitle=safeText(banner.subtitle,220),imageUrl=safeText(banner.imageUrl,600),href=safeText(banner.href,100);
  if(!id||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||ids.has(id)||title===null||subtitle===null||imageUrl===null||href===null)return {error:"Invalid banner fields"};
  if(banner.enabled&&!title)return {error:"Active banners need a title"};
  if(!validImage(imageUrl))return {error:"Use a valid HTTPS image URL"};
  if(!/^#(?:home|shop|gallery|about|contact)$/.test(href))return {error:"Banner link must point to an approved storefront page"};
  ids.add(id);banners.push({id,title,subtitle,imageUrl,href,enabled:banner.enabled});
 }
 return {content:{announcement:{enabled:announcement.enabled,text},banners}};
}
