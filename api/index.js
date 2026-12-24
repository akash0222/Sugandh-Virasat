import {enquiryContact} from "./enquiry-contact.js";
import {adminPage} from "./admin-pages.js";
import {installInvoices,invoiceProfile} from "./order-invoice.js";
import {pendingNotice,deliverNotice} from "./order-notices.js";
import {launchChecks} from "./launch-checks.js";
import {installAddresses} from "./address-book.js";
import {installStats} from "./checkout-stats.js";
import {measurement,reportPipeline} from "./field-performance.js";
import {orderOptions,cancellable} from "./order-options.js";
import {testConfig,startTest,verifyTest} from "./payment-test.js";
import {matchesReview} from "./checkout-review.js";
import {productExtras} from "./merchandising.js";
import express from "express";
import helmet from "helmet";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { MongoClient, ObjectId } from "mongodb";
import { createHash } from "node:crypto";
import { seedStarterCatalogue } from "./starter-catalogue.js";
import { seedExpandedCatalogue } from "./expanded-catalogue.js";
import {productSitemap} from "./product-sitemap.js";
import { seedLifestyleCatalogue } from "./lifestyle-catalogue.js";
import { bulkPricePlan } from "./bulk-prices.js";
import { normalizeOrder,orderStates } from "./orders.js";
import {trackingInput,trackingResponse} from "./order-tracking.js";
import {canTransition,canRestockOnCancellation} from "./order-workflow.js";
import {validateDispatch,publicDispatch,orderHistory} from "./order-detail.js";
import {defaultCommerce,validateCommerce,shippingQuote,deliveryDetails,stockInput} from "./commerce.js";
import {normalizedEmail,customerWishlist,customerOrderSummary,emailEnabled,googleEnabled,codeDigest,otpMatches,generateEmailCode,sendEmailCode,verifyGoogleIdToken} from "./customer-accounts.js";
import {salesWindow,orderSalesPipeline,summarizeSales,lowStockProducts} from "./sales-insights.js";
import {CATEGORIES,ALL_SIZES,validVariant} from "./product-variants.js";
import {bulkInventoryInput} from "./bulk-inventory.js";
import {matchesStockRevision} from "./stock-revision.js";
import {inventoryCsv} from "./inventory-export.js";
import {orderCsv} from "./order-export.js";
import {inventoryAudit,orderStatusAudit} from "./admin-audit.js";
import {customerDirectoryQuery} from "./customer-directory.js";
import {defaultStorefrontContent,validateStorefrontContent,publicContent} from "./storefront-content.js";
import {reviewInput,publicReview,reviewPipeline,ratingSummary} from "./customer-reviews.js";
import {STAFF_ROLES,roleSections,staffAllowed,validStaffUsername,validStaffPassword} from "./staff-access.js";
import {couponCode,validateCoupon,couponDiscount} from "./coupons.js";
import {returnRequestInput,returnActionInput,publicReturn} from "./returns.js";
import {defaultBusinessSettings,validateBusinessSettings} from "./business-settings.js";

const app=express();
app.disable("x-powered-by");
app.set("trust proxy",1);
app.use(helmet());
// Never let browsers, proxies, or CDNs cache private sessions, order details,
// admin responses, or write receipts. This applies to success and error paths.
app.use((req,res,next)=>{
 if(/^\/api\/(?:admin|customer|orders)(?:\/|$)/.test(req.path)){
  res.set("Cache-Control","private, no-store, max-age=0");
  res.set("Pragma","no-cache");
  res.set("X-Robots-Tag","noindex, nofollow");
 }
 next();
});
app.use(express.json({limit:"64kb"}));
let dbPromise;
async function database(){
 if(!process.env.MONGODB_URI)throw Object.assign(new Error("Database not configured"),{status:503});
 if(!dbPromise){dbPromise=(async()=>{const client=new MongoClient(process.env.MONGODB_URI,{maxPoolSize:5,serverSelectionTimeoutMS:5000});await client.connect();const db=client.db(process.env.MONGODB_DB_NAME||"sugandh_virasat");await db.collection("login_attempts").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("enquiry_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("order_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("tracking_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("customer_otp_limits").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("customer_email_codes").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("products").createIndex({code:1},{unique:true});await db.collection("staff_accounts").createIndex({username:1},{unique:true});await db.collection("coupon_redemptions").createIndex({code:1,customerEmail:1},{unique:true});await db.collection("return_requests").createIndex({orderId:1},{unique:true});await db.collection("product_reviews").createIndex({customerEmail:1,code:1},{unique:true});await db.collection("product_reviews").createIndex({code:1,status:1,createdAt:-1,_id:-1});await db.collection("orders").createIndex({checkoutRequestId:1},{unique:true,partialFilterExpression:{checkoutRequestId:{$type:"string"}}});await db.collection("checkout_counts").createIndex({expiresAt:1},{expireAfterSeconds:0});await db.collection("field_counts").createIndex({expiresAt:1},{expireAfterSeconds:0});const seed=await seedStarterCatalogue(db);if(seed.added)console.info("Starter catalogue populated",{added:seed.added});const expansion=await seedExpandedCatalogue(db);if(expansion.added)console.info("Expanded catalogue populated",{added:expansion.added});const lifestyle=await seedLifestyleCatalogue(db);if(lifestyle.added)console.info("Lifestyle catalogue populated",{added:lifestyle.added});return db})().catch(e=>{dbPromise=null;throw e})}
 return dbPromise;
}
const secret=()=>{if(!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32)throw Object.assign(new Error("Authentication not configured"),{status:503});return new TextEncoder().encode(process.env.SESSION_SECRET)};
const clean=(v,n=160)=>typeof v==="string"?v.trim().slice(0,n):"";
const bad=(res,message="Invalid input")=>res.status(400).json({error:message});
const allowedCategories=CATEGORIES;
const allowedSizes=ALL_SIZES;
const statuses=["New","Contacted","In Progress","Resolved","Closed"];
const siteCheck=(req,res,next)=>{if(["POST","PATCH","PUT","DELETE"].includes(req.method)){const origin=req.get("origin");const host=req.get("host");if(origin){try{const parsed=new URL(origin);const trustedOrigin=parsed.protocol==="https:"&&parsed.host==="sugandhvirasat.vercel.app";if(parsed.host!==host&&!trustedOrigin){console.warn("Cross-origin write rejected",{path:req.path});return res.status(403).json({error:"Origin not allowed"})}}catch{console.warn("Invalid Origin header",{path:req.path});return res.status(403).json({error:"Invalid origin"})}}}next()};
app.use(siteCheck);
async function auth(req,res,next){
 try{
  const raw=req.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith("sv_session="))?.slice(11);
  if(!raw)return res.status(401).json({error:"Sign in required"});
  const {payload}=await jwtVerify(raw,secret(),{issuer:"sugandh-virasat",audience:"admin"});
  if(payload.role==="admin"||payload.role==="owner"){req.adminRole="owner";req.adminName="Owner";}
  else if(payload.role==="staff"&&typeof payload.uid==="string"&&ObjectId.isValid(payload.uid)){
   const db=await database();
   const staff=await db.collection("staff_accounts").findOne({_id:new ObjectId(payload.uid),active:true});
   if(!staff||staff.tokenVersion!==payload.tokenVersion||!STAFF_ROLES.includes(staff.role))return res.status(401).json({error:"Staff session revoked. Sign in again."});
   req.adminRole=staff.role;req.adminName=staff.username;req.staffId=staff._id;
  }else return res.status(401).json({error:"Invalid administrator session"});
  if(!staffAllowed(req.adminRole,req.method,req.path))return res.status(403).json({error:"You do not have permission for this action"});
  next();
 }catch{return res.status(401).json({error:"Session expired"})}
}
function ownerOnly(req,res,next){if(req.adminRole!=="owner")return res.status(403).json({error:"Owner access required"});next()}
function requireId(req,res){if(!ObjectId.isValid(req.params.id)){bad(res,"Invalid record ID");return null}return new ObjectId(req.params.id)}
// All prices are INR amounts per bottle size. They are optional when hidden.
// Accept only finite positive amounts with up to two decimal places; reject
// malformed or excessive values instead of silently coercing them.
export function productBody(x){
 if(!x||typeof x!=="object"||Array.isArray(x))return null;
 const name=clean(x.name,100),code=clean(x.code,40),category=clean(x.category,40),
  description=clean(x.description,1000),imageUrl=clean(x.imageUrl,600),sizes=x.sizes;
 if(!name||!code||!allowedCategories.includes(category)||!Array.isArray(sizes)||!sizes.length||
    sizes.some(s=>!validVariant(category,s)))return null;
 if(imageUrl){try{const u=new URL(imageUrl);if(u.protocol!=="https:")return null}catch{return null}}
 const extra=productExtras(x);if(!extra)return null;
 const showPrice=x.showPrice===true;
 const incoming=x.prices===undefined?{}:x.prices;
 if(!incoming||typeof incoming!=="object"||Array.isArray(incoming)||
    Object.keys(incoming).some(key=>!validVariant(category,key)))return null;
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
 return {...extra,name,code,category,description,imageUrl,sizes:uniqueSizes,
  active:x.active!==false,featured:x.featured===true,showPrice,prices,updatedAt:new Date()};
}
// Only publish pricing when the administrator explicitly enables it AND every
// listed size has a complete, valid amount. Hidden prices never leave the API.
export function publicProduct(product,id){
 const {prices,sizes:rawSizes,stock,...rest}=product;
 const sizes=Array.isArray(rawSizes)?rawSizes:[];
 const valid=product.showPrice===true&&Array.isArray(sizes)&&sizes.length>0&&
  sizes.every(size=>allowedSizes.includes(size)&&typeof prices?.[size]==="number"&&
    Number.isFinite(prices[size])&&prices[size]>0&&prices[size]<=9999999);
 return {...rest,sizes,showPrice:valid,availability:rest.trackInventory===true?Object.fromEntries(sizes.map(size=>[size,Number.isInteger(stock?.[size])&&stock[size]>0])):{},maxOrderQuantity:rest.trackInventory===true?Object.fromEntries(sizes.map(size=>[size,Number.isInteger(stock?.[size])?Math.min(10,Math.max(0,stock[size])):0])):{},...(valid?{prices:Object.fromEntries(sizes.map(size=>[size,prices[size]]))}:{}),id};
}
app.get("/api/health",async(req,res)=>{res.set("Cache-Control","no-store");if(/^[0-9a-f]{40}$/i.test(process.env.RENDER_GIT_COMMIT||""))res.set("X-Store-Revision",process.env.RENDER_GIT_COMMIT);try{await database();res.json({ok:true,database:"connected"})}catch{res.status(503).json({ok:false,database:"unavailable"})}});
app.get("/api/product-sitemap.xml",async(req,res,next)=>{
 try{
  const db=await database();
  const items=await db.collection("products").find({active:true},{projection:{_id:0,code:1}}).toArray();
  res.set("Cache-Control","public, max-age=300, s-maxage=900").type("application/xml").send(productSitemap(items));
 }catch(error){next(error)}
});
app.get("/api/products",async(req,res,next)=>{try{const db=await database();const items=await db.collection("products").find({active:true},{projection:{name:1,code:1,category:1,description:1,imageUrl:1,gallery:1,fragranceNotes:1,scentProfile:1,longevity:1,application:1,ingredients:1,createdAt:1,sizes:1,featured:1,showPrice:1,prices:1,trackInventory:1,stock:1}}).sort({code:1}).limit(200).toArray();res.json({items:items.map(({_id,...p})=>publicProduct(p,String(_id)))})}catch(e){next(e)}});
// Public bestsellers are derived only from delivered COD orders, never invented ratings.
app.get("/api/storefront/bestsellers",async(req,res,next)=>{
 try{
  const db=await database();
  const rows=await db.collection("orders").aggregate([
   {$match:{status:"Delivered"}},
   {$unwind:"$items"},
   {$match:{"items.code":{$type:"string"},"items.quantity":{$gt:0}}},
   {$group:{_id:"$items.code",units:{$sum:"$items.quantity"}}},
   {$sort:{units:-1,_id:1}},{$limit:15}
  ]).toArray();
  const codes=rows.map(row=>row._id);
  const available=await db.collection("products").find({code:{$in:codes},active:true},{projection:{_id:0,code:1}}).toArray();
  const approved=new Set(available.map(p=>p.code));
  res.set("Cache-Control","public, max-age=60");
  res.json({codes:codes.filter(code=>approved.has(code)).slice(0,5)});
 }catch(e){next(e)}
});
app.post("/api/enquiries",async(req,res,next)=>{try{const db=await database();const {name,type,message,items=[],website}=req.body||{};if(website)return res.status(202).json({ok:true});
const n=clean(name,100),msg=clean(message,1000),kind=clean(type,30);
const contact=enquiryContact(req.body||{});
if(contact.error)return bad(res,contact.error);
if(!n)return bad(res,"Please enter your name");if(msg.length<5)return bad(res,"Message must be at least 5 characters");if(!["Retail","Wholesale","Gifting"].includes(kind)||!Array.isArray(items)||items.length>20)return bad(res);
const normalized=items.map(i=>({name:clean(i?.name,100),code:clean(i?.code,40),size:clean(i?.size,20)}));
if(normalized.some(i=>!i.name||(!i.size&&!i.code)||(i.size&&!allowedSizes.includes(i.size))))return bad(res);
const key=(req.ip||"anonymous").slice(0,120);const {createHash}=await import("node:crypto");const id=createHash("sha256").update((process.env.SESSION_SECRET||"sv")+key).digest("hex");const now=new Date(),expiration=new Date(Date.now()+60*60*1000);
const counter=await db.collection("enquiry_limits").findOneAndUpdate({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:expiration}},{upsert:true,returnDocument:"after"});
const count=counter?.value?.count??counter?.count;
if(typeof count!=="number"){console.error("Enquiry rate-limit counter did not return a document");return res.status(503).json({error:"Enquiry service temporarily unavailable"})}
if(count>12)return res.status(429).json({error:"Too many enquiries. Please try again later"});
const doc={name:n,type:kind,...contact,message:msg,items:normalized,status:"New",createdAt:now,updatedAt:now};await db.collection("enquiries").insertOne(doc);res.status(201).json({ok:true})}catch(e){next(e)}});
async function readCommerce(db){
 const doc=await db.collection("store_settings").findOne({_id:"commerce"});
 return doc?{shipping:doc.shipping,policies:doc.policies}:defaultCommerce();
}
app.get("/api/storefront/business",async(req,res,next)=>{
 try{
  const db=await database();const saved=await db.collection("store_settings").findOne({_id:"business_profile"});
  const settings=saved?{categories:saved.categories,profile:saved.profile}:defaultBusinessSettings();
  res.set("Cache-Control","public, max-age=60");
  res.json({categories:settings.categories,profile:{displayName:settings.profile.displayName,supportEmail:settings.profile.supportEmail,supportPhone:settings.profile.supportPhone}});
 }catch(e){next(e)}
});
app.get("/api/admin/launch-checks",auth,ownerOnly,async(req,res,next)=>{
 try{
  const db=await database();
  const [rows,activeCount,config,business]=await Promise.all([
   db.collection("products").find({active:true},{projection:{code:1,sizes:1,prices:1,showPrice:1,stock:1,trackInventory:1}}).sort({code:1}).limit(200).toArray(),
   db.collection("products").countDocuments({active:true}),
   readCommerce(db),
   db.collection("store_settings").findOne({_id:"business_profile"},{projection:{profile:1}})
  ]);
  const items=rows.map(row=>publicProduct(row,String(row._id)));
  res.json(launchChecks({items,activeCount,config,profile:business?.profile||defaultBusinessSettings().profile,
   auth:{googleEnabled:googleEnabled(),emailEnabled:emailEnabled()}}));
 }catch(e){next(e)}
});
app.get("/api/admin/business-settings",auth,async(req,res,next)=>{
 try{
  const db=await database(),saved=await db.collection("store_settings").findOne({_id:"business_profile"});
  const values=saved?{categories:saved.categories,profile:saved.profile}:defaultBusinessSettings();
  res.set("Cache-Control","private, no-store");res.json({...values,orderEmailAvailable:emailEnabled()});
 }catch(e){next(e)}
});
app.put("/api/admin/business-settings",auth,async(req,res,next)=>{
 try{
  const parsed=validateBusinessSettings(req.body);if(parsed.error)return bad(res,parsed.error);
  const db=await database();
  await db.collection("store_settings").updateOne({_id:"business_profile"},{$set:{...parsed.settings,updatedAt:new Date()}},{upsert:true});
  res.set("Cache-Control","no-store");res.json({ok:true});
 }catch(e){next(e)}
});
app.get("/api/storefront/content",async(req,res,next)=>{
 try{
  const db=await database();const content=await db.collection("store_settings").findOne({_id:"storefront_content"});
  res.set("Cache-Control","public, max-age=60");
  res.json(publicContent(content));
 }catch(e){next(e)}
});
app.get("/api/admin/storefront/content",auth,async(req,res,next)=>{
 try{
  const db=await database();const content=await db.collection("store_settings").findOne({_id:"storefront_content"});
  res.json(content?{announcement:content.announcement,banners:content.banners||[]}:defaultStorefrontContent());
 }catch(e){next(e)}
});
app.put("/api/admin/storefront/content",auth,async(req,res,next)=>{
 try{
  const parsed=validateStorefrontContent(req.body);
  if(parsed.error)return bad(res,parsed.error);
  const db=await database();
  await db.collection("store_settings").updateOne({_id:"storefront_content"},{$set:{...parsed.content,updatedAt:new Date()}},{upsert:true});
  res.json({ok:true});
 }catch(e){next(e)}
});
// Bounded aggregate counters only. Do not persist individual samples or request metadata.
let minute=0,received=0;
installStats(app,database,auth,ownerOnly);
installAddresses(app,customerAuth,database);
installInvoices(app,{auth,customerAuth,requireId,database});
app.post("/api/field-performance",async(req,res,next)=>{
 const sample=measurement(req.body);
 if(!sample)return bad(res,"Invalid measurement");
 const current=Math.floor(Date.now()/60000);
 if(current!==minute){minute=current;received=0}
 if(++received>600)return res.sendStatus(429);
 try{
  const db=await database();
  await db.collection("field_counts").updateOne({_id:sample.id},{$setOnInsert:sample.fields,$inc:{[sample.band]:1}},{upsert:true});
  res.status(204).end();
 }catch(e){next(e)}
});
app.get("/api/admin/field-performance",auth,ownerOnly,async(req,res,next)=>{
 try{
  const db=await database();
  res.json({items:await db.collection("field_counts").aggregate(reportPipeline()).toArray()});
 }catch(e){next(e)}
});
app.get("/api/storefront-config",async(req,res,next)=>{
 try{
  const db=await database();const settings=await readCommerce(db);
  const {pincodes,zoneText,...shipping}=settings.shipping;
  res.json({orderMode,enquiryEmail:true,shipping:{...shipping,deliveryCoverageConfigured:(pincodes||[]).length>0},policies:settings.policies});
 }catch(e){next(e)}
});
app.get("/api/shipping/check",async(req,res,next)=>{
 try{
  const db=await database(),settings=await readCommerce(db);
  const subtotal=Number(req.query.subtotal);
  if(!Number.isFinite(subtotal)||subtotal<0||subtotal>10000000)return bad(res,"Invalid subtotal");
  res.set("Cache-Control","no-store");
  res.json(deliveryDetails(settings,String(req.query.pincode||""),subtotal));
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
// All selected products save or fail together; checkout can never be partly overwritten.
app.patch("/api/admin/products/bulk-stock",auth,async(req,res,next)=>{
 const parsed=bulkInventoryInput(req.body);
 if(parsed.error)return bad(res,parsed.error);
 let session;
 try{
  const db=await database();
  session=db.client.startSession();
  await session.withTransaction(async()=>{
   for(const row of parsed.items){
    const id=new ObjectId(row.id);
    const product=await db.collection("products").findOne({_id:id},{session});
    if(!product)throw Object.assign(new Error("A product no longer exists. Refresh and retry."),{status:409});
    const stock=stockInput(row,product.sizes||[]);
    if(!stock)throw Object.assign(new Error("Invalid stock for "+product.name+". Enter a whole number from 0 to 1,000,000 for each pack."),{status:400});
    if(Object.keys(row.stock).some(k=>!(product.sizes||[]).includes(k)))throw Object.assign(new Error("Invalid pack size for "+product.name),{status:400});
    const condition={_id:id,updatedAt:row.expectedUpdatedAt===null?{$exists:false}:new Date(row.expectedUpdatedAt)};
    const updated=await db.collection("products").updateOne(condition,{$set:{...stock,updatedAt:new Date()}},{session});
    if(updated.matchedCount!==1)throw Object.assign(new Error("Stock changed for "+product.name+". Refresh inventory and retry. No changes were saved."),{status:409});
    await db.collection("admin_activity").insertOne(inventoryAudit(product,stock),{session});
   }
  });
  res.json({ok:true,updated:parsed.items.length});
 }catch(e){
  if(e?.status===409||e?.status===400)return res.status(e.status).json({error:e.message});
  next(e);
 }finally{if(session)await session.endSession()}
});
app.patch("/api/admin/products/:id/stock",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const db=await database(),product=await db.collection("products").findOne({_id:id});
  if(!product)return res.status(404).json({error:"Product not found"});
  const stock=stockInput(req.body,product.sizes||[]);
  if(!stock)return bad(res,"Provide whole-number stock quantities for all available bottle sizes");
  // Reject forms opened before another admin or checkout changed this product.
  const revision=req.body?.expectedUpdatedAt;
  if(!matchesStockRevision(product,revision))return res.status(409).json({error:"This product changed since you opened the editor. Refresh inventory; nothing was saved."});

  // Prevent a stale admin form from silently overwriting stock reserved by a
  // concurrent checkout. Compare the quantities read before updating.
  const condition={_id:id,updatedAt:revision===null?{$exists:false}:new Date(revision),trackInventory:product.trackInventory===true?true:{$ne:true}};
  for(const size of (product.sizes||[])){
   const field="stock."+size;
   condition[field]=product.stock?.[size]===undefined?{$exists:false}:product.stock[size];
  }
  const session=db.client.startSession();
  try{
   await session.withTransaction(async()=>{
    const updated=await db.collection("products").updateOne(condition,{$set:{...stock,updatedAt:new Date()}},{session});
    if(updated.matchedCount!==1)throw Object.assign(new Error("Inventory changed during editing. Reload the product and retry."),{status:409});
    await db.collection("admin_activity").insertOne(inventoryAudit(product,stock),{session});
   });
  }finally{await session.endSession()}
  res.json({ok:true});
 }catch(e){if(e?.status===409)return res.status(409).json({error:e.message});next(e)}
});
// Owner-only coupon management; public checkout never accepts a client-calculated discount.
app.get("/api/admin/coupons",auth,ownerOnly,async(req,res,next)=>{
 try{const db=await database();const docs=await db.collection("coupons").find({}).sort({createdAt:-1}).limit(200).toArray();
  res.set("Cache-Control","private, no-store");
  res.json({items:docs.map(({_id,...rest})=>({...rest,id:String(_id)}))});
 }catch(e){next(e)}
});
app.post("/api/admin/coupons",auth,ownerOnly,async(req,res,next)=>{
 try{const parsed=validateCoupon(req.body);if(parsed.error)return bad(res,parsed.error);
  const db=await database(),now=new Date();
  await db.collection("coupons").insertOne({...parsed.coupon,_id:parsed.coupon.code,usedCount:0,createdAt:now,updatedAt:now});
  res.status(201).json({ok:true});
 }catch(e){if(e?.code===11000)return res.status(409).json({error:"Coupon code already exists"});next(e)}
});
app.patch("/api/admin/coupons/:code",auth,ownerOnly,async(req,res,next)=>{
 try{
  const code=couponCode(req.params.code);if(!code)return bad(res,"Invalid coupon code");
  // Editing existing rules could alter offers customers have already seen. Allow only activation/deactivation.
  if(typeof req.body?.active!=="boolean"||Object.keys(req.body).some(k=>k!=="active"))return bad(res,"Only coupon availability may be changed after creation");
  const db=await database();const result=await db.collection("coupons").updateOne({_id:code},{$set:{active:req.body.active,updatedAt:new Date()}});
  if(!result.matchedCount)return res.status(404).json({error:"Coupon not found"});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.get("/api/customer/coupon/offers",customerAuth,async(req,res,next)=>{
 try{
  const subtotal=Number(req.query.subtotal);
  if(!Number.isFinite(subtotal)||subtotal<=0||subtotal>10000000)return bad(res,"Invalid subtotal");
  const db=await database(),now=new Date();
  const used=await db.collection("coupon_redemptions").distinct("code",{customerEmail:req.customerEmail});
  const available=db.collection("coupons").find({listed:true,active:true,startsAt:{$lte:now},expiresAt:{$gt:now},minimumSubtotal:{$lte:subtotal},code:{$nin:used}});
  const items=[];
  for await(const offer of available){
   const result=couponDiscount(offer,subtotal,now);
   if(!result.error)items.push({code:result.code,discount:result.discount});
  }
  res.set("Cache-Control","private, no-store").json({items:items.sort((a,b)=>b.discount-a.discount)});
 }catch(e){next(e)}
});
app.post("/api/customer/coupon/preview",customerAuth,async(req,res,next)=>{
 try{
  const code=couponCode(req.body?.code),subtotal=req.body?.subtotal;
  if(!code||typeof subtotal!=="number"||!Number.isFinite(subtotal)||subtotal<=0||subtotal>10000000||Math.abs(subtotal*100-Math.round(subtotal*100))>0.0001)return bad(res,"Invalid coupon code or cart amount");
  const db=await database(),coupon=await db.collection("coupons").findOne({_id:code});
  const result=couponDiscount(coupon,subtotal);if(result.error)return res.status(422).json({error:result.error});
  const prior=await db.collection("coupon_redemptions").findOne({code,customerEmail:req.customerEmail});
  if(prior)return res.status(422).json({error:"You already redeemed this coupon"});
  res.set("Cache-Control","private, no-store");
  res.json({code,discount:result.discount,estimatedSubtotal:Math.round((subtotal-result.discount)*100)/100,notice:"Final coupon eligibility and totals are recalculated when placing the order"});
 }catch(e){next(e)}
});
app.post("/api/customer/payment-test/verify",customerAuth,(req,res)=>{
 const config=testConfig(req.customerEmail);
 if(!config)return res.sendStatus(404);
 if(!verifyTest(config,req.customerEmail,req.body))return bad(res,"Test signature invalid or expired");
 res.json({verified:true});
});
// A missing or unrecognized mode must never create a sale.
const orderMode=process.env.STORE_ORDER_MODE==="live"?"live":"testing";
app.post("/api/orders",customerAuth,(req,res,next)=>{
 if(orderMode!=="live"||req.body?.orderMode!=="live")return res.status(409).json({error:"Commercial checkout is disabled. Reload your bag."});
 return checkout(req,res,next);
});
app.post("/api/orders/simulate",customerAuth,(req,res,next)=>{
 if(orderMode!=="testing")return res.status(409).json({error:"Testing has ended. Reload your bag."});
 res.locals.simulate=true;
 return checkout(req,res,next);
});
app.post("/api/customer/payment-test/start",customerAuth,(req,res,next)=>{
 const config=testConfig(req.customerEmail);
 if(!config)return res.sendStatus(404);
 res.locals.testGateway=config;
 return checkout(req,res,next);
});
async function checkout(req,res,next){
 try{
  const orderRequest=req.body;
  if(!Array.isArray(orderRequest?.items)||!orderRequest.items.length||orderRequest.items.length>20)return bad(res,"Select 1 to 20 cart items");
  if(orderRequest.website)return res.status(202).json({ok:true});
  const requestId=typeof orderRequest.requestId==="string"?orderRequest.requestId.trim():"";
  if(requestId&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))return bad(res,"Invalid checkout request ID");
  // Fingerprint prevents reuse of an existing request ID for a different order.
  const signature=requestId?createHash("sha256").update(JSON.stringify({
   customerEmail:req.customerEmail,name:orderRequest.name,phone:orderRequest.phone,address:orderRequest.address,
   city:orderRequest.city,state:orderRequest.state,pincode:orderRequest.pincode,
   notes:orderRequest.notes||"",items:orderRequest.items,couponCode:orderRequest.couponCode||""
  })).digest("hex"):null;
  const db=await database();
  const receipt=order=>({ok:true,orderId:String(order._id),subtotal:order.subtotal,discount:order.discount||0,couponCode:order.couponCode||null,
    shipping:order.shipping,total:order.total,status:order.status,
    message:"COD order request received. We will confirm fulfilment."});
  const duplicateResponse=async()=>{
   if(!requestId)return false;
   const prior=await db.collection("orders").findOne({checkoutRequestId:requestId,customerEmail:req.customerEmail});
   if(!prior)return false;
   if(prior.checkoutSignature!==signature){
    res.status(409).json({error:"This checkout request was already used for different details. Check order tracking or contact us."});
   }else{res.status(200).json(receipt(prior))}
   return true;
  };
  if(!res.locals.simulate&&await duplicateResponse())return;
  const codes=[...new Set(orderRequest.items.map(item=>typeof item?.code==="string"?item.code.slice(0,40):""))];
  const catalogue=await db.collection("products").find({code:{$in:codes},active:true},{projection:{name:1,code:1,category:1,prices:1,sizes:1,showPrice:1,active:1,stock:1,trackInventory:1}}).toArray();
  const result=normalizeOrder(orderRequest,catalogue);
  if(result.error)return bad(res,result.error);
  const settings=await readCommerce(db);
  const quote=shippingQuote(settings,result.order.pincode,result.order.total);
  if(!quote.available)return res.status(400).json({error:quote.reason});
  const shipping=quote.shipping;
  const requestedCoupon=orderRequest.couponCode?couponCode(orderRequest.couponCode):null;
  if(orderRequest.couponCode&&!requestedCoupon)return bad(res,"Invalid coupon code");
  const coupon=requestedCoupon?await db.collection("coupons").findOne({_id:requestedCoupon}):null;
  const couponResult=requestedCoupon?couponDiscount(coupon,result.order.total):null;
  if(couponResult?.error)return res.status(422).json({error:couponResult.error});
  result.order.subtotal=result.order.total;
  result.order.shipping=shipping;
  result.order.discount=couponResult?.discount||0;
  result.order.couponCode=requestedCoupon||null;
  result.order.total=Math.round((result.order.subtotal-result.order.discount+shipping)*100)/100;
  if(result.order.total>10000000)return bad(res,"Order total exceeds checkout limit");
  if(!matchesReview(orderRequest.review,result.order))return res.status(409).json({
   code:"REVIEW_TOTAL",error:"Prices, shipping or your discount changed. Refresh the bag and review the new total before placing your order."
  });
  // Separate checkout rate limit from the existing enquiry rate limit.
  const id=createHash("sha256").update((res.locals.simulate?"simulate|":res.locals.testGateway?"payment-test|":"orders|")+(process.env.SESSION_SECRET||"sv")+"|"+(req.ip||"unknown")).digest("hex");
  const expiry=new Date(Date.now()+60*60*1000);
  const hit=await db.collection("order_limits").findOneAndUpdate({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:expiry}},{upsert:true,returnDocument:"after"});
  const attempts=hit?.value?.count??hit?.count;
  if(typeof attempts!=="number")return res.status(503).json({error:"Checkout temporarily unavailable"});
  if(attempts>5)return res.status(429).json({error:"Too many order requests. Please try later"});
  if(res.locals.simulate){
   const {subtotal,shipping,discount,total}=result.order;
   return res.json({ok:true,simulation:true,subtotal,shipping,discount,total});
  }
  // Test checkout uses the same catalogue and delivery validation, then exits before any sale.
  if(res.locals.testGateway){
   try{return res.json(await startTest(res.locals.testGateway,req.customerEmail,Math.round(result.order.total*100)))}
   catch{return res.status(502).json({error:"Unable to start test payment. Check gateway settings and amount."})}
  }
  if(requestId){result.order.checkoutRequestId=requestId;result.order.checkoutSignature=signature;}
  // Associate NEW COD orders only with a previously verified customer session.
  result.order.customerEmail=req.customerEmail;
  const business=await db.collection("store_settings").findOne({_id:"business_profile"},{projection:{profile:1}});
  result.order.invoiceProfile=invoiceProfile(business?.profile||defaultBusinessSettings().profile);
  if(orderRequest.emailUpdates===true&&emailEnabled()){
   result.order.emailUpdates=true;
   result.order.emailNotice=pendingNotice("New");
  }
  // Check and decrement every size atomically inside a MongoDB transaction.
  // A failed line aborts all stock changes and the order insert.
  const session=db.client.startSession();
  let inserted;
  try{
   await session.withTransaction(async()=>{
    if(requestedCoupon){
     const now=new Date();
     const usage=await db.collection("coupons").updateOne(
      {_id:requestedCoupon,active:true,startsAt:{$eq:coupon.startsAt,$lte:now},expiresAt:{$eq:coupon.expiresAt,$gt:now},type:coupon.type,value:coupon.value,minimumSubtotal:coupon.minimumSubtotal,maxUses:coupon.maxUses,usedCount:{$lt:coupon.maxUses}},
      {$inc:{usedCount:1}},{session});
     if(usage.modifiedCount!==1)throw Object.assign(new Error("Coupon is no longer available. Review your order."),{status:409});
     await db.collection("coupon_redemptions").insertOne({code:requestedCoupon,customerEmail:req.customerEmail,createdAt:now},{session});
    }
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
   if(e?.code===11000&&requestedCoupon)throw Object.assign(new Error("You have already redeemed this coupon"),{status:409});
   throw e;
  }finally{await session.endSession()}
  const emailStatus=await deliverNotice(db,inserted.insertedId,result.order.emailNotice?.key);
  res.status(201).json({ok:true,emailStatus,orderId:String(inserted.insertedId),subtotal:result.order.subtotal,discount:result.order.discount,couponCode:requestedCoupon,shipping,total:result.order.total,status:"New",message:"COD order request received. We will confirm fulfilment."});
 }catch(e){
  if(e?.status===409)return res.status(409).json({error:e.message});
  next(e);
 }
}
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
// Separate HttpOnly customer session; never reused as an admin session.
async function getCustomerEmail(req){
 try{
  const raw=req.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith("sv_customer="))?.slice(12);
  if(!raw)return null;
  const {payload}=await jwtVerify(raw,secret(),{issuer:"sugandh-virasat",audience:"customer"});
  return payload.role==="customer"&&payload.email===normalizedEmail(payload.email)?payload.email:null;
 }catch{return null}
}
async function customerAuth(req,res,next){
 const email=await getCustomerEmail(req);
 if(!email)return res.status(401).json({error:"Customer sign-in required"});
 req.customerEmail=email;next();
}
const customerCookie=(value,maxAge)=>"sv_customer="+value+"; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age="+maxAge;
async function makeCustomerSession(res,email){
 const token=await new SignJWT({role:"customer",email}).setProtectedHeader({alg:"HS256"})
  .setIssuer("sugandh-virasat").setAudience("customer").setIssuedAt().setExpirationTime("7d").sign(secret());
 res.set("Set-Cookie",customerCookie(token,604800));res.set("Cache-Control","no-store");
 res.json({ok:true,email});
}
async function emailRateLimit(db,email,ip,action){
 // Protect each email and IP independently; no 6-digit code is accepted without the delivery provider.
 const keys=[email,ip].map((value,i)=>createHash("sha256").update("customer-email|"+action+"|"+i+"|"+secret().toString()+"|"+value).digest("hex"));
 for(const key of keys){
  const hit=await db.collection("customer_otp_limits").findOneAndUpdate({_id:key},
   {$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+3600000)}},
   {upsert:true,returnDocument:"after"});
  const count=hit?.value?.count??hit?.count;
  if(typeof count!=="number")throw Object.assign(new Error("Verification temporarily unavailable"),{status:503});
  if(count>(action==="send"?5:10))return false;
 }
 return true;
}
app.get("/api/customer/config",(req,res)=>{
 res.set("Cache-Control","no-store");
 res.json({googleEnabled:googleEnabled(),emailEnabled:emailEnabled(),googleClientId:googleEnabled()?process.env.GOOGLE_CLIENT_ID:null});
});
app.post("/api/customer/google",async(req,res,next)=>{
 try{
  if(!googleEnabled())return res.status(503).json({error:"Google Sign-In is not configured"});
  let email;
  try{email=await verifyGoogleIdToken(req.body?.credential)}
  catch(e){if(e?.status===503)throw e;return res.status(401).json({error:"Google authentication failed"})}
  await makeCustomerSession(res,email);
 }catch(e){next(e)}
});
app.post("/api/customer/email/send",async(req,res,next)=>{
 try{
  if(!emailEnabled())return res.status(503).json({error:"Email verification is not configured"});
  const email=normalizedEmail(req.body?.email);
  if(!email)return bad(res,"Enter a valid email address");
  const db=await database();
  if(!await emailRateLimit(db,email,req.ip||"unknown","send"))return res.status(429).json({error:"Too many code requests. Try later"});
  const code=generateEmailCode(),hash=codeDigest(email,code,process.env.SESSION_SECRET);
  const id=createHash("sha256").update("email-code|"+secret().toString()+"|"+email).digest("hex");
  await db.collection("customer_email_codes").updateOne({_id:id},
   {$set:{hash,expiresAt:new Date(Date.now()+600000)}},{upsert:true});
  try{await sendEmailCode(email,code)}
  catch(e){await db.collection("customer_email_codes").deleteOne({_id:id,hash});throw e}
  res.set("Cache-Control","no-store");res.json({ok:true,message:"If delivery succeeds, a code will arrive by email"});
 }catch(e){next(e)}
});
app.post("/api/customer/email/check",async(req,res,next)=>{
 try{
  if(!emailEnabled())return res.status(503).json({error:"Email verification is not configured"});
  const email=normalizedEmail(req.body?.email),code=req.body?.code;
  if(!email||typeof code!=="string"||!/^[0-9]{6}$/.test(code))return bad(res,"Enter a valid email and six-digit code");
  const db=await database();
  if(!await emailRateLimit(db,email,req.ip||"unknown","check"))return res.status(429).json({error:"Too many verification attempts. Try later"});
  const id=createHash("sha256").update("email-code|"+secret().toString()+"|"+email).digest("hex");
  const hash=codeDigest(email,code,process.env.SESSION_SECRET);
  const matched=await db.collection("customer_email_codes").findOneAndDelete({_id:id,hash,expiresAt:{$gt:new Date()}});
  if(!matched)return res.status(401).json({error:"Incorrect or expired code"});
  await makeCustomerSession(res,email);
 }catch(e){next(e)}
});
app.get("/api/customer/session",customerAuth,(req,res)=>{
 res.set("Cache-Control","no-store");res.json({email:req.customerEmail,orderMode,orderEmailAvailable:orderMode==="live"&&emailEnabled(),paymentTest:orderMode==="live"&&Boolean(testConfig(req.customerEmail))});
});
app.post("/api/customer/logout",(req,res)=>{
 res.set("Set-Cookie",customerCookie("",0));res.set("Cache-Control","no-store");res.json({ok:true});
});
app.get("/api/customer/returns",customerAuth,async(req,res,next)=>{
 try{
  const db=await database(),records=await db.collection("return_requests").find({customerEmail:req.customerEmail}).sort({createdAt:-1}).limit(100).toArray();
  res.set("Cache-Control","private, no-store");res.json({items:records.map(publicReturn)});
 }catch(e){next(e)}
});
app.post("/api/customer/orders/:id/cancellation",customerAuth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const db=await database(),now=new Date();
  const result=await db.collection("orders").updateOne(
   {_id:id,customerEmail:req.customerEmail,status:{$in:cancellable},cancellation:{$exists:false}},
   {$set:{cancellation:{status:"Requested",requestedAt:now},updatedAt:now}});
  if(!result.modifiedCount)return res.status(409).json({error:"Cancellation unavailable or already requested. Refresh your orders."});
  res.status(201).json({ok:true});
 }catch(e){next(e)}
});
app.post("/api/customer/returns",customerAuth,async(req,res,next)=>{
 try{
  const orderId=String(req.body?.orderId||"");
  if(!ObjectId.isValid(orderId))return bad(res,"Invalid order reference");
  const parsed=returnRequestInput(req.body);if(parsed.error)return bad(res,parsed.error);
  const db=await database();
  const order=await db.collection("orders").findOne({_id:new ObjectId(orderId),customerEmail:req.customerEmail,status:"Delivered"},{projection:{_id:1,status:1,total:1,statusHistory:1}});
  if(!order)return res.status(403).json({error:"Only delivered orders from your verified account are eligible to request a return"});
  const now=new Date();
  const options=orderOptions(order,now.getTime());
  if(!options.canReturn)return res.status(409).json({error:options.returnUntil?"The seven-day online return window has closed. Contact support for help.":"Contact support to confirm the delivery date."});
  await db.collection("return_requests").insertOne({orderId:order._id,customerEmail:req.customerEmail,reason:parsed.reason,status:"Requested",orderTotal:order.total,createdAt:now,updatedAt:now,restocked:false});
  res.status(201).json({ok:true,message:"Return request submitted for merchant review. Approval depends on the published return policy."});
 }catch(e){if(e?.code===11000)return res.status(409).json({error:"A return request already exists for this order"});next(e)}
});
app.get("/api/customer/orders",customerAuth,async(req,res,next)=>{
 try{
  const db=await database();
  // Never infer ownership of a historical guest order from its email or phone.
  const orders=await db.collection("orders").find({customerEmail:req.customerEmail},
   {projection:{_id:1,status:1,createdAt:1,total:1,items:1,cancellation:1,statusHistory:1,dispatch:1}})
   .sort({createdAt:-1}).limit(100).toArray();
  res.set("Cache-Control","no-store");res.json({items:orders.map(o=>({...customerOrderSummary(o),...orderOptions(o),statusHistory:orderHistory(o),dispatch:o.status==="Cancelled"?null:publicDispatch(o.dispatch)}))});
 }catch(e){next(e)}
});
app.get("/api/customer/wishlist",customerAuth,async(req,res,next)=>{
 try{
  const db=await database(),entry=await db.collection("customer_wishlists").findOne({_id:req.customerEmail});
  res.set("Cache-Control","no-store");res.json({codes:entry?.codes||[]});
 }catch(e){next(e)}
});
app.put("/api/customer/wishlist",customerAuth,async(req,res,next)=>{
 try{
  const codes=customerWishlist(req.body?.codes);if(!codes)return bad(res,"Enter up to 40 unique product codes");
  const db=await database();
  await db.collection("customer_wishlists").updateOne({_id:req.customerEmail},{$set:{codes,updatedAt:new Date()}},{upsert:true});
  res.set("Cache-Control","no-store");res.json({codes});
 }catch(e){next(e)}
});
// Reviews are only published after merchant moderation and verified delivered purchases.
app.get("/api/reviews/highlights",async(req,res,next)=>{
 try{
  const db=await database();
  const reviews=await db.collection("product_reviews").find({status:"approved"},{projection:{code:1,rating:1,text:1,createdAt:1}})
   .sort({createdAt:-1}).limit(6).toArray();
  res.set("Cache-Control","public, max-age=60");
  res.json({items:reviews.map(publicReview)});
 }catch(e){next(e)}
});
app.get("/api/reviews/product/:code",async(req,res,next)=>{
 try{
  const code=String(req.params.code||"");
  if(!/^[A-Z0-9_-]{3,40}$/.test(code))return bad(res,"Invalid product code");
  const db=await database();
  const offset=Number(req.query.offset??0);
  if(!Number.isSafeInteger(offset)||offset<0)return bad(res,"Invalid review offset");
  const [page]=await db.collection("product_reviews").aggregate(reviewPipeline(code,offset)).toArray();
  const summary=ratingSummary(page.counts);
  res.set("Cache-Control","public, max-age=60");
  res.json({summary,items:page.items.map(publicReview)});
 }catch(e){next(e)}
});
app.post("/api/customer/reviews",customerAuth,async(req,res,next)=>{
 try{
  const input=reviewInput(req.body);if(input.error)return bad(res,input.error);
  const db=await database();
  const delivered=await db.collection("orders").findOne({customerEmail:req.customerEmail,status:"Delivered","items.code":input.code},{projection:{_id:1}});
  if(!delivered)return res.status(403).json({error:"Only customers with a delivered order for this product can review it"});
  const existing=await db.collection("product_reviews").findOne({customerEmail:req.customerEmail,code:input.code},{projection:{_id:1}});
  if(existing)return res.status(409).json({error:"You have already submitted a review for this product"});
  await db.collection("product_reviews").insertOne({...input,customerEmail:req.customerEmail,status:"pending",orderId:delivered._id,createdAt:new Date()});
  res.status(201).json({ok:true,message:"Review submitted for verification before publication"});
 }catch(e){if(e?.code===11000)return res.status(409).json({error:"You have already reviewed this product"});next(e)}
});
app.get("/api/admin/reviews",auth,async(req,res,next)=>{
 try{
  const db=await database();
  const status=req.query.status??"",offset=Number(req.query.offset??0);
  if(!["","pending","approved","rejected"].includes(status)||!Number.isSafeInteger(offset)||offset<0)return bad(res,"Invalid review filter or offset");
  const items=await db.collection("product_reviews").find(status?{status}:{},{
   projection:{code:1,rating:1,text:1,status:1,createdAt:1,moderatedAt:1}
  }).sort({createdAt:-1,_id:-1}).skip(offset).limit(101).toArray();
  res.set("Cache-Control","private, no-store");
  res.json({hasMore:items.length>100,items:items.slice(0,100).map(({_id,...item})=>({...item,id:String(_id)}))});
 }catch(e){next(e)}
});
app.patch("/api/admin/reviews/:id",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const status=String(req.body?.status||"");
  if(!["approved","rejected"].includes(status))return bad(res,"Invalid review status");
  const db=await database();
  const updated=await db.collection("product_reviews").updateOne({_id:id,status:"pending"},{$set:{status,moderatedAt:new Date()}});
  if(!updated.matchedCount)return res.status(409).json({error:"Review is no longer pending or was not found"});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.get("/api/admin/sales-insights",auth,async(req,res,next)=>{
 try{
  const window=String(req.query.window||"30");
  const match=salesWindow(window);
  if(match===null)return bad(res,"Choose a valid reporting period");
  const db=await database();
  const [facets,stockProducts]=await Promise.all([
   db.collection("orders").aggregate(orderSalesPipeline(match,window)).toArray(),
   db.collection("products").find({active:true,trackInventory:true},{projection:{_id:0,code:1,name:1,sizes:1,stock:1,active:1,trackInventory:1}}).toArray()
  ]);
  res.set("Cache-Control","no-store");
  res.json({window,generatedAt:new Date().toISOString(),report:summarizeSales(facets[0],lowStockProducts(stockProducts))});
 }catch(e){next(e)}
});
app.get("/api/admin/customers",auth,async(req,res,next)=>{
 try{
  const query=customerDirectoryQuery({search:req.query.search,page:req.query.page??1,pageSize:req.query.limit??25});
  if(query.error)return bad(res,query.error);
  const db=await database();
  const [result]=await db.collection("orders").aggregate(query.pipeline).toArray();
  res.json({items:(result?.rows||[]).map(({_id,...row})=>({...row,phone:_id})),
   total:result?.counts?.[0]?.total||0,page:query.page,pageSize:query.pageSize});
 }catch(e){next(e)}
});
app.get("/api/admin/orders/export",auth,async(req,res,next)=>{
 try{
  const db=await database();
  const records=await db.collection("orders").find({}).sort({createdAt:-1}).limit(10001).toArray();
  if(records.length>10000)return res.status(413).json({error:"Order report exceeds 10,000 records. Export a filtered report instead."});
  res.set("Content-Type","text/csv; charset=utf-8");
  res.set("Content-Disposition",'attachment; filename="sugandh-virasat-orders.csv"');
  res.set("Cache-Control","private, no-store");
  res.set("X-Robots-Tag","noindex");
  res.send(orderCsv(records));
 }catch(e){next(e)}
});
// Owner reviews and records manual COD refunds; no bank or payment API is called.
app.get("/api/admin/returns",auth,ownerOnly,async(req,res,next)=>{
 try{
  const db=await database(),records=await db.collection("return_requests").find({}).sort({createdAt:-1}).limit(200).toArray();
  res.set("Cache-Control","private, no-store");
  res.json({items:records.map(record=>({...publicReturn(record),orderTotal:record.orderTotal,restocked:record.restocked===true,refundMethod:record.refundMethod||null,refundReference:record.refundReference||null}))});
 }catch(e){next(e)}
});
app.patch("/api/admin/returns/:id",auth,ownerOnly,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const status=String(req.body?.status||"");
  const db=await database(),session=db.client.startSession();let outcome;
  try{
   await session.withTransaction(async()=>{
    const record=await db.collection("return_requests").findOne({_id:id},{session});
    if(!record)throw Object.assign(new Error("Return request not found"),{status:404});
    const action=returnActionInput(status,req.body,record);
    if(action.error)throw Object.assign(new Error(action.error),{status:409});
    const now=new Date();
    if(status==="Received"&&action.restock){
     const order=await db.collection("orders").findOne({_id:record.orderId,status:"Delivered"},{session});
     if(!order)throw Object.assign(new Error("Order is no longer eligible for inspected return restocking"),{status:409});
     for(const line of order.items){
      const update=await db.collection("products").updateOne({code:line.code,trackInventory:true,sizes:line.size},
       {$inc:{["stock."+line.size]:line.quantity},$set:{updatedAt:now}},{session});
      if(update.matchedCount!==1)throw Object.assign(new Error("Unable to restock "+line.code+"; inspect product inventory before proceeding"),{status:409});
     }
    }
    const changes={status,updatedAt:now};
    if(status==="Received")changes.restocked=action.restock;
    if(status==="Refunded")Object.assign(changes,{refundAmount:action.refundAmount,refundMethod:action.refundMethod,refundReference:action.refundReference,refundedAt:now});
    const changed=await db.collection("return_requests").updateOne({_id:id,status:record.status},{$set:changes},{session});
    if(changed.matchedCount!==1)throw Object.assign(new Error("Return was updated by another administrator; refresh and retry"),{status:409});
    await db.collection("admin_activity").insertOne({type:"return.status",actor:"owner",reference:String(record.orderId),label:"Return "+String(id).slice(-8),before:{status:record.status},after:{status,...(status==="Received"?{restocked:action.restock}:{}),...(status==="Refunded"?{refundAmount:action.refundAmount}: {})},createdAt:now},{session});
    outcome={ok:true,status};
   });
  }finally{await session.endSession()}
  res.set("Cache-Control","private, no-store");res.json(outcome);
 }catch(e){if(e?.status)return res.status(e.status).json({error:e.message});next(e)}
});
app.get("/api/admin/orders",auth,async(req,res,next)=>{
 try{const db=await database();if(req.query.page!==undefined)return await adminPage(db,req,res,"orders");const records=await db.collection("orders").aggregate([
  {$set:{pendingCancellation:{$eq:["$cancellation.status","Requested"]}}},
  {$sort:{pendingCancellation:-1,createdAt:-1}},{$limit:200},{$unset:"pendingCancellation"}
 ]).toArray();res.json({items:records.map(({_id,...r})=>({...r,id:String(_id)}))})}catch(e){next(e)}
});
app.patch("/api/admin/orders/:id",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const approve=req.body?.action==="approveCancellation";
  const status=approve?"Cancelled":clean(req.body?.status,30);
  const decline=req.body?.action==="declineCancellation";
  if(!decline&&!orderStates.includes(status))return bad(res,"Invalid order status");
  const db=await database();
  const session=db.client.startSession();let found=false,notice;
  try{
   await session.withTransaction(async()=>{
    notice=undefined;
    const order=await db.collection("orders").findOne({_id:id},{session});
    if(!order)return;
    found=true;
    const pending=order.cancellation?.status==="Requested";
    if((approve||decline)&&!pending)throw Object.assign(Error("No pending cancellation. Refresh orders."),{status:409});
    if(decline){
     const now=new Date();
     if(order.emailUpdates===true)notice=pendingNotice("CancellationDeclined");
     await db.collection("orders").updateOne({_id:id},{$set:{...(notice?{emailNotice:notice}:{}),"cancellation.status":"Declined","cancellation.decidedAt":now,updatedAt:now}},{session});
     await db.collection("admin_activity").insertOne({type:"order.cancellation",actor:"admin",reference:String(id),label:"Order #"+String(id).slice(-8).toUpperCase(),before:{status:"Requested"},after:{status:"Declined"},createdAt:now},{session});
     return;
    }
    if(pending&&!approve)throw Object.assign(Error("Resolve the cancellation request before proceeding."),{status:409});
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
    if(order.emailUpdates===true){
     notice=pendingNotice(status);
     update.$set.emailNotice=notice;
    }
    if(pending)Object.assign(update.$set,{"cancellation.status":"Approved","cancellation.decidedAt":now});
    const changed=await db.collection("orders").updateOne({_id:id,status:order.status},update,{session});
    if(changed.matchedCount!==1)throw Object.assign(new Error("Order changed. Refresh and retry."),{status:409});
    await db.collection("admin_activity").insertOne(orderStatusAudit(order,status,now),{session});
   });
  }finally{await session.endSession()}
  await deliverNotice(db,id,notice?.key);
  res.status(found?200:404).json({ok:found});
 }catch(e){if(e?.status===409)return res.status(409).json({error:e.message});next(e)}
});
app.post("/api/admin/orders/:id/retry-email",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const db=await database();
  const order=await db.collection("orders").findOne({_id:id,emailUpdates:true,"emailNotice.state":"failed"},{projection:{emailNotice:1}});
  if(!order||order.emailNotice.key!==req.body?.key)return res.status(409).json({error:"Refresh orders to check the latest email status."});
  const result=await deliverNotice(db,id,order.emailNotice.key);
  if(result!=="accepted")return res.status(503).json({error:"Email could not be confirmed. Check the email service and refresh orders."});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.patch("/api/admin/orders/:id/dispatch",auth,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const parsed=validateDispatch(req.body);
  if(parsed.error)return bad(res,parsed.error);
  const db=await database();
  const prior=await db.collection("orders").findOne({_id:id},{projection:{dispatch:1,emailUpdates:1}});
  if(!prior)return res.status(404).json({error:"Order not found"});
  const different=Object.entries(parsed.dispatch).some(([key,value])=>(prior.dispatch?.[key]||"")!==value);
  const notice=prior.emailUpdates===true&&different?pendingNotice("Dispatch"):null;
  const result=await db.collection("orders").updateOne(
   {_id:id,status:{$in:["Confirmed","Packed","Shipped"]},"cancellation.status":{$ne:"Requested"},dispatch:prior.dispatch??null},
   {$set:{dispatch:parsed.dispatch,updatedAt:new Date(),...(notice?{emailNotice:notice}:{})}});
  if(result.matchedCount===0){
   const exists=await db.collection("orders").findOne({_id:id},{projection:{_id:1}});
   return res.status(exists?409:404).json({error:exists?"Dispatch details changed or the order is no longer editable. Refresh orders before retrying.":"Order not found"});
  }
  await deliverNotice(db,id,notice?.key);
  res.json({ok:true,dispatch:parsed.dispatch});
 }catch(e){next(e)}
});
app.post("/api/admin/login",async(req,res,next)=>{try{const hash=process.env.ADMIN_PASSWORD_HASH,user=process.env.ADMIN_USERNAME;if(!hash||!user)return res.status(503).json({error:"Admin login not configured"});secret();
const db=await database();const ip=req.ip||"unknown";const {createHash}=await import("node:crypto");const id=createHash("sha256").update("login"+ip).digest("hex");await db.collection("login_attempts").deleteOne({_id:id,expiresAt:{$lte:new Date()}});const previous=await db.collection("login_attempts").findOne({_id:id});if(previous?.count>=5)return res.status(429).json({error:"Too many sign-in attempts. Try again later"});
const username=clean(req.body?.username,100),password=typeof req.body?.password==="string"?req.body.password:"";
const ownerMatch=username===user&&await bcrypt.compare(password,hash);
const staff=ownerMatch?null:await db.collection("staff_accounts").findOne({username,active:true});
const staffMatch=staff&&await bcrypt.compare(password,staff.passwordHash);
if(!ownerMatch&&!staffMatch){await db.collection("login_attempts").updateOne({_id:id},{$inc:{count:1},$setOnInsert:{expiresAt:new Date(Date.now()+15*60*1000)}},{upsert:true});return res.status(401).json({error:"Invalid username or password"})}
await db.collection("login_attempts").deleteOne({_id:id});const token=await new SignJWT(ownerMatch?{role:"owner"}:{role:"staff",uid:String(staff._id),tokenVersion:staff.tokenVersion}).setProtectedHeader({alg:"HS256"}).setIssuer("sugandh-virasat").setAudience("admin").setIssuedAt().setExpirationTime("8h").sign(secret());res.set("Set-Cookie",`sv_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=28800`);res.json({ok:true,role:ownerMatch?"owner":staff.role,sections:roleSections[ownerMatch?"owner":staff.role]})}catch(e){next(e)}});
app.post("/api/admin/logout",auth,(req,res)=>{res.set("Set-Cookie","sv_session=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0");res.json({ok:true})});
app.get("/api/admin/session",auth,(req,res)=>res.json({ok:true,role:req.adminRole,username:req.adminName,sections:roleSections[req.adminRole]}));
// Owner-managed staff accounts. Password hashes and token secrets are never returned.
app.get("/api/admin/staff",auth,ownerOnly,async(req,res,next)=>{
 try{
  const db=await database(),items=await db.collection("staff_accounts").find({},{
   projection:{username:1,role:1,active:1,createdAt:1,updatedAt:1}
  }).sort({username:1}).limit(100).toArray();
  res.set("Cache-Control","no-store");
  res.json({items:items.map(({_id,...rest})=>({...rest,id:String(_id)})),roles:STAFF_ROLES});
 }catch(e){next(e)}
});
app.post("/api/admin/staff",auth,ownerOnly,async(req,res,next)=>{
 try{
  const username=String(req.body?.username||"").trim().toLowerCase(),role=req.body?.role,password=req.body?.password;
  if(!validStaffUsername(username)||!STAFF_ROLES.includes(role)||!validStaffPassword(password))
   return bad(res,"Use a valid username, role and strong password (12+ characters with upper, lower, number and symbol)");
  if(username===String(process.env.ADMIN_USERNAME||"").toLowerCase())return res.status(409).json({error:"Username is reserved"});
  const db=await database();
  const count=await db.collection("staff_accounts").countDocuments({});
  if(count>=50)return res.status(409).json({error:"Maximum 50 staff accounts"});
  const now=new Date();
  const r=await db.collection("staff_accounts").insertOne({username,role,active:true,passwordHash:await bcrypt.hash(password,12),tokenVersion:1,createdAt:now,updatedAt:now});
  res.status(201).json({ok:true,id:String(r.insertedId)});
 }catch(e){if(e?.code===11000)return res.status(409).json({error:"Username already exists"});next(e)}
});
app.patch("/api/admin/staff/:id",auth,ownerOnly,async(req,res,next)=>{
 try{
  const id=requireId(req,res);if(!id)return;
  const role=req.body?.role,active=req.body?.active,password=req.body?.password;
  if(!STAFF_ROLES.includes(role)||typeof active!=="boolean"||(password!==undefined&&!validStaffPassword(password)))return bad(res,"Invalid role, active status or password");
  const db=await database(),changes={role,active,updatedAt:new Date()};
  if(password!==undefined)changes.passwordHash=await bcrypt.hash(password,12);
  // Every role, status or password update immediately invalidates existing sessions.
  const result=await db.collection("staff_accounts").updateOne({_id:id},{$set:changes,$inc:{tokenVersion:1}});
  if(!result.matchedCount)return res.status(404).json({error:"Staff account not found"});
  res.json({ok:true});
 }catch(e){next(e)}
});
app.get("/api/admin/activity",auth,async(req,res,next)=>{
 try{
  const db=await database();
  const events=await db.collection("admin_activity").find({},{
   projection:{type:1,actor:1,reference:1,label:1,before:1,after:1,createdAt:1}
  }).sort({createdAt:-1,_id:-1}).limit(100).toArray();
  res.json({items:events.map(({_id,...entry})=>({...entry,id:String(_id)}))});
 }catch(e){next(e)}
});
app.get("/api/admin/inventory/export",auth,async(req,res,next)=>{
 try{
  const db=await database();
  const items=await db.collection("products").find({}).sort({code:1}).limit(10001).toArray();
  if(items.length>10000)return res.status(413).json({error:"Export exceeds 10,000 products. Contact support to export the full inventory."});
  res.set("Content-Type","text/csv; charset=utf-8");
  res.set("Content-Disposition",'attachment; filename="sugandh-virasat-inventory.csv"');
  res.set("Cache-Control","private, no-store");
  res.send(inventoryCsv(items));
 }catch(e){next(e)}
});
app.get("/api/admin/products",auth,async(req,res,next)=>{try{const db=await database();if(req.query.page!==undefined)return await adminPage(db,req,res,"products");const items=await db.collection("products").find({}).sort({code:1}).limit(300).toArray();res.json({items:items.map(({_id,...x})=>({...x,id:String(_id)}))})}catch(e){next(e)}});
app.post("/api/admin/products",auth,async(req,res,next)=>{try{const doc=productBody(req.body);if(!doc)return bad(res);const db=await database();if(await db.collection("products").findOne({code:doc.code}))return res.status(409).json({error:"Product code already exists"});const r=await db.collection("products").insertOne({...doc,trackInventory:false,stock:{},createdAt:new Date()});res.status(201).json({id:String(r.insertedId)})}catch(e){next(e)}});
app.patch("/api/admin/products/bulk-prices",auth,async(req,res,next)=>{
 try{
  const ids=req.body?.ids;
  // Reject malformed or duplicate IDs before connecting to the database.
  if(!Array.isArray(ids)||ids.length<1||ids.length>100||ids.some(id=>typeof id!=="string"||!/^[a-f\d]{24}$/i.test(id))||new Set(ids).size!==ids.length)
   return bad(res,"Select 1 to 100 unique products");
  const db=await database();
  const objectIds=ids.map(id=>new ObjectId(id));
  const session=db.client.startSession();
  let result;
  try{
   await session.withTransaction(async()=>{
    const products=await db.collection("products").find({_id:{$in:objectIds}},{session,projection:{code:1,sizes:1,prices:1,showPrice:1}}).toArray();
    if(products.length!==ids.length)throw Object.assign(new Error("Selected products changed. Reload and try again."),{status:409});
    const plan=bulkPricePlan(req.body,products);
    if(plan.error)throw Object.assign(new Error(plan.error),{status:400});
    result=await db.collection("products").updateMany({_id:{$in:objectIds}},plan.update,{session});
    if(result.matchedCount!==ids.length)throw Object.assign(new Error("Selected products changed. Reload and try again."),{status:409});
   });
  }catch(e){if(e?.status===400||e?.status===409)return res.status(e.status).json({error:e.message});throw e}
  finally{await session.endSession()}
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
app.get("/api/admin/enquiries",auth,async(req,res,next)=>{try{const db=await database();if(req.query.page!==undefined)return await adminPage(db,req,res,"enquiries");const items=await db.collection("enquiries").find({}).sort({createdAt:-1}).limit(200).toArray();res.json({items:items.map(({_id,...x})=>({...x,id:String(_id)}))})}catch(e){next(e)}});
app.patch("/api/admin/enquiries/:id",auth,async(req,res,next)=>{try{const id=requireId(req,res);if(!id)return;const status=clean(req.body?.status,40);if(!statuses.includes(status))return bad(res,"Invalid status");const db=await database();const r=await db.collection("enquiries").updateOne({_id:id},{$set:{status,updatedAt:new Date()}});res.status(r.matchedCount?200:404).json({ok:!!r.matchedCount})}catch(e){next(e)}});
app.delete("/api/admin/enquiries/:id",auth,async(req,res,next)=>{try{const id=requireId(req,res);if(!id)return;const db=await database();const result=await db.collection("enquiries").deleteOne({_id:id});res.status(result.deletedCount?200:404).json({ok:!!result.deletedCount})}catch(e){next(e)}});
app.use((err,req,res,next)=>{if(err?.code===11000)return res.status(409).json({error:"Product code already exists"});console.error("API request failed",{route:req.path,method:req.method,type:err?.name||"Error",code:err?.code||null});res.status(err?.status||500).json({error:err?.status===503?"Service is not configured":"Request failed"})});
export default app;
