import test from "node:test";
import assert from "node:assert/strict";
import {productBody} from "../api/index.js";
import {normalizeOrder} from "../api/orders.js";
import {validateCart,addCartLine,cartUnits,MAX_CART_UNITS} from "../src/cart-utils.js";
import {validVariant,sizesForCategory} from "../api/product-variants.js";
import {lifestyleProducts} from "../api/lifestyle-catalogue.js";

test("rose water and incense categories have appropriate pack variants",()=>{
 assert.ok(validVariant("Rose Water","100 ml"));
 assert.ok(validVariant("Dhoop Batti","20 sticks"));
 assert.ok(validVariant("Agarbatti","40 sticks"));
 assert.equal(validVariant("Agarbatti","6 ml"),false);
 assert.equal(validVariant("Floral","100 ml"),false);
 assert.ok(sizesForCategory("Agarbatti").length>0);
});

test("merchant must supply real price and inventory before draft lifestyle listing can be ordered",()=>{
 for(const item of lifestyleProducts){
  assert.equal(item.prices,undefined);
  const valid=productBody({...item,imageUrl:"",showPrice:false,active:true});
  assert.ok(valid,item.code);
  assert.equal(valid.showPrice,false);
 }
});

test("admin product validation rejects mismatched category and sizes",()=>{
 const base={name:"Rose Water",code:"RW-TEST",category:"Rose Water",imageUrl:"",description:"",active:true,showPrice:false,prices:{}};
 assert.equal(productBody({...base,sizes:["6 ml"]}),null);
 assert.ok(productBody({...base,sizes:["100 ml"]}));
 assert.equal(productBody({...base,sizes:["100 ml"],showPrice:true}),null);
 assert.ok(productBody({...base,sizes:["100 ml"],prices:{"100 ml":120},showPrice:true}));
});

test("COD order accepts priced inventoried incense packs with server-side totals",()=>{
 const product={code:"TEST-INCENSE",category:"Agarbatti",name:"Incense",active:true,showPrice:true,
  sizes:["20 sticks"],prices:{"20 sticks":85},trackInventory:true,stock:{"20 sticks":12}};
 const body={name:"Sample Customer",phone:"9876543210",address:"22 Sample Street Delhi",city:"Delhi",state:"Delhi",pincode:"110001",items:[{code:"TEST-INCENSE",size:"20 sticks",quantity:3,unitPrice:1}]};
 const out=normalizeOrder(body,[product]);
 assert.equal(out.error,undefined);
 assert.equal(out.order.total,255);
 assert.equal(out.order.items[0].quantity,3);
 assert.equal(out.order.items[0].size,"20 sticks");
 assert.equal(normalizeOrder({...body,items:[{code:"TEST-INCENSE",size:"6 ml",quantity:1}]},[product]).error!==undefined,true);
});

test("cart accepts lifestyle sizes but never exceeds global quantity limit",()=>{
 assert.deepEqual(validateCart([{code:"SV-RW-001",size:"100 ml",quantity:2},{code:"SV-AG-001",size:"20 sticks",quantity:3}]),[{code:"SV-RW-001",size:"100 ml",quantity:2},{code:"SV-AG-001",size:"20 sticks",quantity:3}]);
 const full=[{code:"A",size:"3 ml",quantity:10},{code:"B",size:"6 ml",quantity:10},{code:"C",size:"12 ml",quantity:9},{code:"D",size:"100 ml",quantity:1}];
 assert.equal(cartUnits(full),MAX_CART_UNITS);
 assert.deepEqual(addCartLine(full,"C","12 ml"),full);
 assert.equal(cartUnits(validateCart([...full,{code:"E",size:"20 sticks",quantity:1}])),MAX_CART_UNITS);
});

// Database initialization must load its optional catalogue migration before
// serving products or storefront settings; an unbound call causes HTTP 500.
test("database startup imports the lifestyle catalogue seed it invokes",async()=>{
 const {readFileSync}=await import("node:fs");
 const source=readFileSync(new URL("../api/index.js",import.meta.url),"utf8");
 assert.match(source,/import\s*\{\s*seedLifestyleCatalogue\s*\}\s*from\s*["']\.\/lifestyle-catalogue\.js["']/);
 assert.match(source,/await\s+seedLifestyleCatalogue\(db\)/);
});
