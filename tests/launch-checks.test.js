import test from "node:test";
import assert from "node:assert/strict";
import {launchChecks} from "../api/launch-checks.js";

const pack={showPrice:true,trackInventory:true,sizes:["3 ml"],prices:{"3 ml":150},availability:{"3 ml":true},maxOrderQuantity:{"3 ml":3}};
const config={shipping:{enabled:true,deliveryCoverageConfigured:true,flatRate:0},policies:{shipping:"Serviceable areas",returns:"Return terms",privacy:"Customer privacy"}};
const settings={items:[pack],config,auth:{googleEnabled:true,emailEnabled:false},profile:{}};
test("free COD and Google work without order emails, GST or invoice settings",()=>{
 const result=launchChecks(settings);
 assert.equal(result.blocked,0);
 assert.equal(result.packs,1);
 assert.equal(result.checks.filter(c=>!c.ok&&!c.required).length,2);
});
test("hidden prices, zero stock and missing inventory cannot count as sellable",()=>{
 const result=launchChecks({...settings,items:[{...pack,showPrice:false},{...pack,availability:{}},{...pack,trackInventory:false},{...pack,sizes:null}]});
 assert.equal(result.blocked,1);
 assert.equal(result.products,0);
 assert.equal(result.packs,0);
});
test("invalid policy drafts, disabled sign-in and missing delivery rates are separate blockers",()=>{
 const result=launchChecks({...settings,auth:{},config:{shipping:{...config.shipping,flatRate:null},policies:{...config.policies,privacy:"TBD"}}});
 assert.equal(result.blocked,3);
 assert.ok(result.checks.some(c=>c.detail.includes("privacy")));
});
test("staff checks reflect configured PINs without disclosing them",()=>{
 const result=launchChecks({...settings,config:{...config,shipping:{enabled:true,pincodes:["110001"],flatRate:10}}});
 assert.equal(result.blocked,0);
 assert.ok(!JSON.stringify(result).includes("110001"));
});
