// Only verified-account customers with delivered orders can submit reviews.
// Public content never contains personal identifiers.
export function reviewInput(body){
 const code=typeof body?.code==="string"?body.code.trim():"";
 const text=typeof body?.text==="string"?body.text.trim():"";
 const rating=body?.rating;
 if(!/^[A-Z0-9_-]{3,40}$/.test(code))return {error:"Select a valid product"};
 if(!Number.isInteger(rating)||rating<1||rating>5)return {error:"Choose a rating from 1 to 5"};
 if(text.length<15||text.length>800)return {error:"Write a review between 15 and 800 characters"};
 return {code,rating,text};
}
export function publicReview(doc){
 return {id:String(doc._id),code:doc.code,rating:doc.rating,text:doc.text,
  date:doc.createdAt,verifiedPurchase:true,reviewer:"Verified customer"};
}
export function reviewAverage(items){
 if(!items.length)return {count:0,average:null};
 return {count:items.length,average:Math.round(items.reduce((n,r)=>n+r.rating,0)/items.length*10)/10};
}
