// Store coupons are server-authoritative, one redemption per verified customer.
// Counts and redemption records are reserved in the same transaction as an order.
export const couponCode=value=>typeof value==="string"&&/^[A-Z0-9][A-Z0-9_-]{3,19}$/.test(value.trim().toUpperCase())?value.trim().toUpperCase():null;
const numeric=value=>typeof value==="number"||(typeof value==="string"&&/^\d+(?:\.\d+)?$/.test(value.trim()))?Number(value):NaN;
const precisePaise=value=>Math.abs(value-Math.round(value*100)/100)<1e-9;
export function validateCoupon(input){
 if(!input||typeof input!=="object"||Array.isArray(input))return {error:"Invalid coupon"};
 const code=couponCode(input.code),type=input.type,value=numeric(input.value),minimumSubtotal=numeric(input.minimumSubtotal),maxUses=numeric(input.maxUses);
 if(!code)return {error:"Coupon code must have 4–20 letters, numbers, hyphens or underscores"};
 if(!["percent","fixed"].includes(type))return {error:"Choose percentage or fixed amount"};
 if(!Number.isFinite(value)||value<=0||value>10000||!precisePaise(value)||type==="percent"&&value>100)return {error:"Enter a valid discount"};
 if(!Number.isFinite(minimumSubtotal)||minimumSubtotal<0||minimumSubtotal>10000000||!precisePaise(minimumSubtotal))return {error:"Invalid minimum order amount"};
 if(!Number.isInteger(maxUses)||maxUses<1||maxUses>100000)return {error:"Usage limit must be 1–100,000"};
 if(typeof input.active!=="boolean")return {error:"Invalid coupon status"};
 if(typeof input.startsAt!=="string"||!input.startsAt.trim()||typeof input.expiresAt!=="string"||!input.expiresAt.trim())return {error:"Enter valid start and expiry dates"};
 const start=new Date(input.startsAt),end=new Date(input.expiresAt);
 if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)return {error:"Enter valid start and expiry dates"};
 return {coupon:{listed:input.listed===true,code,type,value,minimumSubtotal,maxUses,active:input.active,startsAt:start,expiresAt:end}};
}
export function couponDiscount(coupon,subtotal,at=new Date()){
 const cents=Math.round(Number(subtotal)*100);
 if(!coupon||!coupon.active||!Number.isFinite(cents)||cents<=0)return {error:"Coupon unavailable"};
 if(at<new Date(coupon.startsAt)||at>=new Date(coupon.expiresAt))return {error:"Coupon is not currently valid"};
 if((coupon.usedCount||0)>=coupon.maxUses)return {error:"Coupon usage limit reached"};
 if(cents<Math.round(coupon.minimumSubtotal*100))return {error:"Minimum order amount not met"};
 const discount=Math.min(cents,coupon.type==="percent"?Math.round(cents*coupon.value/100):Math.round(coupon.value*100));
 if(discount<=0)return {error:"Discount unavailable"};
 return {discount:discount/100,code:coupon.code};
}
