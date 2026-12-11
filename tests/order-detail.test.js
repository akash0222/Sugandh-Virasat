import test from "node:test";
import assert from "node:assert/strict";
import {validateDispatch,orderHistory,publicDispatch} from "../api/order-detail.js";
import {trackingResponse} from "../api/order-tracking.js";

test("dispatch details require an explicit valid calendar date and HTTPS tracking link",()=>{
 const result=validateDispatch({estimatedDispatchDate:"2026-12-19",courier:"India Post",trackingNumber:"ABC123",trackingUrl:"https://www.indiapost.gov.in/"});
 assert.equal(result.error,undefined);
 assert.equal(result.dispatch.estimatedDispatchDate,"2026-12-19");
 for(const date of ["2026-02-30","2026-13-01","tomorrow"]){
  assert.ok(validateDispatch({estimatedDispatchDate:date}).error);
 }
 for(const trackingUrl of ["http://example.com","javascript:alert(1)","https://u:p@example.com"]){
  assert.ok(validateDispatch({trackingUrl}).error);
 }
});
test("optional dispatch values may be left blank, with no invented commitments",()=>{
 assert.deepEqual(validateDispatch({}).dispatch,{estimatedDispatchDate:"",courier:"",trackingNumber:"",trackingUrl:""});
 assert.equal(publicDispatch({}),null);
 assert.deepEqual(publicDispatch({courier:"Courier A",estimatedDispatchDate:"",trackingNumber:""}),{courier:"Courier A"});
});
test("history has exact new event timestamps and never invents legacy milestones",()=>{
 const createdAt=new Date("2026-12-10T12:00:00Z");
 const confirmedAt=new Date("2026-12-11T10:00:00Z");
 const order={createdAt,status:"Confirmed",statusHistory:[{status:"New",at:createdAt},{status:"Confirmed",at:confirmedAt}]};
 assert.deepEqual(orderHistory(order),order.statusHistory);
 assert.deepEqual(orderHistory({createdAt,status:"Confirmed"}),[{status:"New",at:createdAt}]);
 assert.deepEqual(orderHistory({status:"Packed"}),[]);
});
test("customer tracking discloses only safe dispatch fields and order events",()=>{
 const createdAt=new Date("2026-12-10T12:00:00Z");
 const sample={_id:"507f1f77bcf86cd799439011",name:"Private person",address:"Private home",phone:"9999999999",
  status:"Confirmed",createdAt,updatedAt:createdAt,paymentStatus:"Unpaid",total:100,subtotal:100,shipping:0,
  items:[{name:"Rose",size:"3 ml",quantity:1}],statusHistory:[{status:"New",at:createdAt}],
  dispatch:{courier:"India Post",trackingNumber:"TRK-100",estimatedDispatchDate:"2026-12-19",trackingUrl:"https://www.indiapost.gov.in/"}};
 const out=trackingResponse(sample,"9999999999");
 assert.equal(out.dispatch.courier,"India Post");
 assert.equal(out.statusHistory[0].status,"New");
 assert.equal(out.name,undefined);
 assert.equal(out.phone,undefined);
 assert.equal(out.address,undefined);
});
