import express from "express";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { MongoClient, ObjectId } from "mongodb";
import { createHash } from "node:crypto";
import { seedStarterCatalogue } from "./starter-catalogue.js";
import { seedExpandedCatalogue } from "./expanded-catalogue.js";
import { bulkPricePlan } from "./bulk-prices.js";
import { normalizeOrder,orderStates } from "./orders.js";
import {trackingInput,trackingResponse} from "./order-tracking.js";
import {canTransition,canRestockOnCancellation} from "./order-workflow.js";
import {validateDispatch} from "./order-detail.js";
import {defaultCommerce,validateCommerce,shippingQuote,stockInput} from "./commerce.js";
import {customerPhone,phoneVariants,customerWishlist,customerOrderSummary,otpConfigured,twilioVerify} from "./customer-accounts.js";
import {salesWindow,orderSalesPipeline,summarizeSales,lowStockProducts} from "./sales-insights.js";

const app=express();
app.disable("x-powered-by");
app.set("trust proxy",1);
app.use(helmet({contentSecurityPolicy:false}));
app.use(express.json({limit:"64kb"}));
let dbPromise;
async function database(){
 if(!process.env.MONGODB_URI)throw Object.assign(new Error("Database not configured"),{status:503});
 if(!dbPromise){dbPromise=(async()=>{const client=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:5000});await client.connect();const db=client.db(process.env.MONGODB_DB_NAME||"sugandh_virasat");await db.collection("login_attempts").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("enquiry_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("order_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("tracking_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("customer_otp_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("products").createIndex({code:1},{unique:true});await db.collection("orders").createIndex({checkoutRequestId:1},{unique:true,partialFilterExpression:{checkoutRequestId:{$type:"string"}}});const seed=await seedStarterCatalogue(db);if(seed.added)console.info("Starter catalogue populated",{added:seed.added});const expansion=await seedExpandedCatalogue(db);if(expansion.added)console.info("Expanded catalogue populated",{added:expansion.added});return db})().catch(e=>{dbPromise=null;throw e})}
 return dbPromise;
}
const secret=()=>{if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32)throw Object.assign(new Error("Authentication not configured"),{status:503});return new TextEncoder().encode(process.env.SESSION_SECRET)};
const clean=(v,n=160)=>typeof v==="string"?v.trim().slice(0,n):"";
const bad=(res,message="Invalid input")=>res.status(400).json({error:message});
const allowedCategories=["Floral","Earthy","Woody","Musk","Spiced"];
const allowedSizes=["3 ml","6 ml","12 ml"];
const statuses=["New","Contacted","In Progress","Resolved","Closed"];
const siteCheck=(req,res,next)=>{if(["POST","PATCH","PUT","DELETE"].includes(req.method)){const origin=req.get("origin");const host=req.get("host");if(origin){try{const parsed=new URL(origin);const trustedOrigin=parsed.protocol==="https:"&&parsed.host==="sugandhvirasat.vercel.app";if(parsed.host!==host&&!trustedOrigin){console.warn("Cross-origin write rejected",{path:req.path});return res.status(403).json({error:"Origin not allowed"})}}catch{console.warn("Invalid Origin header",{path:req.path});return res.status(403).json({error:"Invalid origin"})}}}next()};
app.use(siteCheck);
async function auth(req,res,next){try{const raw=req.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith("sv_session="))?.slice(11);if(!raw)return res.status(401).json({error:"Sign in required"});await jwtVerify(raw,secret(),{issuer:"sugandh-virasat",audience:"admin"});next()}catch{return res.status(401).json({error:"Session expired"})}}
function requireId(req,res){if(!ObjectId.isValid(req.params.id)){bad(res,"Invalid record ID");return null}return new ObjectId(req.params.id)}
// All prices are INR amounts per bottle size. They are optional when hidden.
// Accept only finite positive amounts with up to two decimal places; reject
// malformed or excessive values instead of silently coercing them.
export function productBody(x){
 if(!x||typeof x!=="object"||Array.isArray(x))return null;
 const name=clean(x.name,100),code=clean(x.code,40),category=clean(x.category,40),
  description=clean(x.description,1000),imageUrl=clean(x.imageUrl,600),sizes=x.sizes;
 if(!name||!code||!allowedCategories.includes(category)||!Array.isArray(sizes)||!sizes.length||
    sizes.some(s=>!allowedSizes.includes(s)))return null;
 if(imageUrl){try{const u=new URL(imageUrl);if(u.protocol!=="https:")return null}catch{return null}}
 const showPrice=x.showPrice===true;
 const incoming=x.prices===undefined?{}:x.prices;
 if(!incoming||typeof incoming!=="object"||Array.isArray(incoming)||
    Object.keys(incoming).some(key=>!allowedSizes.includes(key)))return null;
 const prices={};
 for(const size of allowedSizes){
  const raw=incoming[size];
  if(raw===undefined||raw===null||raw==="")continue;
  if(typeof raw!=="number"&&typeof raw!=="string")return null;
  const value=typeof raw==="string"?raw.trim():String(raw);
  if(!/^(?:0\.\d{1,2}|[1-9]\d{0,6}(?:\.\d{1,2})?)$/.test(value))return null;
  const amount=Number(value);
  if(!Number.isFinite(amount)||amount<=0||amount>9999999)return null;
  prices[size]=amount;
 }
 const uniqueSizes=[...new Set(sizes)];

 if(showPrice&&uniqueSizes.some(size=>prices[size]===undefined))return null;
 return {name,code,category,description,imageUrl,sizes:uniqueSizes,
  active:x.active!==false,featured:x.featured===true,showPrice,prices,updatedAt:new Date()};
}
// Only publish pricing when the administrator explicitly enables it AND every
// listed size has a complete, valid amount. Hidden prices never leave the API.
export function publicProduct(product,id){
 const {prices,sizes,stock,...rest}=product;
 const valid=product.showPrice===true&&Array.isArray(sizes)&&sizes.length>0&&
  sizes.every(size=>allowedSizes.includes(size)&&typeof prices?.[size]==="number"&&
    Number.isFinite(prices[size])&&prices[size]>0&&prices[size]<=9999999);
 return {...rest,sizes,showPrice:valid,availability:rest.trackInventory===true?Object.fromEntries(sizes.map(size=>[size,Number.isInteger(stock?.[size])&&stock[size]>0])):{},...(valid?{prices:Object.fromEntries(sizes.map(size=>[size,prices[size]]))}:{}),id};
}
app.get("/api/health",async(req,res)=>{try{await database();res.json({ok:true,database:"connected"})}catch{res.status(503).json({ok:false,database:"unavailable"})}});
app.get("/api/products",async(req,res,next)=>{try{const db=await database();const items=await db.collection("products").find({active:true},{projection:{name:1,code:1,category:1,description:1,imageUrl:1,sizes:1,featured:1,showPrice:1,prices:1,trackInventory:1,stock:1}}).sort({code:1}).limit(200).toArray();res.json({items:items.map(({_id,...p})=>publicProduct(p,String(_id)))})}catch(e){next(e)}});
app.post("/api/enquiries",async(req,res,next)=>{try{const db=await database();const {name,type,message,items=[],website}=req.body||{};if(website)return res.status(202).json({ok:true});
const n=clean(name,100),msg=clean(message,1000),kind=clean(type,30),phone=clean(req.body?.phone,24).replace(/[\s()-]/g,"");
if(phone&&!/^\+?[0-9]{10,15}$/.test(phone))return bad(res,"Enter a valid contact number or leave it blank");if(!n)return bad(res,"Please enter your name");if(msg.length<5)return bad(res,"Message must be at least 5 characters");if(!["Retail","Wholesale","Gifting"].includes(kind)||!Array.isArray(items)||items.length>20)return bad(res);
const normalized=items.map(i=>({name:clean(i.name,100),size:clean(i.size,20)}));if(normalized.some(i=>!i.name||!allowedSizes.includes(i.size)))return bad(res);
const key=(req.ip||"anonymous").slice(0,120);const {createHash}=await import("node:crypto");const id=createHash("sha256").update((process.env.SESSION_SECRET||"sv")+key).digest("hex");const now=new Date(),expiration=new Date(Date.now()+60*60*1000);
const counter=await db.collection("enquiry_limits").findOneAndUpdate({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:expiration}},{upsert:true,returnDocument:"after"});
const count=counter?.value?.count??counter?.count;
if(typeof count!=="number"){console.error("Enquiry rate-limit counter did not return a document");return res.status(503).json({error:"Enquiry service temporarily unavailable"})}
if(count>12)return res.status(429).json({error:"Too many enquiries. Please try again later"});
const doc={name:n,type:kind,phone,message:msg,items:normalized,status:"New",createdAt:now,updatedAt:now};await db.collection("enquiries").insertOne(doc);res.status(201).json({ok:true})}catch(e){next(e)}});
async function readCommerce(db){
 const doc=await db.collection("store_settings").findOne({_id:"commerce"});
 return doc?{shipping:doc.shipping,policies:doc.policies}:defaultCommerce();
}
app.get("/api/storefront-config",async(req,res,next)=>{
 try{
  const db=await database();const settings=await readCommerce(db);
  const {pincodes,...shipping}=settings.shipping;
  res.json({shipping:{...shipping,deliveryCoverageConfigured:(pincodes||[]).length>0},policies:settings.policies});
 }catch(e){next(e)}
});
app.get("/api/shipping/check",async(req,res,next)=>{
 try{
  const db=await database(),settings=await readCommerce(db);
  const subtotal=Number(req.query.subtotal);
  if(!Number.isFinite(subtotal)||subtotal<0||subtotal>10000000)return bad(res,"Invalid subtotal");
  const result=shippingQuote(settings,String(req.query.pincode||""),subtotal);
  res.json(result);
 }catch(e){next(e)}
});
app.get("/api/admin/store-settings",auth,async(req,res,next)=>{
 try{res.json(await readCommerce(await database()))}catch(e){next(e)}
});
app.put("/api/admin/store-settings",auth,async(req,res,next)=>{
 try{
  const parsed=validateCommerce(req.body);
  if(parsed.error)return bad(res,parsed.error);
  const db=await database();
  await db.collection("store_settings").updateOne({_id:"commerce"},{$set:{...parsed.settings,updatedAt:new Date()}},{upsert:true});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.patch("/api/admin/products/:id/stock",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const db=await database(),product=await db.collection("products").findOne({_id:id});
  if(!product)return res.status(404).json({error:"Product not found"});
  const stock=stockInput(req.body,product.sizes||[]);
  if(!stock)return bad(res,"Provide whole-number stock quantities for all available bottle sizes");
  // Prevent a stale admin form from silently overwriting stock reserved by a
  // concurrent checkout. Compare the quantities read before updating.
  const condition={_id:id,trackInventory:product.trackInventory===true?true:{$ne:true}};
  for(const size of (product.sizes||[])){
   const field="stock."+size;
   condition[field]=product.stock?.[size]===undefined?{$exists:false}:product.stock[size];
  }
  const updated=await db.collection("products").updateOne(condition,{$set:{...stock,updatedAt:new Date()}});
  if(updated.matchedCount!==1)return res.status(409).json({error:"Inventory changed during editing. Reload the product and retry."});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.post("/api/orders",async(req,res,next)=>{
 try{
  const orderRequest=req.body;
  if(!Array.isArray(orderRequest?.items)||!orderRequest.items.length||orderRequest.items.length>20)return bad(res,"Select 1 to 20 cart items");
  if(orderRequest.website)return res.status(202).json({ok:true});
  const requestId=typeof orderRequest.requestId==="string"?orderRequest.requestId.trim():"";
  if(requestId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))return bad(res,"Invalid checkout request ID");
  // Fingerprint prevents reuse of an existing request ID for a different order.
  const signature=requestId?createHash("sha256").update(JSON.stringify({
   name:orderRequest.name,phone:orderRequest.phone,address:orderRequest.address,
   city:orderRequest.city,state:orderRequest.state,pincode:orderRequest.pincode,
   notes:orderRequest.notes||"",items:orderRequest.items
  })).digest("hex"):null;
  const db=await database();
  const receipt=order=>({ok:true,orderId:String(order._id),subtotal:order.subtotal,
    shipping:order.shipping,total:order.total,status:order.status,
    message:"COD order request received. We will confirm fulfilment."});
  const duplicateResponse=async()=>{
   if(!requestId)return false;
   const prior=await db.collection("orders").findOne({checkoutRequestId:requestId});
   if(!prior)return false;
   if(prior.checkoutSignature!==signature){
    res.status(409).json({error:"This checkout request was already used for different details. Check order tracking or contact us."});
   }else{res.status(200).json(receipt(prior))}
   return true;
  };
  if(await duplicateResponse())return;
  const codes=[...new Set(orderRequest.items.map(item=>typeof item?.code==="string"?item.code.slice(0,40):""))];
  const catalogue=await db.collection("products").find({code:{$in:codes},active:true},{projection:{name:1,code:1,prices:1,sizes:1,showPrice:1,active:1,stock:1,trackInventory:1}}).toArray();
  const result=normalizeOrder(orderRequest,catalogue);
  if(result.error)return bad(res,result.error);
  const settings=await readCommerce(db);
  const quote=shippingQuote(settings,result.order.pincode,result.order.total);
  if(!quote.available)return res.status(400).json({error:quote.reason});
  const shipping=quote.shipping;
  result.order.subtotal=result.order.total;
  result.order.shipping=shipping;
  result.order.total=Math.round((result.order.subtotal+shipping)*100)/100;
  if(result.order.total>10000000)return bad(res,"Order total exceeds checkout limit");
  // Separate checkout rate limit from the existing enquiry rate limit.
  const id=createHash("sha256").update("orders|"+(process.env.SESSION_SECRET||"sv")+"|"+(req.ip||"unknown")).digest("hex");
  const expiry=new Date(Date.now()+60*60*1000);
  const hit=await db.collection("order_limits").findOneAndUpdate({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:expiry}},{upsert:true,returnDocument:"after"});
  const attempts=hit?.value?.count??hit?.count;
  if(typeof attempts!=="number")return res.status(503).json({error:"Checkout temporarily unavailable"});
  if(attempts>5)return res.status(429).json({error:"Too many order requests. Please try later"});
  if(requestId){result.order.checkoutRequestId=requestId;result.order.checkoutSignature=signature;}
  // Check and decrement every size atomically inside a MongoDB transaction.
  // A failed line aborts all stock changes and the order insert.
  const session=db.client.startSession();
  let inserted;
  try{
   await session.withTransaction(async()=>{
    for(const line of result.order.items){
     const field="stock."+line.size;
     const stockResult=await db.collection("products").updateOne(
      {code:line.code,active:true,showPrice:true,trackInventory:true,
       sizes:line.size,[field]:{$gte:line.quantity},
       ["prices."+line.size]:line.unitPrice},
      {$inc:{[field]:-line.quantity},$set:{updatedAt:new Date()}},{session});
     if(stockResult.modifiedCount!==1)throw Object.assign(new Error("Stock changed for "+line.name+". Please refresh your bag."),{status:409});
    }
    result.order.stockReserved=true;
    result.order.statusHistory=[{status:"New",at:result.order.createdAt}];
    inserted=await db.collection("orders").insertOne(result.order,{session});
   });
  }catch(e){
   if(e?.code===11000&&await duplicateResponse())return;
   throw e;
  }finally{await session.endSession()}
  res.status(201).json({ok:true,orderId:String(inserted.insertedId),subtotal:result.order.subtotal,shipping,total:result.order.total,status:"New",message:"COD order request received. We will confirm fulfilment."});
 }catch(e){
  if(e?.status===409)return res.status(409).json({error:e.message});
  next(e);
 }
});
app.post("/api/orders/track",async(req,res,next)=>{
 try{
  const validated=trackingInput(req.body);
  if(!validated)return bad(res,"Enter a valid order reference and contact number");
  const db=await database();
  const key=createHash("sha256").update("tracking|"+(process.env.SESSION_SECRET||"sv")+"|"+(req.ip||"unknown")).digest("hex");
  const hit=await db.collection("tracking_limits").findOneAndUpdate(
   {_id:key},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+60*60*1000)}},
   {upsert:true,returnDocument:"after"});
  const count=hit?.value?.count??hit?.count;
  if(typeof count!=="number")return res.status(503).json({error:"Order tracking temporarily unavailable"});
  if(count>10)return res.status(429).json({error:"Too many tracking attempts. Please try later"});
  const order=await db.collection("orders").findOne({_id:new ObjectId(validated.orderId)});
  const result=trackingResponse(order,validated.phone);
  if(!result)return res.status(404).json({error:"No matching order found. Check the reference and phone number."});
  res.set("Cache-Control","no-store");
  res.json({order:result});
 }catch(e){next(e)}
});
// Independent customer session: admin credentials and cookies are never reused.
async function customerAuth(req,res,next){
 try{
  const raw=req.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith("sv_customer="))?.slice(12);
  if(!raw)return res.status(401).json({error:"Customer sign-in required"});
  const {payload}=await jwtVerify(raw,secret(),{issuer:"sugandh-virasat",audience:"customer"});
  if(payload.role!=="customer"||!customerPhone(payload.phone)||payload.phone!==customerPhone(payload.phone))return res.status(401).json({error:"Invalid customer session"});
  req.customerPhone=payload.phone;next();
 }catch{return res.status(401).json({error:"Customer session expired"})}
}
const customerCookie=(value,maxAge)=>`sv_customer=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${maxAge}`;
async function otpLimit(db,phone,ip,action){
 // Count across BOTH caller IP and phone to prevent distributed brute force.
 const keys=[ip,phone].map((value,i)=>createHash("sha256").update("customer-otp|"+action+"|"+i+"|"+secret().toString()+"|"+value).digest("hex"));
 const allowed=action==="send"?5:10;
 for(const key of keys){
  const hit=await db.collection("customer_otp_limits").findOneAndUpdate(
   {_id:key},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+3600000)}},
   {upsert:true,returnDocument:"after"});
  const count=hit?.value?.count??hit?.count;
  if(typeof count!=="number")throw Object.assign(new Error("Verification temporarily unavailable"),{status:503});
  if(count>allowed)return false;
 }
 return true;
}
app.get("/api/customer/config",(req,res)=>{res.set("Cache-Control","no-store");res.json({otpEnabled:otpConfigured()})});
app.post("/api/customer/otp/send",async(req,res,next)=>{
 try{
  if(!otpConfigured())return res.status(503).json({error:"Customer SMS login is not yet available"});
  const phone=customerPhone(req.body?.phone);
  if(!phone)return bad(res,"Enter a valid Indian mobile number");
  const db=await database();
  if(!await otpLimit(db,phone,req.ip||"unknown","send"))return res.status(429).json({error:"Too many verification requests. Try later"});
  const ok=await twilioVerify("send",phone);
  if(!ok)return res.status(503).json({error:"SMS could not be sent"});
  res.set("Cache-Control","no-store");res.json({ok:true,message:"Verification code sent"});
 }catch(e){next(e)}
});
app.post("/api/customer/otp/check",async(req,res,next)=>{
 try{
  if(!otpConfigured())return res.status(503).json({error:"Customer SMS login is not yet available"});
  const phone=customerPhone(req.body?.phone),code=req.body?.code;
  if(!phone||typeof code!=="string"||!/^[0-9]{4,10}$/.test(code))return bad(res,"Enter a valid mobile number and verification code");
  const db=await database();
  if(!await otpLimit(db,phone,req.ip||"unknown","check"))return res.status(429).json({error:"Too many verification attempts. Try later"});
  if(!await twilioVerify("check",phone,code))return res.status(401).json({error:"Incorrect or expired verification code"});
  const token=await new SignJWT({role:"customer",phone}).setProtectedHeader({alg:"HS256"}).setIssuer("sugandh-virasat").setAudience("customer").setIssuedAt().setExpirationTime("7d").sign(secret());
  res.set("Set-Cookie",customerCookie(token,604800));res.set("Cache-Control","no-store");res.json({ok:true,phone});
 }catch(e){next(e)}
});
app.get("/api/customer/session",customerAuth,(req,res)=>{res.set("Cache-Control","no-store");res.json({phone:req.customerPhone})});
app.post("/api/customer/logout",(req,res)=>{res.set("Set-Cookie",customerCookie("",0));res.json({ok:true})});
app.get("/api/customer/orders",customerAuth,async(req,res,next)=>{
 try{
  const db=await database();
  // No phone-only public lookup. Only an OTP-verified customer session can list orders.
  const orders=await db.collection("orders").find({phone:{$in:phoneVariants(req.customerPhone)}},
   {projection:{_id:1,status:1,createdAt:1,total:1,items:1}})
   .sort({createdAt:-1}).limit(100).toArray();
  res.set("Cache-Control","no-store");res.json({items:orders.map(customerOrderSummary)});
 }catch(e){next(e)}
});
app.get("/api/customer/wishlist",customerAuth,async(req,res,next)=>{
 try{
  const db=await database(),entry=await db.collection("customer_wishlists").findOne({_id:req.customerPhone});
  res.set("Cache-Control","no-store");res.json({codes:entry?.codes||[]});
 }catch(e){next(e)}
});
app.put("/api/customer/wishlist",customerAuth,async(req,res,next)=>{
 try{
  const codes=customerWishlist(req.body?.codes);if(!codes)return bad(res,"Enter up to 40 unique product codes");
  const db=await database();
  await db.collection("customer_wishlists").updateOne({_id:req.customerPhone},{$set:{codes,updatedAt:new Date()}},{upsert:true});
  res.set("Cache-Control","no-store");res.json({codes});
 }catch(e){next(e)}
});
app.get("/api/admin/sales-insights",auth,async(req,res,next)=>{
 try{
  const window=String(req.query.window||"30");
  const match=salesWindow(window);
  if(match===null)return bad(res,"Choose a valid reporting period");
  const db=await database();
  const [facets,stockProducts]=await Promise.all([
   db.collection("orders").aggregate(orderSalesPipeline(match)).toArray(),
   db.collection("products").find({active:true,trackInventory:true},{projection:{_id:0,code:1,name:1,sizes:1,stock:1,active:1,trackInventory:1}}).toArray()
  ]);
  res.set("Cache-Control","no-store");
  res.json({window,report:summarizeSales(facets[0],lowStockProducts(stockProducts))});
 }catch(e){next(e)}
});
app.get("/api/admin/orders",auth,async(req,res,next)=>{
 try{const db=await database();const records=await db.collection("orders").find({}).sort({createdAt:-1}).limit(200).toArray();res.json({items:records.map(({_id,...r})=>({...r,id:String(_id)}))})}catch(e){next(e)}
});
app.patch("/api/admin/orders/:id",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const status=clean(req.body?.status,30);
  if(!orderStates.includes(status))return bad(res,"Invalid order status");
  const db=await database();
  const session=db.client.startSession();let found=false;
  try{
   await session.withTransaction(async()=>{
    const order=await db.collection("orders").findOne({_id:id},{session});
    if(!order)return;
    found=true;
    if(!canTransition(order.status,status))throw Object.assign(new Error("Invalid order transition from "+order.status+" to "+status),{status:409});
    if(status===order.status)return;
    if(status==="Cancelled"&&canRestockOnCancellation(order.status,order)){
     for(const line of order.items){
      const restored=await db.collection("products").updateOne(
       {code:line.code,trackInventory:true},{$inc:{["stock."+line.size]:line.quantity}},{session});
      if(restored.matchedCount!==1)throw Object.assign(new Error("Unable to restore stock for "+line.code+". Check inventory."),{status:409});
     }
    }
    const now=new Date();
    const update={$set:{status,updatedAt:now,...(status==="Cancelled"?{stockReserved:false}:{})},
      $push:{statusHistory:{status,at:now}}};
    const changed=await db.collection("orders").updateOne({_id:id,status:order.status},update,{session});
    if(changed.matchedCount!==1)throw Object.assign(new Error("Order changed. Refresh and retry."),{status:409});
   });
  }finally{await session.endSession()}
  res.status(found?200:404).json({ok:found});
 }catch(e){if(e?.status===409)return res.status(409).json({error:e.message});next(e)}
});
app.patch("/api/admin/orders/:id/dispatch",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const parsed=validateDispatch(req.body);
  if(parsed.error)return bad(res,parsed.error);
  const db=await database();
  const result=await db.collection("orders").updateOne(
   {_id:id,status:{$in:["Confirmed","Packed","Shipped"]}},
   {$set:{dispatch:parsed.dispatch,updatedAt:new Date()}});
  if(result.matchedCount===0){
   const exists=await db.collection("orders").findOne({_id:id},{projection:{_id:1}});
   return res.status(exists?409:404).json({error:exists?"Dispatch details can be set only for confirmed, packed or shipped orders":"Order not found"});
  }
  res.json({ok:true,dispatch:parsed.dispatch});
 }catch(e){next(e)}
});
app.post("/api/admin/login",async(req,res,next)=>{try{const hash=process.env.ADMIN_PASSWORD_HASH,user=process.env.ADMIN_USERNAME;if(!hash||!user)return res.status(503).json({error:"Admin login not configured"});secret();
const db=await database();const ip=req.ip||"unknown";const {createHash}=await import("node:crypto");const id=createHash("sha256").update("login"+ip).digest("hex");const previous=await db.collection("login_attempts").findOne({_id:id});if(previous?.count>=5)return res.status(429).json({error:"Too many sign-in attempts. Try again later"});
const username=clean(req.body?.username,100),password=typeof req.body?.password==="string"?req.body.password:"";
const match=await bcrypt.compare(password,hash);if(username!==user||!match){await db.collection("login_attempts").updateOne({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+15*60*1000)}},{upsert:true});return res.status(401).json({error:"Invalid username or password"})}
await db.collection("login_attempts").deleteOne({_id:id});const token=await new SignJWT({role:"admin"}).setProtectedHeader({alg:"HS256"}).setIssuer("sugandh-virasat").setAudience("admin").setIssuedAt().setExpirationTime("8h").sign(secret());res.set("Set-Cookie",`sv_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800`);res.json({ok:true})}catch(e){next(e)}});
app.post("/api/admin/logout",auth,(req,res)=>{res.set("Set-Cookie","sv_session=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0");res.json({ok:true})});
app.get("/api/admin/session",auth,(req,res)=>res.json({ok:true}));
app.get("/api/admin/products",auth,async(req,res,next)=>{try{const db=await database();const items=await db.collection("products").find({}).sort({code:1}).limit(300).toArray();res.json({items:items.map(({_id,...x})=>({...x,id:String(_id)}))})}catch(e){next(e)}});
app.post("/api/admin/products",auth,async(req,res,next)=>{try{const doc=productBody(req.body);if(!doc)return bad(res);const db=await database();if(await db.collection("products").findOne({code:doc.code}))return res.status(409).json({error:"Product code already exists"});const r=await db.collection("products").insertOne({...doc,trackInventory:false,stock:{},createdAt:new Date()});res.status(201).json({id:String(r.insertedId)})}catch(e){next(e)}});
app.patch("/api/admin/products/bulk-prices",auth,async(req,res,next)=>{
 try{
  const ids=req.body?.ids;
  // Reject malformed or duplicate IDs before connecting to the database.
  if(!Array.isArray(ids)||ids.length<1||ids.length>100||ids.some(id=>typeof id!=="string"||!/^[a-f\d]{24}$/i.test(id))||new Set(ids).size!==ids.length)
   return bad(res,"Select 1 to 100 unique products");
  const db=await database();
  const objectIds=ids.map(id=>new ObjectId(id));
  const products=await db.collection("products").find({_id:{$in:objectIds}},{projection:{code:1,sizes:1,prices:1,showPrice:1}}).toArray();
  const plan=bulkPricePlan(req.body,products);
  if(plan.error)return bad(res,plan.error);
  const result=await db.collection("products").updateMany({_id:{$in:objectIds}},plan.update);
  if(result.matchedCount!==ids.length)return res.status(409).json({error:"Selected products changed. Reload and try again."});
  res.json({ok:true,updated:result.modifiedCount,matched:result.matchedCount});
 }catch(e){next(e)}
});
app.patch("/api/admin/products/:id",auth,async(req,res,next)=>{try{const id=requireId(req,res);if(!id)return;const doc=productBody(req.body);if(!doc)return bad(res);const db=await database();const duplicate=await db.collection("products").findOne({code:doc.code,_id:{$ne:id}});if(duplicate)return res.status(409).json({error:"Product code already exists"});const result=await db.collection("products").updateOne({_id:id},{$set:doc});if(!result.matchedCount)return res.status(404).json({error:"Not found"});res.json({ok:true})}catch(e){next(e)}});
app.delete("/api/admin/products/:id",auth,async(req,res,next)=>{try{const id=requireId(req,res);if(!id)return;const db=await database();const r=await db.collection("products").deleteOne({_id:id});res.status(r.deletedCount?200:404).json({ok:!!r.deletedCount})}catch(e){next(e)}});
app.post("/api/admin/image-upload-signature",auth,(req,res)=>{
 const cloudName=process.env.CLOUDINARY_CLOUD_NAME,apiKey=process.env.CLOUDINARY_API_KEY,apiSecret=process.env.CLOUDINARY_API_SECRET;
 if(!cloudName||!apiKey||!apiSecret)return res.status(503).json({error:"Image upload is not configured. Use an HTTPS image URL, or configure Cloudinary."});
 const params={folder:"sugandh-virasat/products",timestamp:Math.floor(Date.now()/1000)};
 const signature=createHash("sha1").update(Object.entries(params).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+"="+v).join("&")+apiSecret).digest("hex");
 return res.json({cloudName,apiKey,params,signature});
});
app.get("/api/admin/enquiries",auth,async(req,res,next)=>{try{const db=await database();const items=await db.collection("enquiries").find({}).sort({createdAt:-1}).limit(200).toArray();res.json({items:items.map(({_id,...x})=>({...x,id:String(_id)}))})}catch(e){next(e)}});
app.patch("/api/admin/enquiries/:id",auth,async(req,res,next)=>{try{const id=requireId(req,res);if(!id)return;const status=clean(req.body?.status,40);if(!statuses.includes(status))return bad(res,"Invalid status");const db=await database();const r=await db.collection("enquiries").updateOne({_id:id},{$set:{status,updatedAt:new Date()}});res.status(r.matchedCount?200:404).json({ok:!!r.matchedCount})}catch(e){next(e)}});
app.delete("/api/admin/enquiries/:id",auth,async(req,res,next)=>{try{const id=requireId(req,res);if(!id)return;const db=await database();const result=await db.collection("enquiries").deleteOne({_id:id});res.status(result.deletedCount?200:404).json({ok:!!result.deletedCount})}catch(e){next(e)}});
app.use((err,req,res,next)=>{if(err?.code===11000)return res.status(409).json({error:"Product code already exists"});console.error("API request failed",{route:req.path,method:req.method,type:err?.name||"Error",code:err?.code||null});res.status(err?.status||500).json({error:err?.status===503?"Service is not configured":"Request failed"})});
export default app;
