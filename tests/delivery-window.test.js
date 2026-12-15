import test from "node:test";
import assert from "node:assert/strict";
import {estimate} from "../src/delivery.js";
test("delivery dates use the Indian calendar and show year rollover",()=>{
 const now=Date.parse("2026-12-29T20:00:00Z");
 assert.match(estimate({available:true,minDays:1,maxDays:2},now),/31 Dec 2026.*1 Jan 2027/);
 assert.equal(estimate({available:true,minDays:0,maxDays:0},now),"Estimated delivery 30 Dec");
});
test("hide estimates for invalid or missing windows",()=>{
 for(const [minDays,maxDays] of [[2,1],[-1,1],[1,100],[null,3],[1.2,2],[2,undefined]])
  assert.equal(estimate({available:true,minDays,maxDays}),"");
});
