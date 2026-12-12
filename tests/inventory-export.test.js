import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {inventoryCsv} from "../api/inventory-export.js";

test("inventory CSV contains all pack variants and accurate stock",()=>{
 const csv=inventoryCsv([{code:"SV-10",name:"Rose Water",category:"Rose Water",active:true,trackInventory:true,sizes:["100 ml","200 ml"],stock:{"100 ml":8,"200 ml":0},updatedAt:new Date("2026-12-12T00:00:00.000Z")}]);
 assert.match(csv,/Rose Water/);assert.match(csv,/100 ml/);assert.match(csv,/200 ml/);
 assert.match(csv,/,"8",/);assert.match(csv,/,"0",/);
 assert.equal(csv.split("\r\n").filter(Boolean).length,3);
});

test("inventory CSV protects against spreadsheet formula injection and quotes",()=>{
 const csv=inventoryCsv([{code:"=HYPERLINK()",name:"+ malicious, \"name\"",category:"@skip",sizes:["20 sticks"],trackInventory:false,active:false}]);
 assert.ok(csv.includes("'=HYPERLINK()"));
 assert.ok(csv.includes("'+ malicious"));
 assert.ok(csv.includes("'@skip"));
 assert.ok(csv.includes('""name""'));
});

test("inventory export is restricted to authenticated admin",async()=>{
 const response=await request(app).get("/api/admin/inventory/export");
 assert.equal(response.status,401);
 assert.match(response.headers["cache-control"]||"",/no-store/);
});
