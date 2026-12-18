import {searchThumbnail,storefrontMedia} from "./catalogue-media.js";
import {attributes} from "../api/merchandising.js";
export const photosOf=p=>[...new Set([p.imageUrl,...(p.gallery||[])].map(x=>x?.trim()).filter(Boolean))];
export const missingDetails=p=>Object.entries(attributes).filter(([key])=>!p[key]?.trim()).map(([,label])=>label);
export function packReview(p){
 const packs=(p.sizes||[]).map(size=>{
  const match=/^(\d+) (ml|sticks|cones)$/.exec(size);
  const price=Number(p.prices?.[size]);
  if(!match||!Number.isFinite(price)||price<=0)return null;
  return {size,amount:Number(match[1]),unit:match[2].replace(/s$/,""),paise:Math.round(price*100)};
 }).filter(Boolean).sort((a,b)=>a.amount-b.amount);
 return packs.map(pack=>{
  const alternatives=packs.filter(s=>s.unit===pack.unit&&s.amount<pack.amount&&pack.amount%s.amount===0)
   .map(s=>({size:s.size,count:pack.amount/s.amount,cost:s.paise*(pack.amount/s.amount)}))
   .filter(s=>s.cost<pack.paise).sort((a,b)=>a.cost-b.cost);
  return {...pack,alternative:alternatives[0]};
 });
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
