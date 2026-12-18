const stages=["opened","eligible","submitted","confirmed"];
const day=86400000;
export function installStats(app,database,auth,ownerOnly){
 let minute=0,count=0;
 app.post("/api/checkout-stats",async(req,res)=>{
  const stage=req.body?.stage;
  if(!stages.includes(stage)||Object.keys(req.body).length!==1)return res.sendStatus(400);
  const now=Date.now(),current=Math.floor(now/60000);
  if(current!==minute){minute=current;count=0}
  if(++count>600)return res.sendStatus(429);
  const db=await database(),date=new Date(Math.floor(now/day)*day);
  await db.collection("checkout_counts").updateOne({_id:date},{
   $setOnInsert:{expiresAt:new Date(+date+30*day)},$inc:{[stage]:1}
  },{upsert:true});
  res.status(204).end();
 });
 app.get("/api/admin/checkout-stats",auth,ownerOnly,async(req,res)=>{
  const db=await database(),since=new Date((Math.floor(Date.now()/day)-27)*day);
  const days=await db.collection("checkout_counts").find({_id:{$gte:since}}).toArray();
  res.json(Object.fromEntries(stages.map(stage=>[stage,days.reduce((n,d)=>n+(d[stage]||0),0)])));
 });
}
