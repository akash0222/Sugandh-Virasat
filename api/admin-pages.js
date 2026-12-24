// The existing authenticated list routes opt in with ?page=1. Legacy clients keep their original response.
export function pageOptions(req,kind){
 const {page,limit="25",status="All",type="All",from="",to=""}=req.query;
 const values=[page,limit,status,type,from,to];
 if(values.some(v=>typeof v!=="string")||!(/^[1-9]\d{0,6}$/.test(page))||!["25","50","100"].includes(limit))return null;
 if(status.length>40||type.length>40)return null;
 let search;
 try{search=decodeURIComponent(req.get("X-Store-Search")||"").trim()}catch{return null}
 if(search.length>120)return null;
 const match={};
 if(status!=="All"){
  if(kind==="orders"&&status==="Cancellation requests")match["cancellation.status"]="Requested";
  else match.status=status;
 }
 if(type!=="All"&&kind==="enquiries")match.type=type;
 for(const date of [from,to])if(date){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
 }
 if(from&&to&&from>to)return null;
 if(from||to){
  const range={};
  if(from)range.$gte=new Date(from+"T00:00:00+05:30");
  if(to)range.$lt=new Date(Date.parse(to+"T00:00:00+05:30")+86400000);
  match.createdAt=range;
 }
 if(search){
  const literal=search.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const fields=kind==="orders"?["name","phone","items.name","items.code"]:["name","phone","email","message","type","items.name","items.code"];
  match.$or=fields.map(key=>({[key]:{$regex:literal,$options:"i"}}));
  if(kind==="orders")match.$or.push({$expr:{$regexMatch:{input:{$toString:"$_id"},regex:literal,options:"i"}}});
 }
 return {page:Number(page),limit:Number(limit),match};
}

export async function adminPage(db,req,res,kind){
 const options=pageOptions(req,kind);
 if(!options)return res.status(400).json({error:"Invalid page, search or date range."});
 const {page,limit,match}=options;
 const orders=kind==="orders",products=kind==="products";
 const sort=products?{code:1,_id:1}:orders?{pendingCancellation:-1,createdAt:-1,_id:-1}:{createdAt:-1,_id:-1};
 const steps=[{$match:match}];
 if(orders)steps.push({$set:{pendingCancellation:{$cond:[{$eq:["$cancellation.status","Requested"]},1,0]}}});
 steps.push({$sort:sort},{$skip:(page-1)*limit},{$limit:limit});
 if(orders)steps.push({$unset:"pendingCancellation"});
 const facets={items:steps,count:[{$match:match},{$count:"total"}]};
 if(!products)facets.statuses=[{$group:{_id:"$status",count:{$sum:1}}}];
 const [data]=await db.collection(kind).aggregate([{$facet:facets}]).toArray();
 const counts=Object.fromEntries((data.statuses||[]).map(x=>[x._id,x.count]));
 const items=data.items.map(({_id,...item})=>({...item,id:String(_id)}));
 return res.json({items,total:data.count[0]?.total||0,counts,page,limit});
}
