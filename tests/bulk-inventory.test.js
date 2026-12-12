import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {bulkInventoryInput,BULK_INVENTORY_LIMIT} from "../api/bulk-inventory.js";
import {stockInput} from "../api/commerce.js";

const id="507f1f77bcf86cd799439011";
const second="507f1f77bcf86cd799439012";
const row=(extra={})=>({id,expectedUpdatedAt:"2026-12-12T00:00:00.000Z",trackInventory:true,stock:{"3 ml":5,"6 ml":0},...extra});

test("bulk inventory requires a bounded, nonempty set of products",()=>{
 for(const items of [[],null,Array.from({length:BULK_INVENTORY_LIMIT+1},()=>row())]){
  assert.ok(bulkInventoryInput({items}).error);
 }
 assert.equal(bulkInventoryInput({items:[row()]}).items.length,1);
});
test("bulk update blocks duplicate IDs and malformed IDs",()=>{
 assert.match(bulkInventoryInput({items:[row(),row()]}).error,/more than once/);
 assert.match(bulkInventoryInput({items:[row({id:"broken"})]}).error,/product ID/);
 assert.equal(bulkInventoryInput({items:[row(),row({id:second})]}).items.length,2);
});
test("bulk stock edits require revision tokens to detect checkout conflicts",()=>{
 assert.match(bulkInventoryInput({items:[row({expectedUpdatedAt:undefined})]}).error,/Refresh/);
 assert.match(bulkInventoryInput({items:[row({expectedUpdatedAt:"today"})]}).error,/Refresh/);
 assert.equal(bulkInventoryInput({items:[row({expectedUpdatedAt:null})]}).items[0].expectedUpdatedAt,null);
});
test("bulk inventory rejects invalid tracking and stock shape",()=>{
 assert.match(bulkInventoryInput({items:[row({trackInventory:"yes"})]}).error,/inventory/i);
 assert.match(bulkInventoryInput({items:[row({stock:[]})]}).error,/inventory/i);
});
test("bulk stock amounts follow existing per-pack inventory validation",()=>{
 assert.deepEqual(stockInput(row(),["3 ml","6 ml"]),{trackInventory:true,stock:{"3 ml":5,"6 ml":0}});
 assert.equal(stockInput(row({stock:{"3 ml":5,"6 ml":-3}}),["3 ml","6 ml"]),null);
 assert.equal(stockInput(row({stock:{"3 ml":5,"6 ml":1.2}}),["3 ml","6 ml"]),null);
});
test("bulk inventory endpoint rejects guests and does not start a database write",async()=>{
 const response=await request(app).patch("/api/admin/products/bulk-stock").send({items:[row()]});
 assert.equal(response.status,401);
 assert.match(response.headers["cache-control"]||"",/no-store/);
});
