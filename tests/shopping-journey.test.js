import test from "node:test";
import assert from "node:assert/strict";
import {productExtras,parseZones} from "../api/merchandising.js";
import {validateCoupon} from "../api/coupons.js";
import {discoverProducts} from "../src/catalogue-discovery.js";
import {estimate} from "../src/delivery.js";

test("gallery allows five distinct HTTPS views and rejects invalid input",()=>{
 const url="https://example.org/photo.jpg";
 assert.deepEqual(productExtras({gallery:[url,url]}).gallery,[url]);
 for(const gallery of [["http://example.org"],[null],Array(6).fill(url)])assert.equal(productExtras({gallery}),null);
 assert.equal(productExtras({ingredients:"x".repeat(501)}),null);
});
test("search includes merchant fragrance notes and scent profile",()=>{
 const rose={name:"Rose",...productExtras({fragranceNotes:"Damask",scentProfile:"Floral"})};
 for(const search of ["damask","FLORAL"])assert.deepEqual(discoverProducts([rose],{search}),[rose]);
});
test("only configured PINs can have estimates, with no ambiguous rows",()=>{
 const pins=["201307"],line="201307,Noida,Uttar Pradesh";
 assert.deepEqual(parseZones(line,pins)[201307],{city:"Noida",state:"Uttar Pradesh"});
 assert.equal(parseZones(line+",2,5",pins)[201307].maxDays,5);
 for(const row of [line+",5,2",line+",1",line+",A,3",line+"\n"+line,"110001,Delhi,Delhi"])assert.equal(parseZones(row,pins),null);
});
test("no dates for missing estimates or unavailable shipping",()=>{
 assert.equal(estimate({available:true}),"");
 assert.equal(estimate({available:false,minDays:1,maxDays:3}),"");
 assert.match(estimate({available:true,minDays:1,maxDays:3}),/Estimated delivery .* – /);
});
test("only explicitly listed coupons are discoverable",()=>{
 const input={code:"ROSE",type:"fixed",value:15,minimumSubtotal:100,maxUses:50,active:true,startsAt:"2026-01-01",expiresAt:"2027-01-01"};
 for(const listed of [undefined,false,"true",true])assert.equal(validateCoupon({...input,listed}).coupon.listed,listed===true);
});
