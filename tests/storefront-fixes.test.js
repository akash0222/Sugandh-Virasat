import test from "node:test";
import assert from "node:assert/strict";
import {validateCommerce,defaultCommerce} from "../api/commerce.js";
import {addSelection,productNotes} from "../src/storefront.js";

test("draft policy text cannot be published",()=>{
 const data=defaultCommerce();
 data.policies.returns=" testiing ";
 assert.match(validateCommerce(data).error,/draft returns/);
 data.policies.returns="Contact support to request a return.";
 assert.ok(validateCommerce(data).settings);
});
test("enquiries distinguish sizes, prevent duplicates and respect the 20 item limit",()=>{
 const product={code:"SV-001",name:"Rose"};
 const items=addSelection([],product,"3 ml");
 assert.equal(addSelection(items,product,"3 ml"),items);
 assert.equal(addSelection(items,product,"6 ml").length,2);
 const full=Array(20).fill(items[0]);
 assert.equal(addSelection(full,product,"6 ml"),full);
});
test("only unfinished seed descriptions are replaced",()=>{
 const product={name:"Incense",sizes:["20 sticks"],description:"Incense product listing. Details to be confirmed by the merchant."};
 assert.match(productNotes(product),/20 sticks/);
 assert.equal(productNotes({...product,description:"Rose fragrance."}),"Rose fragrance.");
});
