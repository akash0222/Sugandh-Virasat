import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {MongoMemoryReplSet} from "mongodb-memory-server-core";
import {MongoClient} from "mongodb";
import bcrypt from "bcryptjs";
import request from "supertest";

// Always provision a disposable replica set. No external email or payment calls.
test("verified customer and owner complete a COD purchase and return",async t=>{
 const replica=await MongoMemoryReplSet.create({binary:{version:"7.0.24"},replSet:{count:1,args:["--nounixsocket"]}});
 const uri=replica.getUri();
 const client=new MongoClient(uri);
 t.after(async()=>{await client.close();await replica.stop()});
 const password=randomUUID(),email="buyer@example.test";
 Object.assign(process.env,{MONGODB_URI:uri,MONGODB_DB_NAME:"workflow_test",SESSION_SECRET:randomUUID(),
  ADMIN_USERNAME:"testowner",ADMIN_PASSWORD_HASH:await bcrypt.hash(password,8),
  RESEND_API_KEY:"local-only",RESEND_FROM_EMAIL:"store@example.test",PAYMENT_TEST_EMAIL:""});
 let code;
 t.mock.method(globalThis,"fetch",async(url,init)=>{
  assert.equal(url,"https://api.resend.com/emails");
  const message=JSON.parse(init.body);
  assert.deepEqual(message.to,[email]);
  code=message.text.match(/\b\d{6}\b/)[0];
  return Response.json({ok:true});
 });
 const {default:app}=await import("../../api/index.js");
 const api=request(app);
 const cookie=res=>res.headers["set-cookie"][0].split(";")[0];
 const login=await api.post("/api/admin/login").send({username:"testowner",password}).expect(200);
 const admin=cookie(login);
 const owner=(method,path)=>api[method]("/api/admin/"+path).set("Cookie",admin);
 await owner("get","session").expect(200).expect(r=>assert.equal(r.body.role,"owner"));
 await api.post("/api/customer/email/send").send({email}).expect(200);
 assert.ok(code);
 const buyer=cookie(await api.post("/api/customer/email/check").send({email,code}).expect(200));
 const customer=(method,path)=>api[method]("/api/"+path).set("Cookie",buyer);
 await customer("get","customer/session").expect(200).expect(r=>assert.equal(r.body.email,email));
 await customer("put","customer/wishlist").send({codes:["SV-001"]}).expect(200);
 await customer("get","customer/wishlist").expect(200,{codes:["SV-001"]});
 const db=client.db("workflow_test");
 const sku="TEST-ROSE",size="3 ml",pincode="209725";
 await db.collection("products").insertOne({code:sku,name:"Test Rose",category:"Floral",active:true,
  showPrice:true,prices:{[size]:150},sizes:[size],trackInventory:true,stock:{[size]:3}});
 const stock=async()=> (await db.collection("products").findOne({code:sku})).stock[size];
 await db.collection("store_settings").insertOne({_id:"commerce",shipping:{enabled:true,flatRate:45,
  pincodes:[pincode],zoneText:pincode+",Kannauj,Uttar Pradesh,2,5"}});
 await api.get("/api/shipping/check").query({pincode,subtotal:150}).expect(200).expect(r=>assert.equal(r.body.minDays,2));
 const payload={name:"Test Buyer",phone:"9999999999",address:"Test Street 123",city:"Kannauj",state:"Uttar Pradesh",
  pincode,items:[{code:sku,size,quantity:1}],requestId:randomUUID(),review:{subtotal:15000,shipping:4500,discount:0,total:19500}};
 const order=await customer("post","orders").send(payload).expect(201);
 const {orderId,total}=order.body;
 assert.equal(total,195);
 await customer("post","orders").send(payload).expect(200).expect(r=>assert.equal(r.body.orderId,orderId));
 assert.equal(await stock(),2);
 await owner("get","orders").expect(200).expect(r=>assert.equal(r.body.items.length,1));
 const requestCancel=id=>customer("post","customer/orders/"+id+"/cancellation").send({});
 await requestCancel(orderId).expect(201);
 await requestCancel(orderId).expect(409);
 await owner("patch","orders/"+orderId).send({status:"Confirmed"}).expect(409);
 await owner("patch","orders/"+orderId).send({action:"declineCancellation"}).expect(200);
 await owner("patch","orders/"+orderId).send({action:"approveCancellation"}).expect(409);
 assert.equal(await stock(),2);
 for(const status of ["Confirmed","Packed","Shipped","Delivered"])
  await owner("patch","orders/"+orderId).send({status}).expect(200);
 await customer("get","customer/orders").expect(200).expect(r=>assert.equal(r.body.items[0].status,"Delivered"));
 await requestCancel(orderId).expect(409);
 const legacy=await db.collection("orders").insertOne({customerEmail:email,status:"Delivered",total:195,items:[],
  statusHistory:[{status:"Delivered",at:new Date(Date.now()-8*86400000)}]});
 await customer("post","customer/returns").send({orderId:String(legacy.insertedId),reason:"Outside the return period"}).expect(409);
 await customer("post","customer/reviews").send({code:sku,rating:4,text:"Isolated test review for moderation."}).expect(201);
 const pending=await owner("get","reviews").expect(200);
 assert.equal(pending.body.items[0].status,"pending");
 await api.get("/api/reviews/product/"+sku).expect(200).expect(r=>assert.equal(r.body.items.length,0));
 await owner("patch","reviews/"+pending.body.items[0].id).send({status:"approved"}).expect(200);
 await api.get("/api/reviews/product/"+sku).expect(200).expect(r=>assert.equal(r.body.items.length,1));
 await customer("post","customer/returns").send({orderId,reason:"Packaging damaged on arrival"}).expect(201);
 const returns=await customer("get","customer/returns").expect(200);
 const id=returns.body.items[0].id;
 for(const body of [{status:"Approved"},{status:"Received",restock:true},
  {status:"Refunded",refundMethod:"Cash",refundAmount:195,refundReference:"TEST-ONLY"}])
  await owner("patch","returns/"+id).send(body).expect(200);
 assert.equal(await stock(),3);
 await customer("get","customer/returns").expect(200).expect(r=>assert.equal(r.body.items[0].status,"Refunded"));
 const cancel=await customer("post","orders").send({...payload,requestId:randomUUID()}).expect(201);
 await requestCancel(cancel.body.orderId).expect(201);
 await owner("get","orders").expect(200).expect(r=>assert.equal(r.body.items[0].cancellation.status,"Requested"));
 await owner("patch","orders/"+cancel.body.orderId).send({action:"approveCancellation"}).expect(200);
 await owner("patch","orders/"+cancel.body.orderId).send({action:"approveCancellation"}).expect(409);
 await customer("get","customer/orders").expect(200).expect(r=>assert.equal(r.body.items.find(o=>o.id===cancel.body.orderId).cancellation,"Approved"));
 assert.equal(await stock(),3);
 await customer("post","customer/logout").expect(200).expect("Set-Cookie",/Max-Age=0/);

 // Exercise real staff cookies and authorization middleware against the disposable database.
 const roles={catalog:["overview","products","commerce"],fulfillment:["overview","orders"],support:["overview","enquiries","customers"],analyst:["overview","sales"]};
 const allowed={catalog:["products","inventory/export"],fulfillment:["orders","orders/export"],support:["enquiries","customers"],analyst:["sales-insights"]};
 const staffPassword="FixtureStrong#12345";
 const staffLogin=async username=>api.post("/api/admin/login").send({username,password:staffPassword});
 for(const [role,sections] of Object.entries(roles)){
  const username="fixture."+role;
  const created=await owner("post","staff").send({username,role,password:staffPassword}).expect(201);
  const staffId=created.body.id;
  const token=cookie(await staffLogin(username).expect(200));
  const staff=(method,path)=>api[method]("/api/admin/"+path).set("Cookie",token);
  await staff("get","session").expect(200).expect(r=>{assert.equal(r.body.role,role);assert.deepEqual(r.body.sections,sections)});
  for(const path of Object.values(allowed).flat())await staff("get",path).expect(allowed[role].includes(path)?200:403);
  for(const [method,path] of [["get","staff"],["post","staff"],["patch","staff/"+staffId],["get","coupons"],["post","coupons"],["patch","coupons/TEST10"],["get","returns"],["get","activity"],["put","store-settings"],["put","business-settings"],["put","storefront/content"],["delete","products/"+staffId],["delete","enquiries/"+staffId]]){
   await staff(method,path).expect(403);
  }
  const directory=await owner("get","staff").expect(200);
  const entry=directory.body.items.find(x=>x.id===staffId);
  assert.equal(entry.role,role);assert.equal(entry.active,true);
  assert.equal("passwordHash" in entry,false);assert.equal("tokenVersion" in entry,false);
  await owner("patch","staff/"+staffId).send({role:"analyst",active:true}).expect(200);
  await staff("get","session").expect(401);
  const newToken=cookie(await staffLogin(username).expect(200));
  await api.get("/api/admin/session").set("Cookie",newToken).expect(200).expect(r=>assert.equal(r.body.role,"analyst"));
  await owner("patch","staff/"+staffId).send({role:"analyst",active:false}).expect(200);
  await api.get("/api/admin/session").set("Cookie",newToken).expect(401);
  await staffLogin(username).expect(401);
 }
 await api.get("/api/admin/products").expect(401);
 await api.put("/api/admin/storefront/content").send({}).expect(401);
 await owner("post","logout").expect(200).expect("Set-Cookie",/Max-Age=0/);
});
