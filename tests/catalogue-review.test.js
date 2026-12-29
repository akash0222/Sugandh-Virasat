import test from "node:test";
import assert from "node:assert/strict";
import {checks,commonSizes,packReview,photosOf} from "../src/catalogue-review.js";
import {unitPrice,bestPack} from "../src/pack-units.js";
import {bulkPricePlan} from "../api/bulk-prices.js";
const rose={sizes:["3 ml","6 ml","12 ml"],showPrice:true,prices:{"3 ml":150,"6 ml":250,"12 ml":600}};
const water={sizes:["100 ml","200 ml"],prices:{"100 ml":200,"200 ml":350}};
test("flags only cheaper combinations for the same total volume",()=>{
 assert.deepEqual(packReview(rose)[2].alternative,{size:"6 ml",count:2,cost:50000});
 assert.equal(checks["Review pack prices"]({...rose,prices:{...rose.prices,"12 ml":500}}),false);
 assert.equal(checks["Review pack prices"](water),false);
});
test("storefront unit rates respect hidden prices, stock and ties",()=>{
 assert.equal(bestPack(rose,rose.sizes).size,"6 ml");
 assert.equal(bestPack(rose,["3 ml","12 ml"]),null);
 assert.equal(bestPack({...rose,showPrice:false},rose.sizes),null);
 assert.equal(bestPack(rose,["6 ml"]),null);
 assert.deepEqual(unitPrice("20 sticks",140),{unit:"stick",value:7});
 assert.deepEqual(unitPrice("10 cones",150),{unit:"cone",value:15});
 assert.equal(unitPrice("3 ml",null),null);
});
test("gallery preserves cover order, removes empty entries and duplicates",()=>{
 assert.deepEqual(photosOf({imageUrl:"a",gallery:[" b ","","a","c"]}),["a","b","c"]);
 assert.equal(checks["Missing photos"](rose),true);
 assert.equal(checks["Missing photos"]({gallery:["https://example.org/a.jpg"]}),false);
});
test("bulk amounts support non-attar variants and reject incompatible selections",()=>{
 const ids=["507f1f77bcf86cd799439011","507f1f77bcf86cd799439012"];
 assert.deepEqual(commonSizes([rose,water]),[]);
 assert.ok(bulkPricePlan({ids,prices:{"3 ml":200}},[rose,water]).error);
 const plan=bulkPricePlan({ids:ids.slice(0,1),prices:{"200 ml":320},visibility:"show"},[water]);
 assert.equal(plan.update.$set["prices.200 ml"],320);
 assert.equal(bulkPricePlan({ids,visibility:"hide"},[rose,water]).update.$set.showPrice,false);
});

import {inspiration} from "../src/scent-inspiration.js";
test("curated scent descriptions yield to merchant edits",()=>{
 const item={code:"SV-001",name:"Gulab-e-Shahi",category:"Floral",description:"A royal rose-inspired fragrance with an elegant floral character."};
 assert.match(inspiration(item),/Rose/);
 for(const edit of [{name:"New"},{description:"Updated"},{category:"Woody"},{scentProfile:"Merchant profile"},{fragranceNotes:"Merchant notes"}]){
  assert.equal(inspiration({...item,...edit}),"");
 }
});

test("mixed packs identify an exact cheaper incense combination in either listing order",()=>{
 const p={sizes:["100 sticks","20 sticks","40 sticks"],prices:{"20 sticks":"100","40 sticks":180,"100 sticks":480}};
 const deal=packReview(p).find(r=>r.size==="100 sticks").alternative;
 assert.deepEqual(deal,{parts:[{size:"40 sticks",count:2},{size:"20 sticks",count:1}],cost:46000});
 assert.equal(checks["Review pack prices"](p),true);
 assert.equal(checks["Review pack prices"]({...p,prices:{...p.prices,"100 sticks":460}}),false);
 assert.equal(checks["Review pack prices"]({...p,prices:{...p.prices,"40 sticks":195}}),false);
 assert.equal(checks["Review pack prices"]({...p,prices:{...p.prices,"20 sticks":""}}),false);
});

test("pack checks keep cones and sticks separate and compare at paise precision",()=>{
 const incense={sizes:["10 cones","20 cones","20 sticks","40 sticks"],prices:{"10 cones":20,"20 cones":40,"20 sticks":100.50,"40 sticks":201}};
 assert.equal(checks["Review pack prices"](incense),false);
 assert.equal(checks["Review pack prices"]({...incense,prices:{...incense.prices,"40 sticks":201.01}}),true);
});
