export function unitPrice(size,price){
 const parts=/^(\d+) (ml|sticks|cones)$/.exec(size);
 if(!parts||!Number(parts[1])||!Number.isFinite(price)||price<=0)return null;
 return {unit:parts[2].replace(/s$/,""),value:price/Number(parts[1])};
}
export function bestPack(product,sizes){
 if(!product.showPrice)return null;
 const rows=sizes.map(size=>({size,...unitPrice(size,product.prices?.[size])}))
  .filter(r=>r.unit).sort((a,b)=>a.value-b.value);
 if(rows.length<2||rows.some(r=>r.unit!==rows[0].unit)||rows[0].value.toFixed(2)===rows[1].value.toFixed(2))return null;
 return rows[0];
}
