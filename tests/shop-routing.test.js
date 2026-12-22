import test from "node:test";
import assert from "node:assert/strict";
import {readRoute,productPath} from "../src/shop-routing.js";
import {matchesSearch,discoverProducts,visibleStartingPrice} from "../src/catalogue-discovery.js";
const route=path=>readRoute(new URL(path,"https://example.org"));
test("legacy and direct product links identify the same item",()=>{
 for(const code of ["SV-001","Rose & Oud","SV%25"]){
  const expected={page:"product",code};
  assert.deepEqual(route(productPath(code)),expected);
  assert.deepEqual(route("/#"+productPath(code).slice(1)),expected);
 }
});
test("cart and support links leave product pages and malformed codes do not throw",()=>{
 assert.equal(route("/product/SV-001#cart").page,"cart");
 assert.equal(route("/product/SV-001#contact").page,"contact");
 assert.equal(route("/product/%GG").code,"");
 assert.equal(route("/#product/%").code,"");
});
test("suggestions and catalogue match hyphens, codes and fragrance notes consistently",()=>{
 const item={name:"Gulab-e-Shahi",code:"SV-001",notes:"Rose fragrance",category:"Floral"};
 for(const q of ["  Gulab Shahi ","SV 001","sv001","rose floral","GULAB-E-SHAHI"]){
  assert.ok(matchesSearch(item,q));
  assert.deepEqual(discoverProducts([item],{search:q}),[item]);
 }
});
test("starting price filters use the first available price and respect hidden prices",()=>{
 const p={showPrice:true,trackInventory:true,sizes:["3 ml","6 ml"],prices:{"3 ml":100,"6 ml":200},availability:{"3 ml":false,"6 ml":true}};
 assert.equal(visibleStartingPrice(p),200);
 assert.equal(discoverProducts([p],{maxPrice:150}).length,0);
 assert.equal(visibleStartingPrice({...p,showPrice:false}),null);
});
