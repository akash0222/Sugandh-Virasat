import {test} from "node:test";
import assert from "node:assert/strict";
import {defaults,shopHash,readShopFilters} from "../src/shop-filters.js";
import {discoverProducts} from "../src/catalogue-discovery.js";
import {readFileSync} from "node:fs";

const read=link=>readShopFilters(new URL(link,"https://example.test"));
test("shop links round trip Unicode, pack, sorting, COD and zero prices",()=>{
 const filters={...defaults,category:"Rose Water",pack:"100 ml",search:"Gulab & जल",sort:"price-desc",codOnly:true,minPrice:"0",maxPrice:"400.50"};
 const hash=shopHash(filters);
 assert.deepEqual(read(hash),filters);
 assert.deepEqual(read("/shop"+hash.slice(5)),filters);
 assert.deepEqual(read("/product/SV-001?pack=12+ml#shop"),defaults);
 assert.deepEqual(read("/shop?category=Floral#cart"),defaults);
 assert.equal(shopHash(defaults),"#shop");
});
test("unrecognized parameters and broken price limits cannot become shop state",()=>{
 const filters=read("#shop?category=Unknown&pack=&cod=yes&min=-1&max=2e90&sort=unknown&phone=9999999999");
 assert.deepEqual(filters,defaults);
 assert.equal(shopHash(filters),"#shop");
});
test("the Floral link restores the six-item collection on a fresh visit",()=>{
 const products=Object.values(JSON.parse(readFileSync("public/products/gallery-manifest.json","utf8")));
 assert.equal(discoverProducts(products,read(shopHash({category:"Floral"}))).length,6);
 assert.equal(discoverProducts(products,read("#shop")).length,24);
});
