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
 Object.assign(process.env,{STORE_ORDER_MODE:"live",MONGODB_URI:uri,MONGODB_DB_NAME:"workflow_test",SESSION_SECRET:randomUUID(),
  ADMIN_USERNAME:"testowner",ADMIN_PASSWORD_HASH:await bcrypt.hash(password,8),
  RESEND_API_KEY:"local-only",RESEND_FROM_EMAIL:"store@example.test",PAYMENT_TEST_EMAIL:""});
 let code,failMail=false;
 const messages=[];
 t.mock.method(globalThis,"fetch",async(url,init)=>{
  assert.equal(url,"https://api.resend.com/emails");
  const message=JSON.parse(init.body);
  assert.deepEqual(message.to,[email]);
  if(message.subject.includes("Order #")){
   messages.push({message,key:init.headers["Idempotency-Key"]});
   return Response.json({ok:!failMail},{status:failMail?503:200});
  }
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
 await api.get("/api/admin/field-performance").expect(401);
 // Private error responses must not be cached, including parser failures.
 for(const endpoint of ["/api/admin/login","/api/customer/email/check","/api/orders"]){
  await api.post(endpoint).set("Content-Type","application/json").send("{").expect(400)
   .expect("Cache-Control",/no-store/).expect("X-Robots-Tag","noindex, nofollow");
 }
 await api.post("/api/admin/login").set("Origin","https://untrusted.example").send({}).expect(403);
 await api.get("/api/admin/session").set("Cookie",admin+"invalid").expect(401);
 assert.match(login.headers["set-cookie"][0],/HttpOnly; Secure; SameSite=Strict/);

 const reading={page:"product",metric:"LCP",band:"good"};
 await api.post("/api/field-performance").send({...reading,email}).expect(400);
 await api.post("/api/field-performance").send({...reading,page:"account"}).expect(400);
 for(const band of ["good","good","needs-improvement","poor"])
  await api.post("/api/field-performance").send({...reading,band}).expect(204);
 await owner("get","field-performance").expect(200,{items:[{page:"product",metric:"LCP",good:2,fair:1,poor:1}]});
 await api.post("/api/customer/email/send").send({email}).expect(200);
 assert.ok(code);
 const buyer=cookie(await api.post("/api/customer/email/check").send({email,code}).expect(200));
 const customer=(method,path)=>api[method]("/api/"+path).set("Cookie",buyer);
 await customer("get","customer/session").expect(200).expect(r=>assert.equal(r.body.email,email));
 const home={label:"Home",name:"Test Buyer",phone:"9999999999",address:"Fixture street 42",pincode:"110001",city:"New Delhi",state:"Delhi"};
 await api.get("/api/customer/addresses").expect(401);
 await customer("get","customer/addresses").expect(200,{revision:0,items:[]}).expect("Cache-Control",/no-store/);
 const initialBook={email,revision:0,items:[home]};
 await customer("put","customer/addresses").send({...initialBook,email:"other@example.test"}).expect(403);
 await customer("put","customer/addresses").send({...initialBook,items:[home,home]}).expect(400);
 await customer("put","customer/addresses").send(initialBook).expect(200,{revision:1,items:[home]});
 await customer("put","customer/addresses").send(initialBook).expect(409);
 await customer("get","customer/addresses").expect(200,{revision:1,items:[home]});
 await customer("put","customer/addresses").send({email,revision:1,items:[]}).expect(200,{revision:2,items:[]});
 await api.get("/api/admin/checkout-stats").expect(401);
 await api.post("/api/checkout-stats").send({stage:"opened",email}).expect(400);
 for(const stage of ["opened","opened","eligible","submitted","confirmed"])await api.post("/api/checkout-stats").send({stage}).expect(204);
 await owner("get","checkout-stats").expect(200,{opened:2,eligible:1,submitted:1,confirmed:1});
 await customer("put","customer/wishlist").send({codes:["SV-001"]}).expect(200);
 await customer("get","customer/wishlist").expect(200,{codes:["SV-001"]});
 const db=client.db("workflow_test");
 await owner("get","business-settings").expect(200).expect(r=>assert.equal(r.body.orderEmailAvailable,true));
 const sku="TEST-ROSE",size="3 ml",pincode="209725";
 await db.collection("products").insertOne({code:sku,name:"Test Rose",category:"Floral",active:true,
  showPrice:true,prices:{[size]:150},sizes:[size],trackInventory:true,stock:{[size]:3}});
 const stock=async()=> (await db.collection("products").findOne({code:sku})).stock[size];
 await db.collection("store_settings").insertOne({_id:"commerce",shipping:{enabled:true,flatRate:45,
  pincodes:[pincode],zoneText:pincode+",Kannauj,Uttar Pradesh,2,5"},policies:{shipping:"Delivery terms",returns:"Return terms",privacy:"Privacy terms"}});
 await api.get("/api/shipping/check").query({pincode,subtotal:150}).expect(200).expect(r=>assert.equal(r.body.minDays,2));
 await api.get("/api/admin/launch-checks").expect(401);
 await owner("get","launch-checks").expect(200).expect("Cache-Control",/no-store/).expect(r=>{
  assert.equal(r.body.products,1);
  assert.equal(r.body.packs,1);
  assert.equal(r.body.blocked,0);
  assert.ok(!JSON.stringify(r.body).includes(pincode));
  assert.ok(!JSON.stringify(r.body).includes(email));
 });
 const payload={orderMode:"live",name:"Test Buyer",phone:"9999999999",address:"Test Street 123",city:"Kannauj",state:"Uttar Pradesh",
  pincode,items:[{code:sku,size,quantity:1}],requestId:randomUUID(),review:{subtotal:15000,shipping:4500,discount:0,total:19500}};
 const productId=String((await db.collection("products").findOne({code:sku}))._id);
 const editStock=qty=>owner("patch","products/"+productId+"/stock").send({trackInventory:true,stock:{[size]:qty},expectedUpdatedAt:null});
 await editStock(3).expect(200);
 await editStock(99).expect(409);
 assert.equal(await stock(),3);
 await customer("post","customer/reviews").send({code:sku,rating:5,text:"Before delivery fixture review"}).expect(403);
 const optedIn={...payload,emailUpdates:true};
 await customer("post","orders/simulate").send(payload).expect(409);
 await customer("post","orders").send({...payload,orderMode:"testing"}).expect(409);
 const order=await customer("post","orders").send(optedIn).expect(201);
 const {orderId,total}=order.body;
 assert.equal(total,195);
 await customer("post","orders").send(optedIn).expect(200).expect(r=>assert.equal(r.body.orderId,orderId));
 assert.equal(messages.length,1);
 assert.equal(order.body.emailStatus,"accepted");
 const track=(id,phone=payload.phone)=>api.post("/api/orders/track").send({orderId:id,phone});
 await track(orderId,"8888888888").expect(404);
 await track(orderId).expect(200).expect("Cache-Control",/no-store/).expect(r=>{
  assert.equal(r.body.order.status,"New");
  assert.equal(r.body.order.total,195);
  for(const field of ["phone","address","name","customerEmail"])assert.equal(field in r.body.order,false);
 });
 const invoicePath="orders/"+orderId+"/invoice";
 await api.get("/api/customer/"+invoicePath).expect(401);
 await customer("get","customer/"+invoicePath).expect(409);
 await api.get("/api/admin/"+invoicePath).expect(401);
 assert.equal(await stock(),2);
 await owner("get","orders").expect(200).expect(r=>assert.equal(r.body.items.length,1));
 const requestCancel=id=>customer("post","customer/orders/"+id+"/cancellation").send({});
 await requestCancel(orderId).expect(201);
 await requestCancel(orderId).expect(409);
 await owner("patch","orders/"+orderId).send({status:"Confirmed"}).expect(409);
 await owner("patch","orders/"+orderId).send({action:"declineCancellation"}).expect(200);
 await owner("patch","orders/"+orderId).send({action:"approveCancellation"}).expect(409);
 assert.equal(await stock(),2);
 failMail=true;
 await owner("patch","orders/"+orderId).send({status:"Confirmed"}).expect(200);
 const failed=(await owner("get","orders").expect(200)).body.items[0];
 assert.equal(failed.emailNotice.state,"failed");
 failMail=false;
 const retryPath="orders/"+orderId+"/retry-email";
 await owner("post",retryPath).send({key:failed.emailNotice.key}).expect(200);
 assert.equal(messages.at(-1).key,messages.at(-2).key);
 await owner("post",retryPath).send({key:failed.emailNotice.key}).expect(409);
 const shipment={trackingNumber:"TRACK123",trackingUrl:"https://example.test/tracking",courier:"Test courier"};
 await owner("patch","orders/"+orderId+"/dispatch").send(shipment).expect(200);
 const beforeRepeat=messages.length;
 await owner("patch","orders/"+orderId+"/dispatch").send(shipment).expect(200);
 assert.equal(messages.length,beforeRepeat);
 for(const status of ["Packed","Shipped","Delivered"]){
  await owner("patch","orders/"+orderId).send({status}).expect(200);
  const {body:{order:tracked}}=await track(orderId).expect(200);
  assert.equal(tracked.status,status);
  assert.equal(tracked.dispatch.trackingNumber,shipment.trackingNumber);
  assert.equal(tracked.total,195);
 }
 assert.equal(messages.length,beforeRepeat+3);
 await customer("get","customer/orders").expect(200).expect(r=>assert.equal(r.body.items[0].dispatch.trackingNumber,"TRACK123"));
 for(const invoice of [customer("get","customer/"+invoicePath),owner("get",invoicePath)]){
  await invoice.expect(200).expect("Cache-Control",/no-store/).expect("Content-Type",/text\/html/).expect(r=>{
   assert.ok(r.text.includes("SV-"+orderId.toUpperCase()));
   assert.ok(r.text.includes("Test Rose"));
   assert.ok(r.text.includes("₹195.00"));
   assert.ok(!r.text.includes(email));
  });
 }
 const another=await db.collection("orders").insertOne({status:"Delivered",customerEmail:"other@example.test",items:[],total:0});
 await customer("get","customer/orders/"+another.insertedId+"/invoice").expect(404);
 await db.collection("orders").deleteOne({_id:another.insertedId});
 await customer("get","customer/orders").expect(200).expect(r=>assert.equal(r.body.items[0].status,"Delivered"));
 await requestCancel(orderId).expect(409);
 await owner("get","sales-insights?window=7").expect(200).expect(r=>{
  const report=r.body.report;
  assert.equal(report.deliveredOrders,1);
  assert.equal(report.deliveredOrderValue,195);
  assert.equal(report.averageDeliveredOrderValue,195);
  assert.equal(report.trend.reduce((n,row)=>n+row.delivered,0),1);
  assert.equal(report.orderStatuses.find(row=>row.status==="Delivered").count,1);
  assert.equal(report.bestSellers.length,1);
 });
 await owner("get","sales-insights?window=invalid").expect(400);
 const legacy=await db.collection("orders").insertOne({customerEmail:email,status:"Delivered",total:195,items:[],
  statusHistory:[{status:"Delivered",at:new Date(Date.now()-8*86400000)}]});
 await customer("post","customer/returns").send({orderId:String(legacy.insertedId),reason:"Outside the return period"}).expect(409);
 await customer("post","customer/reviews").send({code:sku,rating:4,text:"Isolated test review for moderation."}).expect(201);
 await customer("post","customer/reviews").send({code:sku,rating:2,text:"Duplicate fixture review"}).expect(409);
 const pending=await owner("get","reviews").expect(200);
 assert.equal(pending.body.items[0].status,"pending");
 assert.equal("customerEmail" in pending.body.items[0],false);
 assert.equal("orderId" in pending.body.items[0],false);
 await owner("get","reviews?offset=-1").expect(400);
 await api.get("/api/reviews/product/"+sku).expect(200).expect(r=>assert.equal(r.body.items.length,0));
 await owner("patch","reviews/"+pending.body.items[0].id).send({status:"approved"}).expect(200);
 await api.get("/api/reviews/product/"+sku).expect(200).expect(r=>assert.equal(r.body.items.length,1));
 await owner("patch","reviews/"+pending.body.items[0].id).send({status:"rejected"}).expect(409);
 await owner("get","reviews?status=pending").expect(200).expect(r=>assert.equal(r.body.items.length,0));
 await db.collection("product_reviews").insertMany(Array.from({length:101},(_,i)=>({customerEmail:"fixture"+i+"@example.test",code:"FIXTURE",status:"pending",createdAt:new Date(),rating:4,text:"Pagination fixture"})));
 const first=await owner("get","reviews?status=pending").expect(200);
 const last=await owner("get","reviews?status=pending&offset=100").expect(200);
 assert.equal(first.body.hasMore,true);
 assert.equal(last.body.hasMore,false);
 assert.equal(new Set([...first.body.items,...last.body.items].map(x=>x.id)).size,101);
 const requestReturn=()=>customer("post","customer/returns").send({orderId,reason:"Packaging damaged on arrival"});
 await requestReturn().expect(201);
 await requestReturn().expect(409);
 const returns=await customer("get","customer/returns").expect(200);
 const id=returns.body.items[0].id;
 for(const body of [{status:"Approved"},{status:"Received",restock:true},
  {status:"Refunded",refundMethod:"Cash",refundAmount:195,refundReference:"TEST-ONLY"}])
  await owner("patch","returns/"+id).send(body).expect(200);
 assert.equal(await stock(),3);
 await customer("get","customer/returns").expect(200).expect(r=>assert.equal(r.body.items[0].status,"Refunded"));
 const mailCount=messages.length;
 const cancel=await customer("post","orders").send({...payload,requestId:randomUUID()}).expect(201);
 assert.equal(messages.length,mailCount);
 await requestCancel(cancel.body.orderId).expect(201);
 await owner("get","orders").expect(200).expect(r=>assert.equal(r.body.items[0].cancellation.status,"Requested"));
 await owner("patch","orders/"+cancel.body.orderId).send({action:"approveCancellation"}).expect(200);
 await owner("patch","orders/"+cancel.body.orderId).send({action:"approveCancellation"}).expect(409);
 await customer("get","customer/orders").expect(200).expect(r=>assert.equal(r.body.items.find(o=>o.id===cancel.body.orderId).cancellation,"Approved"));
 assert.equal(await stock(),3);
 await track(cancel.body.orderId).expect(200).expect(r=>{
  assert.equal(r.body.order.status,"Cancelled");
  assert.equal(r.body.order.dispatch,null);
 });
 const coupon={code:"SAVE25",active:true,type:"fixed",value:25,minimumSubtotal:150,maxUses:5,startsAt:new Date(Date.now()-86400000).toISOString(),expiresAt:new Date(Date.now()+86400000).toISOString()};
 await owner("post","coupons").send(coupon).expect(201);
 await owner("post","coupons").send(coupon).expect(409);
 const preview=subtotal=>customer("post","customer/coupon/preview").send({code:coupon.code,subtotal});
 await preview(149).expect(422);
 await preview(150).expect(200).expect(r=>assert.equal(r.body.discount,25));
 const discounted={...payload,requestId:randomUUID(),couponCode:coupon.code};
 await customer("post","orders").send(discounted).expect(409);
 assert.equal(await stock(),3);
 assert.equal(await db.collection("coupon_redemptions").countDocuments({code:coupon.code}),0);
 discounted.review={...payload.review,discount:2500,total:17000};
 const paid=await customer("post","orders").send(discounted).expect(201);
 assert.equal(paid.body.total,170);
 await track(paid.body.orderId).expect(200).expect(r=>{
  assert.equal(r.body.order.discount,25);
  assert.equal(r.body.order.total,170);
 });
 await customer("post","orders").send(discounted).expect(200);
 assert.equal(await stock(),2);
 assert.equal((await db.collection("coupons").findOne({_id:coupon.code})).usedCount,1);
 await preview(150).expect(422);
 await customer("post","customer/logout").expect(200).expect("Set-Cookie",/Max-Age=0/);
 // Exercise real staff cookies and authorization middleware against the disposable database.
 const roles={catalog:["overview","products","commerce"],fulfillment:["overview","orders"],support:["overview","enquiries","customers"],analyst:["overview","sales"]};
 const allowed={catalog:["products","inventory/export"],fulfillment:["orders","orders/export"],support:["enquiries","customers"],analyst:["sales-insights"]};
 const staffPassword="FixtureStrong#12345";
 const staffLogin=username=>api.post("/api/admin/login").send({username,password:staffPassword});
 for(const [role,sections] of Object.entries(roles)){
  const username="fixture."+role;
  const created=await owner("post","staff").send({username,role,password:staffPassword}).expect(201);
  const staffId=created.body.id;
  const token=cookie(await staffLogin(username).expect(200));
  const staff=(method,path)=>api[method]("/api/admin/"+path).set("Cookie",token);
  await staff("get","session").expect(200).expect(r=>{assert.equal(r.body.role,role);assert.deepEqual(r.body.sections,sections)});
  await staff("get","launch-checks").expect(403);
  await staff("get",invoicePath).expect(role==="fulfillment"?200:403);
  for(const path of Object.values(allowed).flat())await staff("get",path).expect(allowed[role].includes(path)?200:403);
  for(const [method,path] of [["get","field-performance"],["get","reviews"],["patch","reviews/"+pending.body.items[0].id],["get","staff"],["post","staff"],["patch","staff/"+staffId],["get","coupons"],["post","coupons"],["patch","coupons/TEST10"],["get","returns"],["get","activity"],["put","store-settings"],["put","business-settings"],["put","storefront/content"],["delete","products/"+staffId],["delete","enquiries/"+staffId]]){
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
 // Verify bounded lists on the same disposable replica, including records past the old caps.
 const stamp=new Date("2026-01-01T18:30:00Z");
 await db.collection("enquiries").insertMany(Array.from({length:205},(_,i)=>({
  name:"Batch "+i,phone:"",type:"Retail",status:"New",message:i===0?"[literal]":"Other",createdAt:stamp
 })));
 const inboxPage=await owner("get","enquiries?page=9&limit=25&from=2026-01-02&to=2026-01-02").expect(200);
 assert.equal(inboxPage.body.items.length,5);
 assert.equal(inboxPage.body.total,205);
 assert.equal(inboxPage.body.items.at(-1).name,"Batch 0");
 const literal=await owner("get","enquiries?page=1&type=Retail").set("X-Store-Search",encodeURIComponent("[literal]")).expect(200);
 assert.equal(literal.body.total,1);
 assert.ok(literal.body.counts.New>=205);
 await owner("get","enquiries?page=1&from=2026-02-30").expect(400);
 // Isolate contact validation and retrieval from the bulk pagination fixture above.
 await api.get("/api/storefront-config").expect(200).expect(r=>assert.equal(r.body.enquiryEmail,true));
 const question={name:"Test shopper",type:"Retail",message:"What is in the box?",items:[{name:"Fixture Rose",code:"TEST-ROSE",size:"6 ml"}]};
 await api.post("/api/enquiries").send(question).expect(400);
 await api.post("/api/enquiries").send({...question,email:"invalid"}).expect(400);
 await api.post("/api/enquiries").send({...question,email:"Shopper@example.invalid"}).expect(201);
 await api.post("/api/enquiries").send({...question,phone:"+91 99999 99999",items:[]}).expect(201);
 for(const query of ["shopper@example.invalid","TEST-ROSE"]){
  const result=await owner("get","enquiries?page=1").set("X-Store-Search",encodeURIComponent(query)).expect(200);
  assert.equal(result.body.total,1);
  assert.equal(result.body.items[0].email,"shopper@example.invalid");
  assert.deepEqual(result.body.items[0].items,question.items);
 }
 await owner("get","orders?page=0").expect(400);
 await owner("get","orders?page=1&limit=50000").expect(400);
 await api.get("/api/admin/orders?page=1").expect(401);
 await db.collection("products").insertMany(Array.from({length:305},(_,i)=>({code:"ZZ-"+i,name:"Batch "+i,active:false})));
 const batch=await owner("get","products?page=4&limit=100").expect(200);
 assert.ok(batch.body.total>=305);
 assert.ok(batch.body.items.length>=5);
 const seed=await db.collection("orders").insertOne({name:"Order sample",createdAt:stamp,status:"New",cancellation:{status:"Requested"}});
 const matching=await owner("get","orders?page=1&status=Cancellation%20requests").set("X-Store-Search",seed.insertedId.toString()).expect(200);
 assert.equal(matching.body.items[0].id,seed.insertedId.toString());
 assert.equal(matching.body.total,1);
 await owner("post","logout").expect(200).expect("Set-Cookie",/Max-Age=0/);
});
