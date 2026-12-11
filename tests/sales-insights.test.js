import test from "node:test";
import assert from "node:assert/strict";
import {salesWindow,orderSalesPipeline,summarizeSales,lowStockProducts} from "../api/sales-insights.js";
test("sales range rejects invalid user input and uses actual date boundaries",()=>{
 const now=new Date("2026-12-11T10:00:00Z");
 assert.deepEqual(salesWindow("all",now),{});
 assert.equal(salesWindow("30",now).createdAt.$gte.toISOString(),"2026-11-11T10:00:00.000Z");
 assert.equal(salesWindow("14",now),null);
});
test("best sellers are calculated from delivered orders only",()=>{
 const pipe=orderSalesPipeline({});
 assert.deepEqual(pipe[1].$facet.bestSellers[0],{$match:{status:"Delivered"}});
 assert.equal(pipe[1].$facet.bestSellers.at(-2).$limit,5);
});
test("report counts exclude cancelled orders from open order value",()=>{
 const data=summarizeSales({summary:[{_id:"New",count:2,value:300},{_id:"Delivered",count:1,value:499},{_id:"Cancelled",count:1,value:999}],bestSellers:[]},[]);
 assert.equal(data.totalOrders,4);
 assert.equal(data.openOrderValue,300);
 assert.equal(data.deliveredOrderValue,499);
 assert.equal(data.cancelledOrders,1);
});
test("low-stock only includes tracked active products and stock by size",()=>{
 const products=[{code:"SV1",name:"Rose",active:true,trackInventory:true,sizes:["3 ml","6 ml"],stock:{"3 ml":0,"6 ml":6}},{code:"SV2",name:"Inactive",active:false,trackInventory:true,sizes:["3 ml"],stock:{"3 ml":1}},{code:"SV3",name:"Not tracked",trackInventory:false,sizes:["3 ml"],stock:{"3 ml":0}}];
 assert.deepEqual(lowStockProducts(products),[{code:"SV1",name:"Rose",size:"3 ml",quantity:0}]);
});
