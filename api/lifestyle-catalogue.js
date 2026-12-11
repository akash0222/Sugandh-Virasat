// Idempotent draft catalogue expansion. No invented prices, pack weights or stock.
// Merchant must confirm listings, upload actual photos, price and enable inventory.
export const LIFESTYLE_CATALOGUE_MIGRATION="rosewater-incense-catalogue-v1";
export const lifestyleProducts=[
 {code:"SV-RW-001",name:"Gulab Jal — Rose Water",category:"Rose Water",sizes:["100 ml","200 ml"],description:"Rose water product listing. Ingredients, intended use and packaging details to be confirmed by the merchant."},
 {code:"SV-DB-001",name:"Dhoop Batti — Classic",category:"Dhoop Batti",sizes:["20 sticks","40 sticks"],description:"Traditional dhoop batti product listing. Fragrance, composition and pack details to be confirmed by the merchant."},
 {code:"SV-AG-001",name:"Agarbatti — Rose",category:"Agarbatti",sizes:["20 sticks","40 sticks"],description:"Rose fragrance agarbatti product listing. Fragrance, ingredients and packaging details to be confirmed by the merchant."},
 {code:"SV-AG-002",name:"Agarbatti — Sandalwood",category:"Agarbatti",sizes:["20 sticks","40 sticks"],description:"Sandalwood fragrance agarbatti product listing. Fragrance, ingredients and packaging details to be confirmed by the merchant."}
];
export async function seedLifestyleCatalogue(db,{now=new Date()}={}){
 const migrations=db.collection("catalogue_migrations");
 if(await migrations.findOne({_id:LIFESTYLE_CATALOGUE_MIGRATION}))return {alreadyApplied:true,added:0};
 let added=0;
 for(const product of lifestyleProducts){
  if(await db.collection("products").findOne({$or:[{code:product.code},{name:product.name}]}))continue;
  try{await db.collection("products").insertOne({...product,active:true,featured:false,showPrice:false,prices:{},trackInventory:false,stock:{},imageUrl:"",source:LIFESTYLE_CATALOGUE_MIGRATION,createdAt:now,updatedAt:now});added++}
  catch(e){if(e?.code!==11000)throw e}
 }
 await migrations.updateOne({_id:LIFESTYLE_CATALOGUE_MIGRATION},{$setOnInsert:{appliedAt:now}},{upsert:true});
 return {alreadyApplied:false,added};
}
