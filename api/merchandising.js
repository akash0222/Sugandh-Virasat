export const attributes={fragranceNotes:"Fragrance notes",scentProfile:"Scent profile",longevity:"Longevity",application:"How to use",ingredients:"Ingredients"};
export function productExtras(input){
 const details={};
 for(const key of Object.keys(attributes)){
  const value=input[key]??"";
  if(typeof value!=="string"||value.length>500)return null;
  details[key]=value.trim();
 }
 const raw=input.gallery??[];
 if(!Array.isArray(raw)||raw.length>5)return null;
 try{
  const gallery=[...new Set(raw.map(s=>s.trim()).filter(Boolean))];
  if(gallery.some(s=>s.length>600||new URL(s).protocol!=="https:"))return null;
  return {...details,gallery};
 }catch{return null}
}
export function parseZones(text,pins){
 if(typeof text!=="string"||text.length>100000)return null;
 const zones={};
 for(const line of text.split(/\r?\n/).filter(v=>v.trim())){
  const fields=line.split(",").map(s=>s.trim());
  const [pin,city,state,min,max]=fields;
  if(![3,5].includes(fields.length)||!pins.includes(pin)||zones[pin]||!city||!state||city.length>80||state.length>80)return null;
  if(fields.length===5&&(!/^\d{1,2}$/.test(min)||!/^\d{1,2}$/.test(max)||+max<+min))return null;
  zones[pin]={city,state,...(min?{minDays:+min,maxDays:+max}:{})};
 }
 return zones;
}
