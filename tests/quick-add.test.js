import test from "node:test";
import assert from "node:assert/strict";
import {quickAddVariant,quickAddRemaining} from "../src/quick-add.js";
import {addCartQuantity} from "../src/cart-utils.js";

const item={
 code:"SV-001",showPrice:true,trackInventory:true,
 sizes:["3 ml","6 ml","12 ml"],
 prices:{"3 ml":150,"6 ml":280},
 availability:{"3 ml":true,"6 ml":false,"12 ml":false},
 maxOrderQuantity:{"3 ml":2,"6 ml":0,"12 ml":0}
};

test("Quick Add only appears when exactly one pack is sellable",()=>{
 assert.equal(quickAddVariant(item),"3 ml");
 assert.equal(quickAddVariant({...item,availability:{"3 ml":true,"6 ml":true},maxOrderQuantity:{"3 ml":2,"6 ml":3}}),null);
 assert.equal(quickAddVariant({...item,showPrice:false}),null);
 assert.equal(quickAddVariant({...item,trackInventory:false}),null);
 assert.equal(quickAddVariant({...item,maxOrderQuantity:{"3 ml":0}}),null);
});

test("Quick Add respects the current pack stock after existing cart quantities",()=>{
 assert.equal(quickAddRemaining(item,"3 ml",[]),2);
 assert.equal(quickAddRemaining(item,"3 ml",[{code:"SV-001",size:"3 ml",quantity:1}]),1);
 assert.equal(quickAddRemaining(item,"3 ml",[{code:"SV-001",size:"3 ml",quantity:2}]),0);
});

test("Quick Add respects global 30 unit cap and maximum cart lines",()=>{
 const cart=[{code:"A",size:"3 ml",quantity:10},{code:"B",size:"3 ml",quantity:10},{code:"C",size:"3 ml",quantity:9}];
 assert.equal(quickAddRemaining(item,"3 ml",cart),1);
 const twenty=Array.from({length:20},(_,i)=>({code:"ITEM"+i,size:"3 ml",quantity:1}));
 assert.equal(quickAddRemaining(item,"3 ml",twenty),0);
});

test("One-click Quick Add changes only the appropriate cart line",()=>{
 const original=[{code:"SV-002",size:"3 ml",quantity:2}];
 const updated=addCartQuantity(original,item.code,quickAddVariant(item),1);
 assert.deepEqual(updated,[...original,{code:"SV-001",size:"3 ml",quantity:1}]);
 assert.equal(original.length,1);
});

import {sellableSizes} from "../src/quick-add.js";
import {deliveryTiming} from "../src/delivery.js";

test("size picker excludes unavailable and unpriced packs and respects per-pack limits",()=>{
 const p={...item,availability:{"3 ml":true,"6 ml":true,"12 ml":true},maxOrderQuantity:{"3 ml":2,"6 ml":3,"12 ml":3}};
 assert.deepEqual(sellableSizes(p),["3 ml","6 ml"]);
 assert.deepEqual(sellableSizes({...p,showPrice:false}),[]);
 const cart=[{code:p.code,size:"3 ml",quantity:2}];
 assert.equal(quickAddRemaining(p,"3 ml",cart),0);
 assert.equal(quickAddRemaining(p,"6 ml",cart),3);
});

test("delivery timing distinguishes unknown timing from unavailable coverage",()=>{
 assert.equal(deliveryTiming({available:false}),"");
 assert.match(deliveryTiming({available:true}),/date unavailable/);
 assert.match(deliveryTiming({available:true,minDays:2,maxDays:4}),/^Estimated delivery/);
});
