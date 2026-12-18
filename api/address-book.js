const limits={label:32,name:100,phone:24,address:300,city:100,state:100,pincode:6};
export function parseBook(body){
 if(!Number.isSafeInteger(body?.revision)||body.revision<0||!Array.isArray(body.items)||body.items.length>10)return null;
 const seen=new Set(),items=[];
 for(const raw of body.items){
  const row={};
  for(const [key,max] of Object.entries(limits)){
   const value=raw?.[key];
   if(typeof value!=="string"||value.trim().length<(key==="address"?10:key==="label"?1:2)||value.trim().length>max)return null;
   row[key]=value.trim();
  }
  row.phone=row.phone.replace(/[\s()-]/g,"");
  const key=row.label.toLowerCase();
  if(!/^\+?\d{10,15}$/.test(row.phone)||!/^[1-9]\d{5}$/.test(row.pincode)||seen.has(key))return null;
  seen.add(key);
  items.push(row);
 }
 return {items,revision:body.revision};
}

// Entry zero is the default. Keep a revision even for an empty book so stale tabs cannot restore removed addresses.
export function installAddresses(app,customerAuth,database){
 const path="/api/customer/addresses";
 app.get(path,customerAuth,async(req,res)=>{
  const db=await database();
  const book=await db.collection("customer_addresses").findOne({_id:req.customerEmail},{projection:{_id:0,items:1,revision:1}});
  res.json(book||{items:[],revision:0});
 });
 app.put(path,customerAuth,async(req,res)=>{
  const book=parseBook(req.body);
  if(!book)return res.status(400).json({error:"Check the address fields, phone, PIN and unique address labels."});
  if(req.body.email!==req.customerEmail)return res.status(403).json({error:"Your account changed. Reload this page."});
  const db=await database();
  try{
   const result=await db.collection("customer_addresses").updateOne(
    {_id:req.customerEmail,revision:book.revision},
    {$set:{items:book.items},$inc:{revision:1}},{upsert:book.revision===0});
   if(result.matchedCount||result.upsertedCount)return res.json({items:book.items,revision:book.revision+1});
  }catch(e){if(e.code!==11000)throw e}
  res.status(409).json({error:"Your saved addresses changed. Reload to see the latest list before editing."});
 });
}
