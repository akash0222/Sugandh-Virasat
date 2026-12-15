import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {validateCoupon,couponCode,couponDiscount} from "../api/coupons.js";
const sample={code:"WELCOME10",type:"percent",value:10,minimumSubtotal:500,maxUses:50,active:true,startsAt:"2026-12-01T00:00:00Z",expiresAt:"2027-01-01T00:00:00Z"};
const now=new Date("2026-12-12T12:00:00Z");
test("coupon rules accept validated merchant offers",()=>{
 const r=validateCoupon(sample);
 assert.equal(r.error,undefined);
 assert.equal(r.coupon.code,"WELCOME10");
 assert.equal(couponCode("welcome10"),"WELCOME10");
});
test("percentage and fixed discounts use precise paise and never exceed subtotal",()=>{
 const r=validateCoupon(sample).coupon;
 assert.deepEqual(couponDiscount(r,789.99,now),{code:"WELCOME10",discount:79});
 const fixed={...r,type:"fixed",value:999,minimumSubtotal:0};
 assert.deepEqual(couponDiscount(fixed,300,now),{code:"WELCOME10",discount:300});
});
test("coupons reject expired inactive minimum-spend and exhausted offers",()=>{
 const r=validateCoupon(sample).coupon;
 assert.ok(couponDiscount(r,499,now).error);
 assert.ok(couponDiscount({...r,usedCount:50},999,now).error);
 assert.ok(couponDiscount({...r,active:false},999,now).error);
 assert.ok(couponDiscount(r,999,new Date("2027-01-01T00:00:00Z")).error);
});
test("invalid coupon input and unsafe codes are rejected",()=>{
 assert.ok(validateCoupon({...sample,type:"percent",value:101}).error);
 assert.ok(validateCoupon({...sample,maxUses:0}).error);
 assert.ok(validateCoupon({...sample,expiresAt:"2026-11-01"}).error);
 assert.equal(couponCode("$OFF"),null);
});
test("coupon management and signed-in preview deny unauthenticated users",async()=>{
 assert.equal((await request(app).get("/api/admin/coupons")).status,401);
 assert.equal((await request(app).post("/api/admin/coupons").send(sample)).status,401);
 assert.equal((await request(app).patch("/api/admin/coupons/WELCOME10").send({active:false})).status,401);
 assert.equal((await request(app).post("/api/customer/coupon/preview").send({code:"WELCOME10",subtotal:700})).status,401);
});

test("accepts valid decimal coupon amounts despite floating point representation",()=>{
 assert.equal(validateCoupon({...sample,value:19.99,minimumSubtotal:499.99}).error,undefined);
 assert.equal(validateCoupon({...sample,type:"fixed",value:"10.29"}).coupon.value,10.29);
 assert.ok(validateCoupon({...sample,value:10.291}).error);
});
test("rejects coerced coupon amounts and missing dates",()=>{
 for(const value of [true,null,[],{}, "", "1e2"])assert.ok(validateCoupon({...sample,value}).error);
 for(const minimumSubtotal of [null,false,[],""])assert.ok(validateCoupon({...sample,minimumSubtotal}).error);
 assert.ok(validateCoupon({...sample,maxUses:true}).error);
 assert.ok(validateCoupon({...sample,startsAt:null}).error);
});
