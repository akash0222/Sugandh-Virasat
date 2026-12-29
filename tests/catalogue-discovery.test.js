import {readFileSync} from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import {hasStock, withSearchPack, visibleStartingPrice, discoverProducts} from "../src/catalogue-discovery.js";
const product=(code, overrides={})=>({
 code, name:code, category:"Floral", notes:"sample scent", sizes:["3 ml","6 ml"],
 prices:{"3 ml":150,"6 ml":250}, showPrice:true, trackInventory:true,
 availability:{"3 ml":true,"6 ml":false}, maxOrderQuantity:{"3 ml":2,"6 ml":0}, ...overrides
});
test("stock filter requires a visible price, tracked inventory and orderable quantity",()=>{
 assert.equal(hasStock(product("A")),true);
 assert.equal(hasStock(product("B",{showPrice:false})),false);
 assert.equal(hasStock(product("C",{trackInventory:false})),false);
 assert.equal(hasStock(product("D",{availability:{"3 ml":false}})),false);
 assert.equal(hasStock(product("E",{prices:{"3 ml":0}})),false);
 assert.equal(hasStock(product("F",{availability:{"3 ml":false,"6 ml":true}})),false);
 assert.equal(hasStock(product("G",{availability:{"3 ml":false,"6 ml":true},maxOrderQuantity:{"6 ml":1}})),true);
});
test("unpublished prices stay hidden from sorting",()=>{
 assert.equal(visibleStartingPrice(product("A",{showPrice:false})),null);
 assert.equal(visibleStartingPrice(product("B",{prices:{"3 ml":0,"6 ml":300}})),300);
});
test("sorting puts priced products ahead of prices not published",()=>{
 const items=[product("hidden",{showPrice:false}),product("high",{prices:{"3 ml":300}}),product("low",{prices:{"3 ml":100}})];
 assert.deepEqual(discoverProducts(items,{sort:"price-asc"}).map(p=>p.code),["low","high","hidden"]);
 assert.deepEqual(discoverProducts(items,{sort:"price-desc"}).map(p=>p.code),["high","low","hidden"]);
});
test("category, search and stock selection combine correctly",()=>{
 const items=[product("a",{name:"Rose Attar",featured:true}),product("b",{name:"Oud",category:"Woody"}),product("c",{name:"Rose Mist",showPrice:false})];
 assert.deepEqual(discoverProducts(items,{category:"Floral",search:"rose",codOnly:true}).map(p=>p.code),["a"]);
 assert.deepEqual(discoverProducts(items,{sort:"featured"}).map(p=>p.code),["a","b","c"]);
 assert.deepEqual(discoverProducts(items).map(p=>p.code),["a","b","c"]);
});

test("price range searches use only published product prices",()=>{
 const products=[product("low",{prices:{"3 ml":100,"6 ml":150}}),product("mid",{prices:{"3 ml":300,"6 ml":450}}),product("high",{prices:{"3 ml":900,"6 ml":1200}}),product("hidden",{showPrice:false})];
 assert.deepEqual(discoverProducts(products,{minPrice:"200",maxPrice:"600"}).map(p=>p.code),["mid"]);
 assert.deepEqual(discoverProducts(products,{maxPrice:"150"}).map(p=>p.code),["low"]);
 assert.deepEqual(discoverProducts(products,{minPrice:"900"}).map(p=>p.code),["high"]);
 assert.deepEqual(discoverProducts(products).map(p=>p.code),["low","mid","high","hidden"]);
});


test("Attar collection combines fragrance families but not rose water or incense",()=>{
 const products=["Floral","Earthy","Woody","Musk","Spiced","Attar","Rose Water","Dhoop Batti","Agarbatti"].map(category=>product(category,{category}));
 assert.deepEqual(discoverProducts(products,{category:"Attar"}).map(p=>p.category),["Floral","Earthy","Woody","Musk","Spiced","Attar"]);
 assert.equal(discoverProducts(products,{category:"Woody"}).length,1);
});

test("each catalogue code resolves exclusively, including compact and spaced spellings",()=>{
 const manifest=JSON.parse(readFileSync("public/products/gallery-manifest.json","utf8"));
 const products=Object.entries(manifest).map(([code,p])=>({...p,code}));
 for(const item of products){
  for(const search of [item.code,item.code.toLowerCase().replaceAll("-",""),item.code.replaceAll("-"," ")]){
   assert.deepEqual(discoverProducts(products,{search}),[item],search);
  }
 }
 assert.equal(discoverProducts(products,{search:"SV-001",category:"Rose Water"}).length,0);
 assert.ok(discoverProducts(products,{search:"SV-AG"}).length>=2);
});

test("a size in the query narrows results to sellable packs and their own prices",()=>{
 const rose=product("SV-001",{name:"Rose",sizes:["3 ml","12 ml"],prices:{"3 ml":150,"12 ml":580},
  availability:{"3 ml":true,"12 ml":true},maxOrderQuantity:{"3 ml":2,"12 ml":1}});
 const items=[product("SV-AG-001",{name:"Rose"}),rose,{...rose,code:"B",showPrice:false},
  {...rose,code:"C",maxOrderQuantity:{"3 ml":2,"12 ml":0}}];
 for(const search of ["rose 12 ml","12ML Rose","Rose 12-ml","12 ml","SV001 12ml"]){
  assert.deepEqual(discoverProducts(items,{search}),[rose],search);
  assert.deepEqual(discoverProducts(items,{search,maxPrice:"579"}),[]);
 }
 assert.deepEqual(discoverProducts(items,{search:"rose 2 ml"}),[]);
 assert.deepEqual(discoverProducts(items,{search:"Rose 6ml"}),[]);
 assert.deepEqual(withSearchPack({search:"20 sticks rose",sort:"name"}),{search:"rose",pack:"20 sticks",sort:"name"});
 assert.deepEqual(withSearchPack({search:"Dhoop 20cone"}),{search:"Dhoop",pack:"20 cones"});
 assert.deepEqual(withSearchPack({search:"SV-001"}),{search:"SV-001"});
});
