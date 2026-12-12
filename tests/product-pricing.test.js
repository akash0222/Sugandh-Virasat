import test from "node:test";
import assert from "node:assert/strict";
import {productBody,publicProduct} from "../api/index.js";

const fixture=()=>({name:"Rose",code:"SV-100",category:"Floral",description:"A rose concept",imageUrl:"",sizes:["3 ml","6 ml","12 ml"],active:true,featured:false});
test("existing product submissions without prices remain hidden by default",()=>{
 const product=productBody(fixture());
 assert.ok(product);
 assert.equal(product.showPrice,false);
 assert.deepEqual(product.prices,{});
});
test("disabled visibility preserves valid price data without publishing",()=>{
 const product=productBody({...fixture(),showPrice:false,prices:{"3 ml":"249","6 ml":"399.50"}});
 assert.equal(product.showPrice,false);
 assert.deepEqual(product.prices,{"3 ml":249,"6 ml":399.5});
});
test("enabled visibility requires each selected bottle size to have a valid amount",()=>{
 const incomplete=productBody({...fixture(),showPrice:true,prices:{"3 ml":199,"6 ml":349}});
 assert.equal(incomplete,null);
 const valid=productBody({...fixture(),showPrice:true,prices:{"3 ml":"199","6 ml":"349.50","12 ml":"599"}});
 assert.equal(valid.showPrice,true);
 assert.deepEqual(valid.prices,{"3 ml":199,"6 ml":349.5,"12 ml":599});
});
test("invalid and unsafe price values are rejected",()=>{
 for(const value of ["0","-1","12.345","NaN","Infinity","1e4","10000000","-0.01","abc",true,{},[]]){
  assert.equal(productBody({...fixture(),showPrice:false,prices:{"3 ml":value}}),null,String(value));
 }
 assert.equal(productBody({...fixture(),prices:{"500 ml":"100"}}),null);
});
test("price enablement is limited to the selected sizes",()=>{
 const product=productBody({...fixture(),sizes:["6 ml"],showPrice:true,prices:{"6 ml":"499"}});
 assert.ok(product);
 assert.equal(product.prices["6 ml"],499);
 assert.deepEqual(product.sizes,["6 ml"]);
});

test("public product serialization never exposes hidden prices",()=>{
 const hidden=publicProduct({...fixture(),showPrice:false,prices:{"3 ml":499,"6 ml":899}},"abc");
 assert.equal(hidden.showPrice,false);
 assert.equal(Object.hasOwn(hidden,"prices"),false);
 const incomplete=publicProduct({...fixture(),showPrice:true,prices:{"3 ml":499}},"abc");
 assert.equal(incomplete.showPrice,false);
 assert.equal(Object.hasOwn(incomplete,"prices"),false);
 const complete=publicProduct({...fixture(),showPrice:true,prices:{"3 ml":499,"6 ml":899,"12 ml":1499}},"abc");
 assert.equal(complete.showPrice,true);
 assert.deepEqual(complete.prices,{"3 ml":499,"6 ml":899,"12 ml":1499});
});

test("public product exposes only a capped per-pack purchase limit, not raw stock",()=>{
 const product={...fixture(),showPrice:true,prices:{"3 ml":199,"6 ml":349,"12 ml":599},trackInventory:true,
  stock:{"3 ml":2,"6 ml":1000,"12 ml":0}};
 const result=publicProduct(product,"stock-id");
 assert.deepEqual(result.maxOrderQuantity,{"3 ml":2,"6 ml":10,"12 ml":0});
 assert.equal(result.availability["3 ml"],true);
 assert.equal(result.availability["12 ml"],false);
 assert.equal(Object.hasOwn(result,"stock"),false);
});
test("untracked products cannot advertise available checkout quantity",()=>{
 const product={...fixture(),showPrice:false,trackInventory:false,stock:{"3 ml":1000}};
 const result=publicProduct(product,"draft-id");
 assert.deepEqual(result.maxOrderQuantity,{});
});
