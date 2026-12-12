import {ALL_SIZES} from "../api/product-variants.js";
// Persist only SKU, size and count; never store buyer data or prices.
export const MAX_CART_LINES=20;
export const MAX_CART_UNITS=30;
export function validateCart(value){
 if(!Array.isArray(value))return [];
 const keys=new Set();let acceptedUnits=0;
 return value.slice(0,MAX_CART_LINES).flatMap(item=>{
  const code=typeof item?.code==="string"?item.code:"";
  const size=item?.size;
  const quantity=item?.quantity;
  const key=code+"|"+size;
  if(!/^[A-Za-z0-9_-]{1,40}$/.test(code)||!ALL_SIZES.includes(size)||
     !Number.isInteger(quantity)||quantity<1||quantity>10||keys.has(key)||acceptedUnits+quantity>MAX_CART_UNITS)return [];
  keys.add(key);acceptedUnits+=quantity;
  return [{code,size,quantity}];
 });
}
export function cartUnits(cart){return cart.reduce((sum,row)=>sum+row.quantity,0)}
export function addCartLine(cart,code,size){
 const cleaned=validateCart(cart);
 if(cartUnits(cleaned)>=MAX_CART_UNITS)return cleaned;
 const matching=cleaned.find(item=>item.code===code&&item.size===size);
 if(matching)return cleaned.map(item=>item!==matching?item:{...item,quantity:Math.min(10,item.quantity+1,MAX_CART_UNITS-cartUnits(cleaned)+item.quantity)});
 if(cleaned.length>=MAX_CART_LINES)return cleaned;
 return [...cleaned,...validateCart([{code,size,quantity:1}])];
}

/** Add the requested number of units without exceeding the existing cart limits. */
export function addCartQuantity(cart,code,size,quantity){
 const cleaned=validateCart(cart);
 if(!Number.isInteger(quantity)||quantity<1)return cleaned;
 const matching=cleaned.find(item=>item.code===code&&item.size===size);
 const remaining=Math.min(MAX_CART_UNITS-cartUnits(cleaned),matching?10-matching.quantity:10);
 if(remaining<1||(!matching&&cleaned.length>=MAX_CART_LINES))return cleaned;
 const extra=Math.min(quantity,remaining);
 if(matching)return cleaned.map(item=>item===matching?{...item,quantity:item.quantity+extra}:item);
 return [...cleaned,...validateCart([{code,size,quantity:extra}])];
}
