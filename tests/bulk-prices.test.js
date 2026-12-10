import test from "node:test";
import assert from "node:assert/strict";
import {bulkPricePlan} from "../api/bulk-prices.js";
const ids=["507f1f77bcf86cd799439011","507f1f77bcf86cd799439012"];
const records=()=>[
 {code:"SV-001",sizes:["3 ml","6 ml","12 ml"],prices:{"3 ml":150,"6 ml":250,"12 ml":400},showPrice:false},
 {code:"SV-002",sizes:["6 ml"],prices:{"6 ml":300},showPrice:true}
];
const payload=(overrides={})=>({ids,prices:{},visibility:"keep",...overrides});

test("bulk prices update only filled size amounts and preserve unrelated values",()=>{
 const plan=bulkPricePlan(payload({prices:{"6 ml":"349.50"}}),records());
 assert.equal(plan.error,undefined);
 assert.equal(plan.update.$set["prices.6 ml"],349.5);
 assert.equal(plan.update.$set["prices.3 ml"],undefined);
 assert.equal(plan.update.$set.showPrice,undefined);
 assert.deepEqual(Object.keys(plan.update.$set).sort(),["prices.6 ml","updatedAt"]);
});
test("bulk visibility can be hidden without changing prices",()=>{
 const plan=bulkPricePlan(payload({visibility:"hide"}),records());
 assert.equal(plan.update.$set.showPrice,false);
 assert.equal(Object.keys(plan.update.$set).length,2);
});
test("bulk visibility shows only when all selected products have complete prices",()=>{
 const yes=bulkPricePlan(payload({visibility:"show"}),records());
 assert.equal(yes.update.$set.showPrice,true);
 const incomplete=records();delete incomplete[0].prices["12 ml"];
 assert.match(bulkPricePlan(payload({visibility:"show"}),incomplete).error,/all available sizes/);
 const completed=bulkPricePlan(payload({visibility:"show",prices:{"12 ml":"599"}}),incomplete);
 assert.equal(completed.update.$set.showPrice,true);
});
test("rejects malformed IDs, duplicate IDs, missing products and oversized batches",()=>{
 assert.ok(bulkPricePlan(payload({ids:[ids[0],ids[0]]}),records()).error);
 assert.ok(bulkPricePlan(payload({ids:["bad"]}),records()).error);
 assert.ok(bulkPricePlan(payload({ids:[]}),[]).error);
 assert.ok(bulkPricePlan(payload({ids:Array(101).fill(ids[0])}),records()).error);
 assert.ok(bulkPricePlan(payload({visibility:"hide"}),records().slice(0,1)).error);
});
test("rejects invalid amount and invalid visibility without partial updates",()=>{
 for(const value of ["-1","0","0.00","2.333","1e5","NaN","Infinity","10000000",{},true]){
  assert.ok(bulkPricePlan(payload({prices:{"3 ml":value}}),records()).error,String(value));
 }
 assert.equal(bulkPricePlan(payload({prices:{"3 ml":"0.50"}}),records()).update.$set["prices.3 ml"],0.5);
 assert.ok(bulkPricePlan(payload({visibility:"surprise"}),records()).error);
 assert.ok(bulkPricePlan(payload({prices:{"100 ml":"10"}}),records()).error);
 assert.ok(bulkPricePlan(payload(),records()).error);
});
