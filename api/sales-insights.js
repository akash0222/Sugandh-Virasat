// Reports are based on persisted COD orders, never sample data.
// Delivered amounts represent order value, not verified cash collection.
export const SALES_WINDOWS=["7","30","90","all"];
export const LOW_STOCK_THRESHOLD=5;
export function salesWindow(value,now=new Date()){
 if(!SALES_WINDOWS.includes(value))return null;
 if(value==="all")return {};
 return {createdAt:{$gte:new Date(now.getTime()-Number(value)*86400000)}};
}
export const SALES_STATUSES=["New","Confirmed","Packed","Shipped","Delivered","Cancelled"];
export function orderSalesPipeline(match,window="30"){
 return [{$match:match},{$facet:{
  summary:[{$group:{_id:"$status",count:{$sum:1},value:{$sum:{$ifNull:["$total",0]}}}}],
  trend:[
   {$match:{createdAt:{$type:"date"}}},
   {$group:{_id:{$dateToString:{date:"$createdAt",format:["all","90"].includes(window)?"%Y-%m":"%Y-%m-%d",timezone:"Asia/Kolkata"}},
    orders:{$sum:1},delivered:{$sum:{$cond:[{$eq:["$status","Delivered"]},1,0]}},
    cancelled:{$sum:{$cond:[{$eq:["$status","Cancelled"]},1,0]}},
    deliveredValue:{$sum:{$cond:[{$eq:["$status","Delivered"]},{$ifNull:["$total",0]},0]}}}},
   {$sort:{_id:-1}},{$limit:window==="all"?24:window==="90"?5:32},{$sort:{_id:1}},
   {$project:{_id:0,period:"$_id",orders:1,delivered:1,cancelled:1,deliveredValue:1}}
  ],
  bestSellers:[
   {$match:{status:"Delivered"}},{$sort:{createdAt:-1}},{$unwind:"$items"},
   {$group:{_id:"$items.code",name:{$first:"$items.name"},units:{$sum:"$items.quantity"},value:{$sum:"$items.lineTotal"}}},
   {$sort:{units:-1,value:-1,_id:1}},{$limit:5},
   {$project:{_id:0,code:"$_id",name:1,units:1,value:1}}
  ]
 }}];
}
export function summarizeSales(facet,inventory){
 const byStatus=Object.fromEntries((facet?.summary||[]).filter(x=>typeof x._id==="string").map(x=>[x._id,x]));
 const count=status=>byStatus[status]?.count||0;
 const amount=status=>byStatus[status]?.value||0;
 const open=["New","Confirmed","Packed","Shipped"];
 return {
  totalOrders:Object.values(byStatus).reduce((sum,s)=>sum+s.count,0),
  openOrders:open.reduce((sum,s)=>sum+count(s),0),
  deliveredOrders:count("Delivered"),
  cancelledOrders:count("Cancelled"),
  deliveredOrderValue:Math.round(amount("Delivered")*100)/100,
  openOrderValue:Math.round(open.reduce((sum,s)=>sum+amount(s),0)*100)/100,
  orderStatuses:[...SALES_STATUSES,...Object.keys(byStatus).filter(status=>!SALES_STATUSES.includes(status))].map(status=>({status,count:count(status),value:Math.round(amount(status)*100)/100})),
  averageDeliveredOrderValue:count("Delivered")?Math.round(amount("Delivered")/count("Delivered")*100)/100:0,
  trend:facet?.trend||[],
  bestSellers:facet?.bestSellers||[],
  lowStock:inventory
 };
}
export function lowStockProducts(products,limit=100){
 const rows=[];
 for(const product of products){
  if(product.trackInventory!==true||product.active===false)continue;
  for(const size of product.sizes||[]){
   const qty=product.stock?.[size];
   if(Number.isInteger(qty)&&qty>=0&&qty<=LOW_STOCK_THRESHOLD){
    rows.push({code:product.code,name:product.name,size,quantity:qty});
   }
  }
 }
 return rows.sort((a,b)=>a.quantity-b.quantity||a.name.localeCompare(b.name)).slice(0,limit);
}
