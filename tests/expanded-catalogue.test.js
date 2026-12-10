import test from "node:test";
import assert from "node:assert/strict";
import {additionalFragrances,seedExpandedCatalogue,EXPANDED_CATALOGUE_MIGRATION} from "../api/expanded-catalogue.js";

function memoryDb(initial=[]){
 const products=initial.map(p=>({...p})),migrations=new Map();
 return {products,migrations,collection(name){
  if(name==="catalogue_migrations")return {
   findOne:async({ _id })=>migrations.get(_id)||null,
   updateOne:async({ _id },update)=>{if(!migrations.has(_id))migrations.set(_id,update.$setOnInsert)}
  };
  if(name==="products")return {
   findOne:async(query)=>products.find(p=>query.$or.some(candidate=>Object.entries(candidate).every(([key,v])=>p[key]===v)))||null,
   insertOne:async(p)=>{if(products.some(x=>x.code===p.code)){const error=Error("Duplicate");error.code=11000;throw error}products.push({...p})}
  };
  throw Error("Unexpected collection");
 }};
}
test("expansion contains ten distinct, priced-free concepts with permitted metadata",()=>{
 assert.equal(additionalFragrances.length,10);
 assert.equal(new Set(additionalFragrances.map(p=>p.code)).size,10);
 assert.equal(new Set(additionalFragrances.map(p=>p.name)).size,10);
 assert.deepEqual(additionalFragrances.map(p=>p.code),Array.from({length:10},(_,i)=>"SV-"+String(i+11).padStart(3,"0")));
 assert(additionalFragrances.every(p=>["Floral","Earthy","Woody","Musk","Spiced"].includes(p.category)&&p.description&&!Object.keys(p).some(k=>/price|cost|amount/i.test(k))));
});
test("expansion keeps existing product data untouched and adds only missing concepts",async()=>{
 const old={code:"SV-011",name:"Raat Ki Rani",description:"Admin-customized",active:false,featured:true,sizes:["6 ml"]};
 const db=memoryDb([old,{code:"SV-001",name:"Gulab-e-Shahi",active:true}]);
 const r=await seedExpandedCatalogue(db);
 assert.equal(r.added,9);
 assert.equal(db.products.length,11);
 assert.deepEqual(db.products[0],old);
 assert(db.products.slice(2).every(p=>p.active===true&&p.featured===false&&p.imageUrl===""&&p.sizes.length===3));
 assert(db.migrations.has(EXPANDED_CATALOGUE_MIGRATION));
});
test("migration runs only once, even after an admin deletes a seeded product",async()=>{
 const db=memoryDb();
 assert.equal((await seedExpandedCatalogue(db)).added,10);
 db.products.pop();
 assert.deepEqual(await seedExpandedCatalogue(db),{alreadyApplied:true,added:0});
 assert.equal(db.products.length,9);
});
test("name match blocks duplicate creation even with a different product code",async()=>{
 const db=memoryDb([{code:"CUSTOM-RANI",name:"Raat Ki Rani",active:true}]);
 assert.equal((await seedExpandedCatalogue(db)).added,9);
 assert.equal(db.products.filter(x=>x.name==="Raat Ki Rani").length,1);
});
