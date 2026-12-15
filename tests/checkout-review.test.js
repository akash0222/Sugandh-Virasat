import test from "node:test";
import assert from "node:assert/strict";
import {createHmac} from "node:crypto";
import {matchesReview,reviewInPaise} from "../api/checkout-review.js";
import {testConfig,startTest,verifyTest} from "../api/payment-test.js";

test("review compares every price component in paise, including zero shipping",()=>{
 const order={subtotal:100.10,discount:0.20,shipping:0,total:99.90};
 const review=reviewInPaise(order.subtotal,order.shipping,order.discount);
 assert.equal(review.total,9990);
 assert.ok(matchesReview(review,order));
 for(const key in order)assert.equal(matchesReview({...review,[key]:review[key]+1},order),false);
 assert.equal(matchesReview(null,order),false);
 assert.ok(matchesReview(undefined,order));
});

const email="tester@example.org";
const env={PAYMENT_TEST_EMAIL:email,RAZORPAY_TEST_KEY_ID:"rzp_test_demo",RAZORPAY_TEST_SECRET:"fixture"};
const config=testConfig(email,env);
test("sandbox rejects unconfigured, live and non-tester access",()=>{
 assert.equal(testConfig(email,{}),null);
 assert.equal(testConfig("other@example.org",env),null);
 assert.equal(testConfig(email,{...env,RAZORPAY_TEST_KEY_ID:"rzp_live_demo"}),null);
});
test("test signature is bound to the original gateway order, customer, amount and expiry",async()=>{
 const order=await startTest(config,email,18500,async(url,options)=>{
  const {amount,currency}=JSON.parse(options.body);
  assert.equal(amount,18500);
  assert.equal(currency,"INR");
  return Response.json({amount,currency,id:"order_demo"});
 });
 assert.ok(!Object.hasOwn(order,"secret"));
 const valid={...order,razorpay_order_id:order.id,razorpay_payment_id:"pay_example",
  razorpay_signature:createHmac("sha256",config.secret).update("order_demo|pay_example").digest("hex")};
 assert.ok(verifyTest(config,email,valid));
 assert.equal(verifyTest(config,"other@example.org",valid),false);
 for(const change of [{amount:100},{expires:0},{ticket:""},{razorpay_order_id:"order_other"},{razorpay_payment_id:"pay_other"},{razorpay_signature:"bad"}])
  assert.equal(verifyTest(config,email,{...valid,...change}),false);
});
test("test gateway response must match requested currency and amount",async()=>{
 await assert.rejects(startTest(config,email,15000,async()=>Response.json({id:"order_test",amount:100,currency:"INR"})),/mismatch/);
});

test("both test payment routes require customer authentication",async()=>{
 const {default:request}=await import("supertest");
 const {default:app}=await import("../api/index.js");
 for(const action of ["start","verify"]){
  const response=await request(app).post("/api/customer/payment-test/"+action).send({});
  assert.equal(response.status,401);
  assert.match(response.headers["cache-control"],/no-store/);
 }
});
