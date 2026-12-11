import test from "node:test";
import assert from "node:assert/strict";
import {customerPhone,phoneVariants,customerWishlist,customerOrderSummary,otpConfigured,twilioVerify} from "../api/customer-accounts.js";
test("Indian phones normalize to single E.164 identity",()=>{
 assert.equal(customerPhone("9876543210"),"+919876543210");
 assert.equal(customerPhone("+91 98765 43210"),"+919876543210");
 assert.deepEqual(phoneVariants("9876543210"),["+919876543210","9876543210","919876543210"]);
 for(const x of ["1234567890","999","00449876543210",null])assert.equal(customerPhone(x),null);
});
test("wishlist input is bounded, unique and contains codes only",()=>{
 assert.deepEqual(customerWishlist(["SV-001"]),["SV-001"]);
 for(const x of [["SV-001","SV-001"],["a b"],Array(41).fill("x"),{}])assert.equal(customerWishlist(x),null);
});
test("order summaries exclude phone, name and delivery address",()=>{
 const record={_id:"507f1f77bcf86cd799439011",phone:"9876543210",address:"private",name:"private",status:"New",total:300,items:[{code:"SV-001",name:"Rose",size:"3 ml",quantity:1,unitPrice:300}]};
 const result=customerOrderSummary(record);
 assert.equal(result.items[0].unitPrice,undefined);
 for(const field of ["phone","address","name"])assert.equal(Object.hasOwn(result,field),false);
});
test("OTP is disabled without actual provider credentials",async()=>{
 assert.equal(otpConfigured({}),false);
 await assert.rejects(()=>twilioVerify("send","+919876543210",null,{}),/not configured/);
});
test("provider response must explicitly approve code",async()=>{
 const env={SESSION_SECRET:"x".repeat(40),TWILIO_ACCOUNT_SID:"AC123",TWILIO_AUTH_TOKEN:"test",TWILIO_VERIFY_SERVICE_SID:"VA123"};
 const fake=async()=>({ok:true,json:async()=>({status:"pending"})});
 assert.equal(await twilioVerify("check","+919876543210","123456",env,fake),false);
 const approved=async()=>({ok:true,json:async()=>({status:"approved"})});
 assert.equal(await twilioVerify("check","+919876543210","123456",env,approved),true);
});
