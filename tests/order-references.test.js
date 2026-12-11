import test from "node:test";
import assert from "node:assert/strict";
import {cleanReference,sanitizeReferences,addReference,removeReference,readReferences,writeReferences,MAX_SAVED_ORDERS} from "../src/order-references.js";
const a="507f1f77bcf86cd799439011",b="507f1f77bcf86cd799439012";
test("references are normalized and malformed values rejected",()=>{
 assert.equal(cleanReference(a.toUpperCase()),a);
 assert.equal(cleanReference("bad"),null);
 assert.deepEqual(sanitizeReferences([a,a,{},null,b]),[a,b]);
});
test("recent orders appear first and can be removed",()=>{
 assert.deepEqual(addReference([a],b),[b,a]);
 assert.deepEqual(removeReference([a,b],a),[b]);
 assert.deepEqual(addReference([a],"not-valid"),[a]);
});
test("stored references are bounded and contain no private order details",()=>{
 const refs=Array.from({length:30},(_,i)=>String(i).padStart(24,"0"));
 assert.equal(sanitizeReferences(refs).length,MAX_SAVED_ORDERS);
 assert.deepEqual(sanitizeReferences([{id:a,phone:"9999999999"}]),[]);
 const data=new Map();
 const storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 assert.equal(writeReferences(storage,[a,b]),true);
 assert.deepEqual(readReferences(storage),[a,b]);
 assert.deepEqual(JSON.parse(data.get("sv_order_references")),[a,b]);
});
test("storage errors do not stop checkout or browsing",()=>{
 const storage={getItem:()=>{throw Error("blocked")},setItem:()=>{throw Error("blocked")}};
 assert.deepEqual(readReferences(storage),[]);
 assert.equal(writeReferences(storage,[a]),false);
});
