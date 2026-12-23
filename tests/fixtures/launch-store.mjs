// Run only as a child of the launch browser test. Never connect to a merchant database.
import {MongoMemoryReplSet} from "mongodb-memory-server-core";
import {MongoClient} from "mongodb";
import {readFile} from "node:fs/promises";
import {createHash,randomUUID} from "node:crypto";
import bcrypt from "bcryptjs";
import express from "express";
import {once} from "node:events";
import {resolve} from "node:path";
if(!process.send)throw Error("Use the launch browser test");
const replica=await MongoMemoryReplSet.create({binary:{version:"7.0.24"},replSet:{count:1,args:["--nounixsocket"]}});
const uri=replica.getUri(),password=randomUUID(),client=new MongoClient(uri);
let server,closing=false;
async function close(){
 if(closing)return;
 closing=true;
 server?.closeAllConnections();server?.close();
 await client.close();await replica.stop();process.exit(0);
}
process.once("disconnect",close);
process.once("SIGTERM",close);
try{
 Object.assign(process.env,{STORE_ORDER_MODE:process.argv.includes("--simulate")?"testing":"live",MONGODB_URI:uri,MONGODB_DB_NAME:"launch_validation",SESSION_SECRET:randomUUID(),
  ADMIN_USERNAME:"launchowner",ADMIN_PASSWORD_HASH:await bcrypt.hash(password,8),GOOGLE_CLIENT_ID:"",
  RESEND_API_KEY:"fixture-only",RESEND_FROM_EMAIL:"store@example.test",PAYMENT_TEST_EMAIL:""});
 const db=client.db("launch_validation");
 await db.collection("products").insertOne({code:"TEST-ROSE",name:"Fixture Rose",category:"Floral",active:true,
  description:"Rose",sizes:["3 ml"],showPrice:true,prices:{"3 ml":150},trackInventory:true,stock:{"3 ml":3}});
 await db.collection("store_settings").insertOne({_id:"commerce",shipping:{enabled:true,flatRate:45,freeShippingThreshold:null,
  pincodes:["110001","201307"],zoneText:"110001,New Delhi,Delhi,2,5"},policies:{shipping:"Fixture delivery",returns:"Fixture returns",privacy:"Fixture privacy"}});
 // Capture only this test's verification code. No live third-party integrations.
 globalThis.fetch=async(url,init)=>{
  if(url!=="https://api.resend.com/emails")throw Error("External request blocked");
  const message=JSON.parse(init.body);
  if(message.to[0]!=="buyer@example.test"||!message.subject.includes("sign-in code"))throw Error("Unexpected message");
  process.send({code:message.text.match(/\b\d{6}\b/)[0]});
  return Response.json({ok:true});
 };
 const {default:app}=await import("../../api/index.js");
 // The fixture serves the Vite frontend behind the API's stricter headers.
 // Allow just the built inline bootstraps on HTML navigations, including the CSS loader.
 const html=await readFile(resolve("dist/index.html"),"utf8");
 const scripts=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),match=>
  "'sha256-"+createHash("sha256").update(match[1]).digest("base64")+"'");
 app.use((req,res,next)=>{
  if(req.method==="GET"&&!req.path.startsWith("/api/")&&req.headers.accept?.includes("text/html")){
   const policy=String(res.getHeader("Content-Security-Policy")||"");
   if(policy)res.setHeader("Content-Security-Policy",policy.replace(/(^|;)\s*script-src 'self'(?=;|$)/,"$1script-src 'self' "+scripts.join(" ")));
  }
  next();
 });
 app.use(express.static(resolve("dist")));
 app.get(/^(?!\/api(?:\/|$)).*/,(_req,res)=>res.sendFile(resolve("dist/index.html")));
 server=app.listen(0,"127.0.0.1");await once(server,"listening");
 process.send({origin:"http://127.0.0.1:"+server.address().port,password});
}catch(error){console.error(error);await close()}
