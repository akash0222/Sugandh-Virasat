import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../api/index.js";
import {inventoryAudit,orderStatusAudit} from "../api/admin-audit.js";

test("inventory audit contains before and after stock but no contact details",()=>{
 const event=inventoryAudit({_id:"507f1f77bcf86cd799439011",code:"SV-001",name:"Rose Attar",sizes:["3 ml"],stock:{"3 ml":5},trackInventory:true},{stock:{"3 ml":7},trackInventory:true});
 assert.equal(event.type,"inventory.update");
 assert.equal(event.before.stock["3 ml"],5);
 assert.equal(event.after.stock["3 ml"],7);
 assert.equal(event.actor,"admin");
 assert.equal(JSON.stringify(event).includes("phone"),false);
});
test("order status audit records transition and reference, not personal order fields",()=>{
 const event=orderStatusAudit({_id:"507f1f77bcf86cd799439011",status:"Packed",name:"Private Customer",phone:"9876543210"},"Shipped");
 assert.equal(event.before.status,"Packed");
 assert.equal(event.after.status,"Shipped");
 assert.equal(JSON.stringify(event).includes("Private Customer"),false);
 assert.equal(JSON.stringify(event).includes("9876543210"),false);
});
test("admin activity route requires authentication and does not allow caching",async()=>{
 const response=await request(app).get("/api/admin/activity");
 assert.equal(response.status,401);
 assert.match(response.headers["cache-control"]||"",/no-store/);
});
