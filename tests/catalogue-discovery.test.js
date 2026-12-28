import test from "node:test";
import assert from "node:assert/strict";
import {availableForCOD, visibleStartingPrice, discoverProducts} from "../src/catalogue-discovery.js";
const product=(code, overrides={})=>({
 code, name:code, category:"Floral", notes:"sample scent", sizes:["3 ml","6 ml"],
 prices:{"3 ml":150,"6 ml":250}, showPrice:true, trackInventory:true,
 availability:{"3 ml":true,"6 ml":false}, maxOrderQuantity:{"3 ml":2,"6 ml":0}, ...overrides
});
test("COD availability requires price visibility, tracked stock and a priced available size",()=>{
 assert.equal(availableForCOD(product("A")),true);
 assert.equal(availableForCOD(product("B",{showPrice:false})),false);
 assert.equal(availableForCOD(product("C",{trackInventory:false})),false);
 assert.equal(availableForCOD(product("D",{availability:{"3 ml":false}})),false);
 assert.equal(availableForCOD(product("E",{prices:{"3 ml":0}})),false);
 assert.equal(availableForCOD(product("F",{availability:{"3 ml":false,"6 ml":true}})),true);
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
test("filter, search and COD-only selection combine correctly",()=>{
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
