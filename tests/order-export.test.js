import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {orderCsv} from "../api/order-export.js";

test("COD order export preserves totals, contact and dispatch fields",()=>{
 const csv=orderCsv([{id:"abc",name:"Sample Customer",phone:"9876543210",city:"Delhi",state:"Delhi",pincode:"110001",status:"Shipped",paymentMethod:"COD",total:449,subtotal:400,shipping:49,items:[{name:"Gulab Jal",size:"100 ml",quantity:2}],dispatch:{courier:"Courier",trackingNumber:"TRK-1"}}]);
 for(const expected of ["abc","Gulab Jal","100 ml","449","9876543210","TRK-1"])assert.ok(csv.includes(expected));
});
test("order CSV neutralizes spreadsheet formulas in customer submitted fields",()=>{
 const csv=orderCsv([{id:"abc",name:"=HYPERLINK()",city:"+formula",items:[{name:"@formula",size:"3 ml",quantity:1}],total:100}]);
 assert.ok(csv.includes("'=HYPERLINK()"));
 assert.ok(csv.includes("'+formula"));
});
test("order export rejects unauthenticated requests",async()=>{
 const response=await request(app).get("/api/admin/orders/export");
 assert.equal(response.status,401);
 assert.match(response.headers["cache-control"]||"",/no-store/);
});
