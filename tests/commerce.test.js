import test from "node:test";
import assert from "node:assert/strict";
import {deliveryDetails,defaultCommerce,validateCommerce,shippingQuote,stockInput} from "../api/commerce.js";
const valid=()=>({
 shipping:{enabled:true,flatRate:75,freeShippingThreshold:500,pincodes:["209725","110001"]},
 policies:{shipping:"Dispatch and delivery details",returns:"Return and cancellation terms",privacy:"Information usage terms"}
});
test("store COD delivery starts disabled with no invented fees or coverage",()=>{
 const defaults=defaultCommerce();
 assert.equal(defaults.shipping.enabled,false);
 assert.equal(defaults.shipping.flatRate,null);
 assert.deepEqual(defaults.shipping.pincodes,[]);
 assert.equal(shippingQuote(defaults,"209725",300).available,false);
});
test("validate merchant shipping zone, fee and published policy",()=>{
 const result=validateCommerce(valid());
 assert.equal(result.error,undefined);
 assert.equal(result.settings.shipping.flatRate,75);
 assert.equal(result.settings.shipping.pincodes.length,2);
 const duplicate=valid();duplicate.shipping.pincodes.push("209725");
 assert.equal(validateCommerce(duplicate).settings.shipping.pincodes.length,2);
 const noPolicy=valid();noPolicy.policies.privacy="";
 assert.match(validateCommerce(noPolicy).error,/Publish/);
});
test("delivery coverage and charge calculations enforce configured PINs",()=>{
 const settings=validateCommerce(valid()).settings;
 assert.deepEqual(shippingQuote(settings,"209725",400),{available:true,shipping:75,freeShippingApplied:false});
 assert.deepEqual(shippingQuote(settings,"209725",500),{available:true,shipping:0,freeShippingApplied:true});
 assert.equal(shippingQuote(settings,"220001",400).available,false);
 assert.equal(shippingQuote(settings,"000000",400).available,false);
});
test("invalid merchant shipping input is rejected",()=>{
 const bad=valid();bad.shipping.pincodes=["ABCDEF"];
 assert.ok(validateCommerce(bad).error);
 const none=valid();none.shipping.pincodes=[];
 assert.ok(validateCommerce(none).error);
 const cost=valid();cost.shipping.flatRate=-12;
 assert.ok(validateCommerce(cost).error);
});
test("stock tracking requires nonnegative whole-number quantities",()=>{
 assert.deepEqual(stockInput({trackInventory:true,stock:{"3 ml":3,"6 ml":0}},["3 ml","6 ml"]),{trackInventory:true,stock:{"3 ml":3,"6 ml":0}});
 assert.equal(stockInput({trackInventory:true,stock:{"3 ml":-2}},["3 ml"]),null);
 assert.equal(stockInput({trackInventory:true,stock:{"3 ml":2.5}},["3 ml"]),null);
 assert.equal(stockInput({trackInventory:true,stock:{}},["3 ml"]),null);
 assert.deepEqual(stockInput({},["3 ml"]),{trackInventory:false,stock:{}});
});

test("delivery windows respect coverage, zero days, overrides and free delivery",()=>{
 const input=valid();
 Object.assign(input.shipping,{defaultMinDays:"2",defaultMaxDays:"5",zoneText:"209725,Kannauj,UP,0,1\n110001,New Delhi,Delhi"});
 const settings=validateCommerce(input).settings;
 const local=deliveryDetails(settings,"209725",499.95);
 assert.deepEqual([local.minDays,local.maxDays,local.freeShippingRemaining],[0,1,0.05]);
 const other=deliveryDetails(settings,"110001",500);
 assert.deepEqual([other.city,other.minDays,other.maxDays,other.shipping,other.freeShippingRemaining],["New Delhi",2,5,0,undefined]);
 assert.equal(deliveryDetails(settings,"999999",500).minDays,undefined);
 assert.equal(deliveryDetails(valid(),"110001",500).minDays,undefined);
 for(const pair of [[1,""],[2,1],[0,100],[1.5,2]]){
  [input.shipping.defaultMinDays,input.shipping.defaultMaxDays]=pair;
  assert.ok(validateCommerce(input).error);
 }
});

test("PIN suggestions follow serviceability, preserve delivery fees and yield to merchant zones",()=>{
 const settings=valid();
 assert.deepEqual(deliveryDetails(settings,"201307",100),shippingQuote(settings,"201307",100));
 assert.equal(deliveryDetails(settings,"201301",100).available,false);
 settings.shipping.pincodes.push("201307","400001","201301");
 const noida=deliveryDetails(settings,"201301",150);
 assert.deepEqual([noida.city,noida.state,noida.shipping],["Noida","Uttar Pradesh",75]);
 const q=deliveryDetails(settings,"201307",150);
 assert.deepEqual([q.city,q.state,q.shipping,q.freeShippingRemaining],["Noida","Uttar Pradesh",75,350]);
 assert.equal(deliveryDetails(settings,"209725",100).city,"Kannauj");
 assert.equal(deliveryDetails(settings,"110001",100).city,"New Delhi");
 assert.equal(deliveryDetails(settings,"400001",100).city,undefined);
 settings.shipping.zoneText="201307,Noida Sector 62,UP,2,4";
 const override=deliveryDetails(settings,"201307",500);
 assert.deepEqual([override.city,override.state,override.maxDays,override.shipping],["Noida Sector 62","UP",4,0]);
});
