import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {customerDirectoryQuery} from "../api/customer-directory.js";

test("customer directory uses stable grouped pagination",()=>{
 const result=customerDirectoryQuery({page:3,pageSize:25});
 assert.equal(result.error,undefined);
 assert.deepEqual(result.pipeline[2].$group._id,"$phone");
 assert.equal(result.pipeline[3].$facet.rows[1].$skip,50);
 assert.equal(result.pipeline[3].$facet.rows[2].$limit,25);
});
test("customer directory rejects unbounded or malformed queries",()=>{
 assert.ok(customerDirectoryQuery({page:0}).error);
 assert.ok(customerDirectoryQuery({pageSize:500}).error);
 assert.ok(customerDirectoryQuery({search:"a".repeat(81)}).error);
});
test("customer search escapes regex symbols to avoid unwanted matches",()=>{
 const result=customerDirectoryQuery({search:"a.*"});
 const match=result.pipeline[0].$match;
 assert.equal(match.$or[0].phone.$regex,"a\\.\\*");
});
test("private customer records require admin authentication",async()=>{
 const r=await request(app).get("/api/admin/customers");
 assert.equal(r.status,401);
 assert.match(r.headers["cache-control"]||"",/no-store/);
});
