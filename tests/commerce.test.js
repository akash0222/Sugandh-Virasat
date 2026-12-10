import test from "node:test";
import assert from "node:assert/strict";
import {defaultCommerce,validateCommerce,shippingQuote,stockInput} from "../api/commerce.js";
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
