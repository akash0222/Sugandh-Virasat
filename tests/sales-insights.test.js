import test from "node:test";
import assert from "node:assert/strict";
import {salesReportCsv} from "../src/sales-report-csv.js";
import {salesWindow,orderSalesPipeline,summarizeSales,lowStockProducts} from "../api/sales-insights.js";
test("sales range rejects invalid user input and uses actual date boundaries",()=>{
 const now=new Date("2026-12-11T10:00:00Z");
 assert.deepEqual(salesWindow("all",now),{});
 assert.equal(salesWindow("30",now).createdAt.$gte.toISOString(),"2026-11-11T10:00:00.000Z");
 assert.equal(salesWindow("7",now).createdAt.$gte.toISOString(),"2026-12-04T10:00:00.000Z");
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

test("period trends use IST dates and bound all-time history",()=>{
 const daily=orderSalesPipeline({}, "7")[1].$facet.trend;
 const monthly=orderSalesPipeline({}, "all")[1].$facet.trend;
 assert.equal(daily[1].$group._id.$dateToString.timezone,"Asia/Kolkata");
 assert.equal(daily[1].$group._id.$dateToString.format,"%Y-%m-%d");
 assert.equal(monthly[1].$group._id.$dateToString.format,"%Y-%m");
 assert.equal(monthly[3].$limit,24);
 assert.equal(orderSalesPipeline({})[1].$facet.bestSellers[3].$group._id,"$items.code");
});
test("status and average report metrics use delivered order totals",()=>{
 const trend=[{period:"2026-12-18",orders:3,delivered:2,cancelled:1,deliveredValue:401}];
 const report=summarizeSales({summary:[{_id:"Delivered",count:2,value:401},{_id:"Cancelled",count:1,value:900}],trend},[]);
 assert.equal(report.averageDeliveredOrderValue,200.5);
 assert.deepEqual(report.trend,trend);
 assert.equal(report.orderStatuses.find(r=>r.status==="Shipped").count,0);
 assert.equal(report.orderStatuses.find(r=>r.status==="Cancelled").count,1);
 assert.equal(summarizeSales(undefined,[]).averageDeliveredOrderValue,0);
});
test("aggregate CSV neutralizes spreadsheet formulas and escapes quotes",()=>{
 const csv=salesReportCsv({totalOrders:2,bestSellers:[{name:'=SUM(1,2)',code:'SV"1',units:1,value:2}]},'7','2026-12-18');
 assert.ok(csv.includes('"\'=SUM(1,2)"'));
 assert.ok(csv.includes('"SV""1"'));
 assert.ok(csv.includes('"7 days"'));
 assert.ok(csv.includes("cash collection is not verified"));
});
