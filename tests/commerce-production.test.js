import test from "node:test";
import assert from "node:assert/strict";
import {normalizeOrder} from "../api/orders.js";
import {defaultCommerce,validateCommerce,shippingQuote,stockInput} from "../api/commerce.js";

const product=()=>({code:"SV-001",category:"Floral",name:"Gulab-e-Shahi",active:true,showPrice:true,sizes:["3 ml","6 ml"],trackInventory:true,stock:{"3 ml":8,"6 ml":5},prices:{"3 ml":199.50,"6 ml":349}});
const details=()=>({name:"Sample Customer",phone:"9876543210",address:"22 Sample Road, Delhi",city:"Delhi",state:"Delhi",pincode:"110001",items:[{code:"SV-001",size:"6 ml",quantity:2}]});
const settings=()=>({shipping:{enabled:true,flatRate:49,freeShippingThreshold:500,pincodes:["110001"]},policies:{shipping:"Shipping policy details",returns:"Returns policy details",privacy:"Privacy policy details"}});

test("COD order calculates total from server catalogue instead of client-supplied prices",()=>{
 const order=normalizeOrder({...details(),total:1,paymentMethod:"ONLINE",paymentStatus:"Paid",items:[{code:"SV-001",size:"6 ml",quantity:2,unitPrice:1,lineTotal:1}]},[product()]);
 assert.equal(order.error,undefined);
 assert.equal(order.order.total,698);
 assert.equal(order.order.items[0].unitPrice,349);
 assert.equal(order.order.items[0].lineTotal,698);
 assert.equal(order.order.paymentMethod,"COD");
 assert.equal(order.order.paymentStatus,"Unpaid");
 assert.equal(order.order.status,"New");
});

test("order rejects duplicate lines and quantity above stock",()=>{
 assert.match(normalizeOrder({...details(),items:[details().items[0],details().items[0]]},[product()]).error,/Duplicate cart line/);
 assert.match(normalizeOrder({...details(),items:[{code:"SV-001",size:"6 ml",quantity:6}]},[product()]).error,/Insufficient stock/);
});

test("unavailable, inactive and unpriced products never pass checkout",()=>{
 for(const patch of [{active:false},{showPrice:false},{trackInventory:false},{stock:{"3 ml":8,"6 ml":0}}]){
  assert.ok(normalizeOrder(details(),[{...product(),...patch}]).error,JSON.stringify(patch));
 }
});

test("order enforces phone, address, PIN, size, quantity and cart limits",()=>{
 const badBodies=[
  {...details(),phone:"1234"},
  {...details(),address:"short"},
  {...details(),pincode:"000000"},
  {...details(),items:[{code:"SV-001",size:"24 ml",quantity:1}]},
  {...details(),items:[{code:"SV-001",size:"6 ml",quantity:1.5}]},
  {...details(),items:[]},
  {...details(),items:[{code:"SV-001",size:"6 ml",quantity:11}]}
 ];
 for(const body of badBodies)assert.ok(normalizeOrder(body,[product()]).error,JSON.stringify(body));
});

test("shipping rejects disabled checkout and nonserviceable PINs",()=>{
 assert.equal(shippingQuote(defaultCommerce(),"110001",500).available,false);
 assert.equal(shippingQuote(settings(),"201301",500).available,false);
 assert.equal(shippingQuote(settings(),"000000",500).available,false);
});

test("COD checkout quotes flat and free shipping using server subtotal",()=>{
 assert.deepEqual(shippingQuote(settings(),"110001",499),{available:true,shipping:49,freeShippingApplied:false});
 assert.deepEqual(shippingQuote(settings(),"110001",500),{available:true,shipping:0,freeShippingApplied:true});
});

test("merchant cannot enable checkout before policies, delivery PINs, and shipping are configured",()=>{
 for(const invalid of [
  {...settings(),shipping:{...settings().shipping,pincodes:[]}},
  {...settings(),shipping:{...settings().shipping,flatRate:null}},
  {...settings(),policies:{...settings().policies,privacy:""}},
  {...settings(),shipping:{...settings().shipping,pincodes:["11001"]}}
 ])assert.ok(validateCommerce(invalid).error,JSON.stringify(invalid));
 assert.equal(validateCommerce(settings()).error,undefined);
});

test("stock updates require valid nonnegative integers in every listed size",()=>{
 assert.deepEqual(stockInput({trackInventory:true,stock:{"3 ml":4,"6 ml":0}},["3 ml","6 ml"]),{trackInventory:true,stock:{"3 ml":4,"6 ml":0}});
 assert.equal(stockInput({trackInventory:true,stock:{"3 ml":4}},["3 ml","6 ml"]),null);
 assert.equal(stockInput({trackInventory:true,stock:{"3 ml":4,"6 ml":-1}},["3 ml","6 ml"]),null);
 assert.equal(stockInput({trackInventory:true,stock:{"3 ml":4,"6 ml":1.5}},["3 ml","6 ml"]),null);
});
