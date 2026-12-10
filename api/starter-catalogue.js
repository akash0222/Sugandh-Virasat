// One-time idempotent starter-catalogue migration.
// Existing products, including inactive ones, are never overwritten or reactivated.
export const starterFragrances=[
 {code:"SV-001",name:"Gulab-e-Shahi",category:"Floral",description:"A royal rose-inspired floral fragrance with a soft, romantic character.",featured:false},
 {code:"SV-002",name:"Mogra Mehfil",category:"Floral",description:"Delicate mogra blossoms inspire this fresh and expressive floral fragrance.",featured:true},
 {code:"SV-003",name:"Mitti Ki Khushboo",category:"Earthy",description:"Inspired by the comforting earthy aroma that follows the first monsoon rain.",featured:true},
 {code:"SV-004",name:"Khus-e-Bahar",category:"Earthy",description:"A cool, green, vetiver-inspired fragrance with a grounded, refreshing character.",featured:false},
 {code:"SV-005",name:"Chandan Amrit",category:"Woody",description:"Warm, creamy sandalwood-inspired notes for a calm, comforting fragrance.",featured:false},
 {code:"SV-006",name:"Oud-e-Sultan",category:"Woody",description:"Rich, deep oud-inspired woods with a bold and distinctive aromatic profile.",featured:true},
 {code:"SV-007",name:"Musk Safed",category:"Musk",description:"Soft, clean and powdery musk-inspired notes with an understated elegance.",featured:false},
 {code:"SV-008",name:"Shahi Shamama",category:"Spiced",description:"A traditional-style aromatic composition inspired by warming spices and herbs.",featured:true},
 {code:"SV-009",name:"Kesar Mahal",category:"Spiced",description:"Saffron-inspired aromatic warmth with a rich, welcoming fragrance character.",featured:false},
 {code:"SV-010",name:"Kewra Noor",category:"Floral",description:"A sweet, luminous kewra-inspired floral fragrance with a refreshing character.",featured:false}
];

export const STARTER_CATALOGUE_MIGRATION="starter-heritage-fragrances-v1";

export async function seedStarterCatalogue(db,{now=new Date()}={}){
 const migrations=db.collection("catalogue_migrations");
 if(await migrations.findOne({_id:STARTER_CATALOGUE_MIGRATION}))return {alreadyApplied:true,added:0};
 const products=db.collection("products");
 let added=0;
 for(const fragrance of starterFragrances){
  // Preserve any record the admin previously created, even if its code differs.
  const existing=await products.findOne({$or:[{code:fragrance.code},{name:fragrance.name}]});
  if(existing)continue;
  const record={
   ...fragrance,imageUrl:"",sizes:["3 ml","6 ml","12 ml"],active:true,
   source:"starter-heritage-fragrances-v1",createdAt:now,updatedAt:now
  };
  try{await products.insertOne(record);added++}
  catch(error){if(error?.code!==11000)throw error} // Competing startup inserted this code first.
 }
 // Store the marker only after every item was checked, so a partial failure can retry.
 await migrations.updateOne({_id:STARTER_CATALOGUE_MIGRATION},{$setOnInsert:{appliedAt:now}},{upsert:true});
 return {alreadyApplied:false,added};
}
