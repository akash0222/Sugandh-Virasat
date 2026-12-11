import test from "node:test";
import assert from "node:assert/strict";
import {normalizedEmail,customerWishlist,customerOrderSummary,emailEnabled,googleEnabled,codeDigest,otpMatches,generateEmailCode,sendEmailCode,verifyGoogleIdToken} from "../api/customer-accounts.js";
const env={SESSION_SECRET:"x".repeat(40),GOOGLE_CLIENT_ID:"client.apps.googleusercontent.com",RESEND_API_KEY:"re_test",RESEND_FROM_EMAIL:"login@example.com"};
test("account identity accepts normalized email only",()=>{
 assert.equal(normalizedEmail(" Test@Example.COM "),"test@example.com");
 for(const x of ["not-email","x@localhost","<a>@example.com",null])assert.equal(normalizedEmail(x),null);
});
test("OTP uses keyed digest, and invalid or altered codes fail",()=>{
 const hash=codeDigest("test@example.com","123456",env.SESSION_SECRET);
 assert.equal(otpMatches("test@example.com","123456",hash,env.SESSION_SECRET),true);
 assert.equal(otpMatches("test@example.com","123457",hash,env.SESSION_SECRET),false);
 assert.equal(otpMatches("other@example.com","123456",hash,env.SESSION_SECRET),false);
 assert.match(generateEmailCode(),/^[0-9]{6}$/);
});
test("Google must return verified email",async()=>{
 const verify=async()=>({payload:{sub:"stable-google-id",email:"Test@Example.com",email_verified:true}});
 assert.equal(await verifyGoogleIdToken("token",env,verify),"test@example.com");
 await assert.rejects(()=>verifyGoogleIdToken("token",env,async()=>({payload:{sub:"id",email:"test@example.com",email_verified:false}})),/not verified/);
});
test("mailing provider must be configured and return success",async()=>{
 assert.equal(emailEnabled({}),false);
 assert.equal(googleEnabled({}),false);
 await assert.rejects(()=>sendEmailCode("test@example.com","123456",{}),/not configured/);
 assert.equal(await sendEmailCode("test@example.com","123456",env,async()=>({ok:true})),true);
});
test("wishlist remains bounded and order summary never includes private contact fields",()=>{
 assert.deepEqual(customerWishlist(["SV-001"]),["SV-001"]);
 assert.equal(customerWishlist(["bad code"]),null);
 const order={_id:"507f1f77bcf86cd799439011",phone:"9999999999",address:"private",name:"private",items:[{name:"Rose",quantity:1,unitPrice:250}],status:"New",total:250};
 const summary=customerOrderSummary(order);
 for(const field of ["name","phone","address"])assert.equal(Object.hasOwn(summary,field),false);
 assert.equal(Object.hasOwn(summary.items[0],"unitPrice"),false);
});
