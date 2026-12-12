import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {defaultBusinessSettings,validateBusinessSettings} from "../api/business-settings.js";

test("business settings contain every existing category without changing variant taxonomy",()=>{
 const d=defaultBusinessSettings();
 assert.equal(d.categories.length,8);
 assert.equal(validateBusinessSettings(d).error,undefined);
});
test("category visibility and merchant-owned HTTPS photography are valid",()=>{
 const d=defaultBusinessSettings();
 d.categories[0].enabled=false;d.categories[0].imageUrl="https://example.org/floral.jpg";
 assert.equal(validateBusinessSettings(d).settings.categories[0].enabled,false);
 assert.equal(validateBusinessSettings(d).settings.categories[0].imageUrl,d.categories[0].imageUrl);
});
test("invalid category, non-HTTPS image and GSTIN format are rejected",()=>{
 const d=defaultBusinessSettings();
 assert.ok(validateBusinessSettings({...d,categories:d.categories.slice(1)}).error);
 assert.ok(validateBusinessSettings({...d,categories:d.categories.map((v,i)=>i===0?{...v,imageUrl:"javascript:alert(1)"}:v)}).error);
 assert.ok(validateBusinessSettings({...d,profile:{...d.profile,gstin:"INVALID"}}).error);
});
test("business configuration requires admin login",async()=>{
 assert.equal((await request(app).get("/api/admin/business-settings")).status,401);
 assert.equal((await request(app).put("/api/admin/business-settings").send(defaultBusinessSettings())).status,401);
});
test("public storefront business API is read-only",async()=>{
 assert.equal((await request(app).put("/api/storefront/business").send(defaultBusinessSettings())).status,404);
});
