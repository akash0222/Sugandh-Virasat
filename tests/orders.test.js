import test from "node:test";
import assert from "node:assert/strict";
import {normalizeOrder,orderStates} from "../api/orders.js";
const products=[{code:"SV-001",category:"Floral",name:"Gulab-e-Shahi",active:true,showPrice:true,sizes:["3 ml","6 ml"],prices:{"3 ml":199,"6 ml":349.5},trackInventory:true,stock:{"3 ml":30,"6 ml":30}},{code:"SV-002",category:"Floral",name:"Mogra Mehfil",active:true,showPrice:false,sizes:["3 ml"],prices:{"3 ml":200},trackInventory:true,stock:{"3 ml":10}}];
const make=(changes={})=>({name:"An Indian Customer",phone:"9999999999",address:"123 Main Road, Near Central Park",city:"Kannauj",state:"Uttar Pradesh",pincode:"209725",items:[{code:"SV-001",size:"6 ml",quantity:2}],...changes});
test("COD order totals are computed from server catalogue",()=>{
 const result=normalizeOrder(make({total:1,items:[{code:"SV-001",size:"6 ml",quantity:2}]}),products);
 assert.equal(result.error,undefined);
 assert.equal(result.order.total,699);
 assert.equal(result.order.items[0].unitPrice,349.5);
 assert.equal(result.order.paymentMethod,"COD");
 assert.equal(result.order.paymentStatus,"Unpaid");
 assert.equal(result.order.status,"New");
 assert.equal(orderStates.includes(result.order.status),true);
});
test("unpriced and inactive products never enter checkout",()=>{
 assert.match(normalizeOrder(make({items:[{code:"SV-002",size:"3 ml",quantity:1}]}),products).error,/not available/);
 const inactive=products.map(p=>({...p,active:false}));
 assert.match(normalizeOrder(make(),inactive).error,/not available/);
 assert.match(normalizeOrder(make({items:[{code:"SV-999",size:"6 ml",quantity:1}]}),products).error,/not available/);
});
test("rejects manipulated quantity, duplicate lines and invalid size",()=>{
 for(const qty of [-1,0,1.5,11,"2",null]){
  assert.ok(normalizeOrder(make({items:[{code:"SV-001",size:"6 ml",quantity:qty}]}),products).error);
 }
 assert.ok(normalizeOrder(make({items:[{code:"SV-001",size:"6 ml",quantity:1},{code:"SV-001",size:"6 ml",quantity:1}]}),products).error);
 assert.ok(normalizeOrder(make({items:[{code:"SV-001",size:"50 ml",quantity:1}]}),products).error);
});
test("validates address, phone and PIN",()=>{
 assert.ok(normalizeOrder(make({phone:"123"}),products).error);
 assert.ok(normalizeOrder(make({pincode:"000000"}),products).error);
 assert.ok(normalizeOrder(make({address:"short"}),products).error);
});
test("amounts remain exact for decimals and excessive carts are rejected",()=>{
 const priced=[{...products[0],prices:{"3 ml":0.99,"6 ml":349.5}}];
 const result=normalizeOrder(make({items:[{code:"SV-001",size:"3 ml",quantity:3}]}),priced);
 assert.equal(result.order.total,2.97);
 const big=normalizeOrder(make({items:[{code:"SV-001",size:"3 ml",quantity:10},{code:"SV-001",size:"6 ml",quantity:10}]}),priced);
 assert.equal(big.order.items.length,2);
});

test("stock-tracked checkout rejects insufficient quantity and disabled inventory",()=>{
 const limited=[{...products[0],stock:{"3 ml":2,"6 ml":1}}];
 assert.match(normalizeOrder(make(),limited).error,/Insufficient stock/);
 assert.match(normalizeOrder(make(),[{...products[0],trackInventory:false}]).error,/not available/);
});
