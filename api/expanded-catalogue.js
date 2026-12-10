// One-time catalogue expansion. These are editable fragrance *concepts*, not claims of stock.
// Never modify existing admin products and never recreate products after admin deletion.
export const additionalFragrances=[
 {code:"SV-011",name:"Raat Ki Rani",category:"Floral",description:"Inspired by the intoxicating floral character of night-blooming jasmine.",featured:false},
 {code:"SV-012",name:"Bela-e-Noor",category:"Floral",description:"A luminous, gentle bela blossom-inspired floral fragrance concept.",featured:false},
 {code:"SV-013",name:"Nargis Nazakat",category:"Floral",description:"A graceful nargis-inspired fragrance concept with a soft floral impression.",featured:false},
 {code:"SV-014",name:"Hina-e-Kannauj",category:"Earthy",description:"A traditional henna-inspired aromatic concept with green and earthy warmth.",featured:false},
 {code:"SV-015",name:"Baarish-e-Sahar",category:"Earthy",description:"An early-morning rain-inspired concept evoking cool earth and fresh air.",featured:false},
 {code:"SV-016",name:"Amber-e-Shahi",category:"Woody",description:"A rich amber-inspired fragrance concept with warm resinous and woody character.",featured:false},
 {code:"SV-017",name:"Oud Gulzar",category:"Woody",description:"A luxurious concept pairing oud-inspired depth with a floral garden impression.",featured:false},
 {code:"SV-018",name:"Kasturi Noor",category:"Musk",description:"An elegant, soft musk-inspired fragrance concept with a smooth comforting finish.",featured:false},
 {code:"SV-019",name:"Ilaichi Mehfil",category:"Spiced",description:"A cardamom-inspired aromatic concept with inviting spice and gentle sweetness.",featured:false},
 {code:"SV-020",name:"Zafran-e-Khas",category:"Spiced",description:"A regal saffron-inspired fragrance concept with a warm, expressive character.",featured:false}
];
export const EXPANDED_CATALOGUE_MIGRATION="heritage-fragrances-11-to-20-v1";

export async function seedExpandedCatalogue(db,{now=new Date()}={}){
 const migrations=db.collection("catalogue_migrations");
 if(await migrations.findOne({_id:EXPANDED_CATALOGUE_MIGRATION}))return {alreadyApplied:true,added:0};
 const products=db.collection("products");
 let added=0;
 for(const fragrance of additionalFragrances){
  if(await products.findOne({$or:[{code:fragrance.code},{name:fragrance.name}]}))continue;
  try{
   await products.insertOne({...fragrance,imageUrl:"",sizes:["3 ml","6 ml","12 ml"],active:true,source:EXPANDED_CATALOGUE_MIGRATION,createdAt:now,updatedAt:now});
   added++;
  }catch(error){if(error?.code!==11000)throw error}
 }
 await migrations.updateOne({_id:EXPANDED_CATALOGUE_MIGRATION},{$setOnInsert:{appliedAt:now}},{upsert:true});
 return {alreadyApplied:false,added};
}
