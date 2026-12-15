// Older clients omit the review. Always calculate order prices on the server.
export function matchesReview(review,order){
 if(review===undefined)return true;
 return ["subtotal","shipping","discount","total"].every(key=>
  Number.isSafeInteger(review?.[key])&&review[key]===Math.round(order[key]*100));
}
export function reviewInPaise(subtotal,shipping,discount){
 const items=Math.round(subtotal*100),fee=Math.round(shipping*100),saving=Math.round(discount*100);
 return {subtotal:items,shipping:fee,discount:saving,total:items+fee-saving};
}
