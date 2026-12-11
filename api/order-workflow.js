export const statusTransitions={
 New:["Confirmed","Cancelled"],
 Confirmed:["Packed","Cancelled"],
 Packed:["Shipped","Cancelled"],
 Shipped:["Delivered"],
 Delivered:[],
 Cancelled:[]
};
export function canTransition(from,to){
 return typeof from==="string"&&typeof to==="string"&&
  (from===to||statusTransitions[from]?.includes(to)===true);
}
export function canRestockOnCancellation(from,order){
 return from!=="Cancelled"&&from!=="Delivered"&&from!=="Shipped"&&order?.stockReserved===true;
}
