import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {reviewInput,publicReview,reviewAverage} from "../api/customer-reviews.js";

test("verified purchase reviews enforce SKU, rating and meaningful text",()=>{
 assert.deepEqual(reviewInput({code:"SV-001",rating:5,text:"Beautiful floral fragrance and packaging"}),{code:"SV-001",rating:5,text:"Beautiful floral fragrance and packaging"});
 assert.ok(reviewInput({code:"SV-001",rating:6,text:"Good fragrance, enjoyed using it"}).error);
 assert.ok(reviewInput({code:"SV-001",rating:5,text:"Short"}).error);
 assert.ok(reviewInput({code:"../unsafe",rating:4,text:"Good fragrance, enjoyed using it"}).error);
});
test("public reviews show only verified purchase content, never private identifiers",()=>{
 const review={_id:"abc",code:"SV-001",rating:4,text:"Aromatic fragrance, delivered safely",customerEmail:"private@example.com",orderId:"order-secret",createdAt:new Date()};
 const result=publicReview(review);
 assert.equal(result.verifiedPurchase,true);
 assert.equal(result.reviewer,"Verified customer");
 assert.equal(JSON.stringify(result).includes("private@example.com"),false);
 assert.equal(JSON.stringify(result).includes("order-secret"),false);
});
test("rating averages use actual ratings and return empty without reviews",()=>{
 assert.deepEqual(reviewAverage([]),{count:0,average:null});
 assert.deepEqual(reviewAverage([{rating:4},{rating:5},{rating:5}]),{count:3,average:4.7});
});
test("verified review submission and admin moderation require authentication",async()=>{
 const posted=await request(app).post("/api/customer/reviews").send({code:"SV-001",rating:5,text:"A pleasant delivered fragrance"});
 assert.equal(posted.status,401);
 const admin=await request(app).patch("/api/admin/reviews/507f1f77bcf86cd799439011").send({status:"approved"});
 assert.equal(admin.status,401);
});
