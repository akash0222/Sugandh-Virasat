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
  const startsAt=banner.startsAt??"",endsAt=banner.endsAt??"";
  if(typeof startsAt!=="string"||typeof endsAt!=="string"||
    (startsAt&&!Number.isFinite(bannerTime(startsAt)))||(endsAt&&!Number.isFinite(bannerTime(endsAt)))||
    (startsAt&&endsAt&&bannerTime(startsAt)>=bannerTime(endsAt)))return {error:"Check banner "+(banners.length+1)+" dates. End time must be after start time (IST)."};
  ids.add(id);banners.push({id,title,subtitle,imageUrl,href,enabled:banner.enabled,startsAt,endsAt});
 }
 return {content:{announcement:{enabled:announcement.enabled,text},banners}};
}

// Merchant-entered wall times are always in India Standard Time.
export function bannerTime(text){
 if(typeof text!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(text))return NaN;
 const utc=Date.parse(text+":00Z");
 if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,16)!==text)return NaN;
 return utc-330*60000;
}
export function bannerStatus(b,now=Date.now()){
 if(!b.enabled)return "Draft";
 if(!b.title?.trim())return "Incomplete";
 const start=b.startsAt?bannerTime(b.startsAt):-Infinity;
 const end=b.endsAt?bannerTime(b.endsAt):Infinity;
 if(!(start<end))return "Invalid dates";
 if(now<start)return "Scheduled";
 return now<end?"Active":"Expired";
}
export function publicContent(data,now=Date.now()){
 const announcement=data?.announcement;
 return {
  announcement:announcement?.enabled?announcement:{enabled:false,text:""},
  banners:(data?.banners||[]).filter(b=>bannerStatus(b,now)==="Active")
 };
}
