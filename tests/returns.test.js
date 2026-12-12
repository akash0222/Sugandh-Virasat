import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {returnRequestInput,returnActionInput,publicReturn} from "../api/returns.js";
import {staffAllowed,roleSections} from "../api/staff-access.js";

const requested={status:"Requested",orderTotal:750};
const approved={status:"Approved",orderTotal:750};
const received={status:"Received",orderTotal:750};
test("return reasons have meaningful length and upper limits",()=>{
 assert.deepEqual(returnRequestInput({reason:"The item arrived damaged, please help"}),{reason:"The item arrived damaged, please help"});
 assert.ok(returnRequestInput({reason:"too short"}).error);
 assert.ok(returnRequestInput({reason:"a".repeat(801)}).error);
});
test("return states only allow a one-way merchant-controlled lifecycle",()=>{
 assert.deepEqual(returnActionInput("Approved",{},requested),{status:"Approved"});
 assert.deepEqual(returnActionInput("Rejected",{},requested),{status:"Rejected"});
 assert.ok(returnActionInput("Refunded",{},requested).error);
 assert.deepEqual(returnActionInput("Received",{restock:false},approved),{status:"Received",restock:false});
 assert.ok(returnActionInput("Received",{},approved).error);
 assert.ok(returnActionInput("Received",{restock:true},received).error);
});
test("manual COD refunds require precise amount, method and external reference",()=>{
 const valid={refundAmount:625.5,refundMethod:"UPI",refundReference:"TRANSFER-12345"};
 assert.deepEqual(returnActionInput("Refunded",valid,received),{status:"Refunded",...valid});
 assert.ok(returnActionInput("Refunded",{...valid,refundAmount:751},received).error);
 assert.ok(returnActionInput("Refunded",{...valid,refundAmount:1.234},received).error);
 assert.ok(returnActionInput("Refunded",{...valid,refundMethod:"wallet"},received).error);
 assert.ok(returnActionInput("Refunded",{...valid,refundReference:""},received).error);
});
test("customer return response excludes private identifiers and refund payment references",()=>{
 const x=publicReturn({_id:"a",orderId:"b",customerEmail:"private@example.org",status:"Refunded",refundMethod:"Bank transfer",refundReference:"SENSITIVE-REFERENCE",refundAmount:25,reason:"Product issue reported",createdAt:new Date()});
 assert.equal(x.status,"Refunded");
 assert.equal(x.refundAmount,25);
 assert.equal(JSON.stringify(x).includes("private@example.org"),false);
 assert.equal(JSON.stringify(x).includes("SENSITIVE-REFERENCE"),false);
});
test("returns management restricted to owner and requests require verified customer session",async()=>{
 for(const route of ["/api/admin/returns","/api/customer/returns"]){
  const r=await request(app).get(route);assert.equal(r.status,401);
 }
 assert.equal((await request(app).post("/api/customer/returns").send({orderId:"507f1f77bcf86cd799439011",reason:"Item received was damaged"})).status,401);
 assert.equal((await request(app).patch("/api/admin/returns/507f1f77bcf86cd799439011").send({status:"Approved"})).status,401);
 for(const role of ["catalog","fulfillment","support","analyst"]){
  assert.equal(roleSections[role].includes("returns"),false);
  assert.equal(staffAllowed(role,"GET","/api/admin/returns"),false);
  assert.equal(staffAllowed(role,"PATCH","/api/admin/returns/507f1f77bcf86cd799439011"),false);
 }
});
