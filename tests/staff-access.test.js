import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {STAFF_ROLES,roleSections,staffAllowed,validStaffUsername,validStaffPassword} from "../api/staff-access.js";

test("all roles have explicit, distinct UI sections",()=>{
 assert.deepEqual(STAFF_ROLES,["catalog","fulfillment","support","analyst"]);
 assert.ok(roleSections.owner.includes("staff"));
 for(const role of STAFF_ROLES)assert.equal(roleSections[role].includes("staff"),false);
});
test("server role permission matrix allows only intended API operations",()=>{
 assert.equal(staffAllowed("catalog","GET","/api/admin/products"),true);
 assert.equal(staffAllowed("catalog","PATCH","/api/admin/products/507f1f77bcf86cd799439011/stock"),true);
 assert.equal(staffAllowed("catalog","GET","/api/admin/orders"),false);
 assert.equal(staffAllowed("fulfillment","PATCH","/api/admin/orders/507f1f77bcf86cd799439011"),true);
 assert.equal(staffAllowed("fulfillment","DELETE","/api/admin/products/507f1f77bcf86cd799439011"),false);
 assert.equal(staffAllowed("support","GET","/api/admin/customers"),true);
 assert.equal(staffAllowed("support","DELETE","/api/admin/enquiries/507f1f77bcf86cd799439011"),false);
 assert.equal(staffAllowed("analyst","GET","/api/admin/sales-insights"),true);
 assert.equal(staffAllowed("analyst","PATCH","/api/admin/reviews/507f1f77bcf86cd799439011"),false);
 for(const role of STAFF_ROLES){
  for(const method of ["GET","PUT","PATCH","POST","DELETE"]){
   assert.equal(staffAllowed(role,method,"/api/admin/staff"),false);
   assert.equal(staffAllowed(role,method,"/api/admin/business-settings"),false);
   assert.equal(staffAllowed(role,method,"/api/admin/storefront/content"),false);
  }
 }
});
test("unknown roles, paths and methods deny access",()=>{
 for(const role of [...STAFF_ROLES,"administrator","super_admin",null]){
  assert.equal(staffAllowed(role,"GET","/api/admin/unknown"),false);
  assert.equal(staffAllowed(role,"PUT","/api/admin/products"),false);
 }
});
test("staff usernames and strong passwords are validated",()=>{
 assert.equal(validStaffUsername("store.manager"),true);
 assert.equal(validStaffUsername("../admin"),false);
 assert.equal(validStaffUsername("ab"),false);
 assert.equal(validStaffPassword("LongSecure#9876"),true);
 assert.equal(validStaffPassword("short"),false);
 assert.equal(validStaffPassword("alllowercase12345"),false);
});
test("staff management endpoints reject unauthenticated access",async()=>{
 assert.equal((await request(app).get("/api/admin/staff")).status,401);
 assert.equal((await request(app).post("/api/admin/staff").send({username:"test.staff",role:"catalog",password:"LongSecure#9876"})).status,401);
 assert.equal((await request(app).patch("/api/admin/staff/507f1f77bcf86cd799439011").send({role:"support",active:false})).status,401);
});
