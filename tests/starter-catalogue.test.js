import test from "node:test";
import assert from "node:assert/strict";
import {seedStarterCatalogue,starterFragrances,STARTER_CATALOGUE_MIGRATION} from "../api/starter-catalogue.js";

function memoryDb(initial=[]){
 const products=initial.map(x=>({...x}));
 const migrations=new Map();
 return {
  products,migrations,
  collection(name){
   if(name==="catalogue_migrations")return {
    findOne:async({ _id })=>migrations.get(_id)||null,
    updateOne:async({ _id },update)=>{if(!migrations.has(_id))migrations.set(_id,update.$setOnInsert);return {acknowledged:true}}
   };
   if(name==="products")return {
    findOne:async(query)=>products.find(p=>query.$or.some(x=>Object.entries(x).every(([key,v])=>p[key]===v)))||null,
    insertOne:async(doc)=>{if(products.some(p=>p.code===doc.code)){const error=new Error("duplicate");error.code=11000;throw error}products.push({...doc});return {acknowledged:true}}
   };
   throw Error("unexpected collection "+name);
  }
 };
}

test("starter catalogue has ten unique price-free fragrance products",()=>{
 assert.equal(starterFragrances.length,10);
 assert.equal(new Set(starterFragrances.map(x=>x.code)).size,10);
 assert.equal(new Set(starterFragrances.map(x=>x.name)).size,10);
 assert(starterFragrances.every(x=>!Object.keys(x).some(key=>/price|cost|amount/i.test(key))));
});
test("migration preserves existing admin products and creates only missing fragrances",async()=>{
 const existing={code:"SV-001",name:"Gulab-e-Shahi",active:false,featured:false,description:"Owner description"};
 const db=memoryDb([existing]);
 const result=await seedStarterCatalogue(db,{now:new Date("2026-12-10T00:00:00Z")});
 assert.equal(result.added,9);
 assert.equal(db.products.length,10);
 assert.deepEqual(db.products[0],existing);
 assert(db.products.slice(1).every(p=>p.active&&p.imageUrl===""&&p.sizes.join(",")==="3 ml,6 ml,12 ml"));
 assert(db.migrations.has(STARTER_CATALOGUE_MIGRATION));
});
test("migration is one-time and does not re-add admin-deleted entries",async()=>{
 const db=memoryDb();
 assert.equal((await seedStarterCatalogue(db)).added,10);
 db.products.pop();
 assert.deepEqual(await seedStarterCatalogue(db),{alreadyApplied:true,added:0});
 assert.equal(db.products.length,9);
});
test("migration avoids duplicating products with a matching name and different code",async()=>{
 const db=memoryDb([{code:"CUSTOM-1",name:"Mogra Mehfil",active:true}]);
 assert.equal((await seedStarterCatalogue(db)).added,9);
 assert.equal(db.products.filter(p=>p.name==="Mogra Mehfil").length,1);
});
