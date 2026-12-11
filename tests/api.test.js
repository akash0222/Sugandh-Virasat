import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";

test("health returns 503 without database configuration", async()=>{
 const response=await request(app).get("/api/health");
 assert.equal(response.status,503);
 assert.deepEqual(response.body,{ok:false,database:"unavailable"});
});
test("admin routes reject unauthenticated requests",async()=>{
 const checks=[
 ["get","/api/admin/session"],["get","/api/admin/products"],["post","/api/admin/products"],["patch","/api/admin/products/bulk-prices"],
 ["get","/api/admin/orders"],["get","/api/admin/sales-insights"],["patch","/api/admin/orders/507f1f77bcf86cd799439011"],["patch","/api/admin/orders/507f1f77bcf86cd799439011/dispatch"],["get","/api/admin/store-settings"],["put","/api/admin/store-settings"],["patch","/api/admin/products/507f1f77bcf86cd799439011/stock"],["get","/api/admin/enquiries"],["patch","/api/admin/enquiries/507f1f77bcf86cd799439011"],
 ["delete","/api/admin/enquiries/507f1f77bcf86cd799439011"],["post","/api/admin/image-upload-signature"]
 ];
 for(const [method,url] of checks){const res=await request(app)[method](url);assert.equal(res.status,401,method+" "+url)}
});
test("customer account endpoints reject unauthenticated requests",async()=>{
 for(const [method,path] of [["get","/api/customer/session"],["get","/api/customer/orders"],["get","/api/customer/wishlist"],["put","/api/customer/wishlist"]]){
  const response=await request(app)[method](path);
  assert.equal(response.status,401,method+" "+path);
 }
});
test("unconfigured Google and email login never issue customer sessions",async()=>{
 const config=await request(app).get("/api/customer/config");
 assert.equal(config.status,200);
 assert.equal(config.body.googleEnabled,false);
 assert.equal(config.body.emailEnabled,false);
 for(const [url,body] of [
  ["/api/customer/google",{credential:"fake"}],
  ["/api/customer/email/send",{email:"user@example.com"}],
  ["/api/customer/email/check",{email:"user@example.com",code:"123456"}]
 ]){
  const response=await request(app).post(url).send(body);
  assert.equal(response.status,503,url);
  assert.equal(response.headers["set-cookie"],undefined);
 }
});
test("legacy SMS OTP routes cannot issue customer sessions",async()=>{
 for(const url of ["/api/customer/otp/send","/api/customer/otp/check"]){
  const response=await request(app).post(url).send({phone:"9876543210",code:"123456"});
  assert.equal(response.status,404);
  assert.equal(response.headers["set-cookie"],undefined);
 }
});
test("unconfigured login does not accept arbitrary credentials",async()=>{
 const res=await request(app).post("/api/admin/login").send({username:"admin",password:"password"});
 assert.equal(res.status,503);
 assert.equal(res.headers["set-cookie"],undefined);
});
test("cross-site write request is blocked",async()=>{
 const res=await request(app).post("/api/enquiries").set("Origin","https://evil.invalid").send({name:"Tester",type:"Retail",message:"Testing request"});
 assert.equal(res.status,403);
});
test("canonical Vercel origin passes cross-origin gate and reaches API",async()=>{
 const res=await request(app).post("/api/enquiries").set("Origin","https://sugandhvirasat.vercel.app").send({name:"Tester",type:"Retail",message:"Testing request"});
 assert.notEqual(res.status,403);
 assert.equal(res.status,503);
});
test("lookalike Vercel origin is rejected",async()=>{
 const res=await request(app).post("/api/enquiries").set("Origin","https://sugandhvirasat.vercel.app.evil.invalid").send({name:"Tester",type:"Retail",message:"Testing request"});
 assert.equal(res.status,403);
});
test("session is not leaked in public routes",async()=>{
 const res=await request(app).get("/api/products");
 assert.equal(res.status,503);
 assert.equal(res.headers["set-cookie"],undefined);
});

test("COD checkout requires a verified customer before any database or inventory access",async()=>{
 for(const cookies of [undefined,"sv_session=admin-token","sv_customer=invalid-token"]){
  const req=request(app).post("/api/orders");
  if(cookies)req.set("Cookie",cookies);
  const res=await req.send({items:[{code:"SV-001",size:"6 ml",quantity:1}]});
  assert.equal(res.status,401);
  assert.match(res.body.error,/sign-in required/i);
  assert.equal(res.headers["set-cookie"],undefined);
 }
});
test("cross-origin order submission is rejected",async()=>{
 const res=await request(app).post("/api/orders").set("Origin","https://untrusted.example").send({items:[{code:"SV-001",size:"6 ml",quantity:1}]});
 assert.equal(res.status,403);
});

test("public checkout settings require working backend database",async()=>{
 const response=await request(app).get("/api/storefront-config");
 assert.equal(response.status,503);
});
test("cross-site inventory modifications are rejected",async()=>{
 const response=await request(app).patch("/api/admin/products/507f1f77bcf86cd799439011/stock").set("Origin","https://attacker.example").send({trackInventory:true,stock:{"3 ml":999}});
 assert.equal(response.status,403);
});

test("unauthenticated checkout cannot probe request-id validation",async()=>{
 const res=await request(app).post("/api/orders").send({
  requestId:"unsafe-or-repeated-id",
  items:[{code:"SV-001",size:"6 ml",quantity:1}]
 });
 assert.equal(res.status,401);
 assert.match(res.body.error,/sign-in required/i);
});
test("a well-formed retry identifier also requires customer login",async()=>{
 const res=await request(app).post("/api/orders").send({
  requestId:"f6fb1579-3c38-4f71-9b72-a7c272b6a080",
  items:[{code:"SV-001",size:"6 ml",quantity:1}]
 });
 assert.equal(res.status,401);
});

test("private customer and order routes send no-store headers even when access is denied",async()=>{
 for(const [method,path] of [["get","/api/customer/session"],["get","/api/customer/orders"],["get","/api/admin/orders"],["post","/api/orders"],["post","/api/orders/track"]]){
  const response=await request(app)[method](path).send(method==="post"?{}:undefined);
  assert.match(response.headers["cache-control"]||"",/no-store/,method+" "+path);
  assert.equal(response.headers["x-robots-tag"],"noindex, nofollow");
  assert.equal(response.headers["pragma"],"no-cache");
 }
});
