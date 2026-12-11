import test from "node:test";
import assert from "node:assert/strict";
import {trackingInput,trackingResponse} from "../api/order-tracking.js";
const order={_id:"507f1f77bcf86cd799439011",phone:"9999999999",name:"Secret Customer",address:"Private address",pincode:"209725",items:[{name:"Rose Attar",size:"6 ml",quantity:2,unitPrice:349}],status:"Packed",total:770,subtotal:698,shipping:72,paymentMethod:"COD",paymentStatus:"Unpaid",createdAt:new Date("2026-12-10T00:00:00Z"),updatedAt:new Date("2026-12-11T00:00:00Z")};
test("tracking requires a valid reference and mobile number",()=>{
 assert.deepEqual(trackingInput({orderId:"507f1f77bcf86cd799439011",phone:"9999999999"}),{orderId:"507f1f77bcf86cd799439011",phone:"9999999999"});
 for(const body of [{orderId:"bad",phone:"9999999999"},{orderId:"507f1f77bcf86cd799439011",phone:"abc"},{orderId:123,phone:"9999999999"},{},null])assert.equal(trackingInput(body),null);
});
test("tracking requires exact checkout phone match",()=>{
 assert.equal(trackingResponse(order,"8888888888"),null);
 assert.equal(trackingResponse(null,"9999999999"),null);
 assert.equal(trackingResponse(order,"9999999999").status,"Packed");
});
test("tracking never leaks personal delivery information or payment details",()=>{
 const result=trackingResponse(order,"9999999999");
 assert.equal(result.total,770);
 assert.equal(result.paymentMethod,"COD");
 for(const field of ["phone","name","address","pincode","city","state","notes"])assert.equal(Object.hasOwn(result,field),false,field);
 assert.deepEqual(result.items,[{name:"Rose Attar",size:"6 ml",quantity:2}]);
});
test("cancelled orders remain visible with cancelled status",()=>{
 assert.equal(trackingResponse({...order,status:"Cancelled"},"9999999999").status,"Cancelled");
});
