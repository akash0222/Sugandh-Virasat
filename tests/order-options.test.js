import test from "node:test";
import assert from "node:assert/strict";
import {orderOptions} from "../api/order-options.js";
import {matchesSearch} from "../src/catalogue-discovery.js";

test("return period uses actual delivery, ignoring subsequent edits",()=>{
 const at=new Date("2026-12-01T10:00:00Z"),end=at.getTime()+7*86400000;
 const order={status:"Delivered",updatedAt:new Date(end),statusHistory:[{status:"Delivered",at}]};
 assert.equal(orderOptions(order,end).canReturn,true);
 assert.equal(orderOptions(order,end+1).canReturn,false);
 assert.equal(orderOptions({...order,statusHistory:[]},end).returnUntil,null);
 assert.equal(orderOptions(order,at.getTime()-1).canReturn,false);
});
test("only pre-dispatch orders without prior requests can request cancellation",()=>{
 for(const status of ["New","Confirmed","Packed"])assert.ok(orderOptions({status}).canRequestCancellation);
 for(const status of ["Shipped","Cancelled","Delivered"])assert.ok(!orderOptions({status}).canRequestCancellation);
 assert.equal(orderOptions({status:"New",cancellation:{status:"Requested"}}).canRequestCancellation,false);
});
test("hyphenated fragrance searches reject unrelated words containing a single letter",()=>{
 assert.equal(matchesSearch({name:"Gulab Jal",notes:"Rose water"},"gulab-e"),false);
 assert.equal(matchesSearch({name:"Gulab-e-Shahi"},"gulab-e"),true);
 assert.equal(matchesSearch({name:"Gulab-e-Shahi",category:"Floral"},"flo sha"),true);
});
