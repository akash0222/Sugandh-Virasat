// Identify the one sellable pack eligible for a one-click add on a product card.
// Products with multiple sellable packs require an explicit size choice.
export function sellableSizes(product){
 return (product?.sizes||[]).filter(size=>product.showPrice===true&&
  typeof product.prices?.[size]==="number"&&product.prices[size]>0&&
  product.trackInventory===true&&product.availability?.[size]===true&&
  (product.maxOrderQuantity?.[size]??0)>0);
}
export function quickAddVariant(product){
 const sizes=sellableSizes(product);
 return sizes.length===1?sizes[0]:null;
}
export function quickAddRemaining(product,size,cart,{maxUnits=30,maxLines=20}={}){
 if(!size)return 0;
 const row=cart.find(item=>item.code===product.code&&item.size===size);
 if(!row&&cart.length>=maxLines)return 0;
 const used=cart.reduce((sum,item)=>sum+item.quantity,0);
 return Math.max(0,Math.min(10-(row?.quantity||0),maxUnits-used,
  (product.maxOrderQuantity?.[size]??0)-(row?.quantity||0)));
}

// Preserve catalogue order for ties. A missing explicit choice is never replaced.
export function lowestPack(product,{pack="",minPrice="",maxPrice=""}={}){
 const prices=product?.prices;
 let best="";
 for(const size of sellableSizes(product)){
  const price=prices[size];
  if((pack&&size!==pack)||!Number.isFinite(price))continue;
  if((minPrice!==""&&price<Number(minPrice))||(maxPrice!==""&&price>Number(maxPrice)))continue;
  if(!best||price<prices[best])best=size;
 }
 return best;
}

// Never substitute another bottle when a previously selected variant has gone away.
export function detailSize(product,requested){
 if(!product)return "";
 if(requested)return product.sizes?.includes(requested)?requested:"";
 return lowestPack(product)||product.sizes?.[0]||"";
}
