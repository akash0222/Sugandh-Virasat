const escaped=value=>String(value||"").replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
export function customerDirectoryQuery({search="",page=1,pageSize=25}={}){
 const p=Number(page),limit=Number(pageSize);
 if(!Number.isInteger(p)||p<1||p>10000||!Number.isInteger(limit)||limit<1||limit>100)return {error:"Invalid page or page size"};
 const term=String(search||"").trim();
 if(term.length>80)return {error:"Search must be 80 characters or fewer"};
 const match={phone:{$type:"string",$ne:""}};
 if(term)match.$or=[{phone:{$regex:escaped(term),$options:"i"}},{name:{$regex:escaped(term),$options:"i"}}];
 return {pipeline:[
  {$match:match},
  {$sort:{createdAt:-1,_id:-1}},
  {$group:{_id:"$phone",name:{$first:"$name"},lastOrderAt:{$first:"$createdAt"},orderCount:{$sum:1}}},
  {$facet:{rows:[{$sort:{lastOrderAt:-1,_id:1}},{$skip:(p-1)*limit},{$limit:limit}],counts:[{$count:"total"}]}}
 ],page:p,pageSize:limit};
}
