import test from "node:test";
import assert from "node:assert/strict";
import {canTransition,canRestockOnCancellation,statusTransitions} from "../api/order-workflow.js";

test("COD orders move forward through the approved workflow",()=>{
 const valid=[["New","Confirmed"],["Confirmed","Packed"],["Packed","Shipped"],["Shipped","Delivered"],["New","Cancelled"],["Confirmed","Cancelled"],["Packed","Cancelled"]];
 for(const [from,to] of valid)assert.equal(canTransition(from,to),true,from+" -> "+to);
});
test("skipped, reversed, and terminal order transitions are rejected",()=>{
 const invalid=[["New","Delivered"],["New","Shipped"],["Confirmed","Delivered"],["Packed","New"],["Shipped","Cancelled"],["Delivered","Cancelled"],["Cancelled","New"],["Delivered","Packed"]];
 for(const [from,to] of invalid)assert.equal(canTransition(from,to),false,from+" -> "+to);
 for(const from of Object.keys(statusTransitions))assert.equal(canTransition(from,from),true);
});
test("cancelled stock is restored only when it was reserved before shipping",()=>{
 assert.equal(canRestockOnCancellation("Confirmed",{stockReserved:true}),true);
 assert.equal(canRestockOnCancellation("Packed",{stockReserved:true}),true);
 assert.equal(canRestockOnCancellation("New",{stockReserved:false}),false);
 assert.equal(canRestockOnCancellation("Shipped",{stockReserved:true}),false);
 assert.equal(canRestockOnCancellation("Delivered",{stockReserved:true}),false);
 assert.equal(canRestockOnCancellation("Cancelled",{stockReserved:true}),false);
});
