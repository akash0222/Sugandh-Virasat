import test from "node:test";
import assert from "node:assert/strict";
import {validateCart,addCartLine,cartUnits,MAX_CART_UNITS,MAX_CART_LINES} from "../src/cart-utils.js";
test("valid cart survives refresh as safe product-only data",()=>{
 const cart=[{code:"SV-001",size:"6 ml",quantity:2},{code:"CUSTOM-ATTAR",size:"3 ml",quantity:1}];
 assert.deepEqual(validateCart(JSON.parse(JSON.stringify(cart))),cart);
 assert.equal(cartUnits(cart),3);
});
test("cart never restores personal data or invalid cart entries",()=>{
 const original=[{code:"SV-001",size:"6 ml",quantity:2,phone:"9999999999",unitPrice:0},{code:"SV-001",size:"6 ml",quantity:1},{code:"SV-002",size:"XXL",quantity:1},{code:"SV-003",size:"3 ml",quantity:20},null];
 assert.deepEqual(validateCart(original),[{code:"SV-001",size:"6 ml",quantity:2}]);
});
test("same size merges quantities and clamps at 10 units per line",()=>{
 let cart=[];
 for(let i=0;i<15;i++)cart=addCartLine(cart,"SV-001","6 ml");
 assert.equal(cart[0].quantity,10);
 assert.equal(cart.length,1);
});
test("cart refuses new units once 30-bottle limit is reached",()=>{
 const cart=[{code:"SV-001",size:"3 ml",quantity:10},{code:"SV-001",size:"6 ml",quantity:10},{code:"SV-001",size:"12 ml",quantity:10}];
 assert.equal(cartUnits(cart),MAX_CART_UNITS);
 assert.deepEqual(addCartLine(cart,"SV-002","3 ml"),cart);
 assert.equal(MAX_CART_LINES,20);
});
