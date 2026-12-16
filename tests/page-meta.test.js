import test from "node:test";
import assert from "node:assert/strict";
import {pageMeta,origin} from "../src/page-meta.js";
import {productSitemap} from "../api/product-sitemap.js";
const item={name:"Rose",code:"SV-001",description:"Floral",sizes:["3 ml","6 ml"],prices:{"3 ml":150,"6 ml":250},
 showPrice:true,trackInventory:true,availability:{"3 ml":true,"6 ml":false},maxOrderQuantity:{"3 ml":2,"6 ml":0}};
test("product metadata lists only available packs and published prices",()=>{
 const meta=pageMeta("product",item,"ready");
 assert.equal(meta.url,origin+"/product/SV-001");
 assert.equal(meta.schema.offers.length,1);
 assert.equal(meta.schema.offers[0].price,"150.00");
 assert.equal(meta.schema.offers[0].priceCurrency,"INR");
 assert.equal(meta.schema.image,undefined);
 assert.equal(pageMeta("product",{...item,showPrice:false},"ready").schema.offers,undefined);
});
test("private screens and missing products are excluded without excluding loading products",()=>{
 for(const page of ["cart","account","my-orders","track-order","wishlist","admin"])assert.match(pageMeta(page).robots,/noindex/);
 assert.match(pageMeta("product",null,"ready").robots,/noindex/);
 assert.equal(pageMeta("product",null,"loading").robots,"index,follow");
 assert.equal(pageMeta("product",null,"offline").url,null);
 assert.equal(pageMeta("home").schema,null);
});
test("sitemap only emits unique product paths with valid codes",()=>{
 const xml=productSitemap([item,item,{code:"</loc>"},{code:"SV-002"},{}]);
 assert.equal(xml.match(/<url>/g).length,2);
 assert.ok(xml.includes(origin+"/product/SV-002"));
 assert.ok(!xml.includes("</loc></loc>"));
});

test("metadata normalizes descriptions and handles missing or malformed notes",()=>{
 assert.equal(pageMeta("product",{...item,notes:"  ",description:"Fresh   floral\nattar"},"ready").description,"Fresh floral attar");
 assert.equal(pageMeta("product",{...item,notes:42},"ready").description,"Floral");
});
test("private screens do not advertise a public canonical URL",()=>{
 for(const page of ["cart","account","my-orders","track-order","wishlist","admin"]){
  assert.equal(pageMeta(page).url,null);
  assert.equal(pageMeta(page).robots,"noindex,nofollow");
 }
});

test("navigation schema uses canonical public URLs and clears on private routes",()=>{
 assert.equal(pageMeta("home").navigation["@type"],"WebSite");
 const product=pageMeta("product",{...item,category:"Floral"},"ready");
 assert.equal(product.schema.category,"Floral");
 assert.equal(product.schema.brand.name,"Sugandh Virasat");
 assert.equal(product.navigation.itemListElement[1].item,product.url);
 for(const page of ["cart","admin","account","wishlist","product"])assert.equal(pageMeta(page,null,"ready").navigation,null);
});
