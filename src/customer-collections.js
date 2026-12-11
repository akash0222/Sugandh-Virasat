// Browser-local product references only: never persist customer details or prices.
export const WISHLIST_LIMIT=40;
export const RECENT_LIMIT=12;
export function sanitizeCodes(value, limit=WISHLIST_LIMIT){
 if(!Array.isArray(value))return [];
 const seen=new Set();
 return value.filter(code=>{
  if(typeof code!=="string"||! /^[A-Za-z0-9_-]{1,64}$/.test(code)||seen.has(code))return false;
  seen.add(code);return true;
 }).slice(0,limit);
}
export function toggleWishlist(codes,code){
 const clean=sanitizeCodes(codes);
 if(!sanitizeCodes([code]).length)return clean;
 return clean.includes(code)?clean.filter(c=>c!==code):[code,...clean].slice(0,WISHLIST_LIMIT);
}
export function recordView(codes,code){
 if(!sanitizeCodes([code]).length)return sanitizeCodes(codes,RECENT_LIMIT);
 return [code,...sanitizeCodes(codes,RECENT_LIMIT).filter(c=>c!==code)].slice(0,RECENT_LIMIT);
}
export function resolveCodes(codes,products){
 const byCode=new Map(products.map(p=>[p.code,p]));
 return sanitizeCodes(codes).map(code=>byCode.get(code)).filter(Boolean);
}
