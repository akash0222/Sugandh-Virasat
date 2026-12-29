import {searchThumbnail,storefrontMedia} from "./catalogue-media.js";
import {ALL_SIZES} from "../api/product-variants.js";
import {attributes} from "../api/merchandising.js";
export const photosOf=p=>[...new Set([p.imageUrl,...(p.gallery||[])].map(x=>x?.trim()).filter(Boolean))];
export const missingDetails=p=>Object.entries(attributes).filter(([key])=>!p[key]?.trim()).map(([,label])=>label);
// Quote an exact equivalent at catalogue prices. Stock and basket limits are separate.
function cheaperMix(pack,packs){
 const smaller=packs.filter(s=>s.unit===pack.unit&&s.amount<pack.amount);
 if(!smaller.length)return;
 const best=new Map([[0,{cost:0,parts:[]}]]);
 for(const part of smaller){
  for(let n=part.amount;n<=pack.amount;n++){
   const prev=best.get(n-part.amount);
   if(!prev)continue;
   const cost=prev.cost+part.paise,old=best.get(n);
   if(cost>=pack.paise||old&&(old.cost<cost||old.cost===cost&&old.parts.length<=prev.parts.length+1))continue;
   best.set(n,{cost,parts:[...prev.parts,part.size]});
  }
 }
 const match=best.get(pack.amount);
 if(!match)return;
 const parts=[...new Set(match.parts)].reverse().map(size=>({size,count:match.parts.filter(s=>s===size).length}));
 return parts.length===1?{...parts[0],cost:match.cost}:{parts,cost:match.cost};
}
export function packReview(p){
 const packs=(p.sizes||[]).map(size=>{
  const match=/^(\d+) (ml|sticks|cones)$/.exec(size);
  const price=Number(p.prices?.[size]);
  if(!match||!ALL_SIZES.includes(size)||!Number.isFinite(price)||Math.round(price*100)<1)return null;
  return {size,amount:Number(match[1]),unit:match[2].replace(/s$/,""),paise:Math.round(price*100)};
 }).filter(Boolean).sort((a,b)=>a.amount-b.amount);
 return packs.map(pack=>({...pack,alternative:cheaperMix(pack,packs)}));
}
export function merchantImages(p){
 return photosOf(p).filter(url=>/^https:\/\//i.test(url)&&!searchThumbnail(url));
}
export const checks={
 "Fewer than 4 photos":p=>merchantImages(p).length<4,
 "Missing photos":p=>!storefrontMedia(p).imageUrl,
 "Search thumbnails":p=>photosOf(p).some(searchThumbnail),
 "Incomplete details":p=>!p.description?.trim()||missingDetails(p).length>0,
 "Unpublished prices":p=>!p.showPrice||p.sizes.some(s=>!(Number(p.prices?.[s])>0)),
 "Review pack prices":p=>packReview(p).some(r=>r.alternative)
};
export const commonSizes=items=>items.length?items[0].sizes.filter(size=>items.every(p=>p.sizes.includes(size))):[];
