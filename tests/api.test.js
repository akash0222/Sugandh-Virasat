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
 ["get","/api/admin/enquiries"],["patch","/api/admin/enquiries/507f1f77bcf86cd799439011"],
 ["delete","/api/admin/enquiries/507f1f77bcf86cd799439011"],["post","/api/admin/image-upload-signature"]
 ];
 for(const [method,url] of checks){const res=await request(app)[method](url);assert.equal(res.status,401,method+" "+url)}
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
