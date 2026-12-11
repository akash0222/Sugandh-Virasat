import test from "node:test";
import assert from "node:assert/strict";
import {sanitizeCodes,toggleWishlist,recordView,resolveCodes,WISHLIST_LIMIT,RECENT_LIMIT} from "../src/customer-collections.js";
test("reject malformed and duplicate stored product identifiers",()=>{
 assert.deepEqual(sanitizeCodes(["SV-001","SV-001",null,"<script>","SKU_2"]),["SV-001","SKU_2"]);
 assert.deepEqual(sanitizeCodes({foo:"bar"}),[]);
});
test("wishlist adds/removes without duplicates and enforces cap",()=>{
 assert.deepEqual(toggleWishlist(["SV-001"],"SV-001"),[]);
 assert.deepEqual(toggleWishlist(["SV-001"],"SV-002"),["SV-002","SV-001"]);
 assert.equal(toggleWishlist(Array.from({length:WISHLIST_LIMIT},(_,i)=>"SKU"+i),"EXTRA").length,WISHLIST_LIMIT);
});
test("recent history keeps most recent first, deduplicates and caps",()=>{
 assert.deepEqual(recordView(["B","A"],"A"),["A","B"]);
 assert.deepEqual(recordView([], "bad space"),[]);
 assert.equal(recordView(Array.from({length:RECENT_LIMIT},(_,i)=>"SKU"+i),"NEW").length,RECENT_LIMIT);
});
test("missing or unpublished catalogue products cannot appear as stale entries",()=>{
 assert.deepEqual(resolveCodes(["A","deleted","B"],[{code:"A",name:"Rose"},{code:"B",name:"Musk"}]).map(p=>p.code),["A","B"]);
});
