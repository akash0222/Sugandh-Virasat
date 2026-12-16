const day=86400000;
export function measurement(body,now=Date.now()){
 if(!body||Object.keys(body).sort().join(",")!=="band,metric,page")return null;
 const {page,metric,band}=body;
 if(!["home","shop","product"].includes(page)||!["LCP","CLS","INP"].includes(metric)||!["good","needs-improvement","poor"].includes(band))return null;
 const date=new Date(Math.floor(now/day)*day);
 return {id:date.toISOString().slice(0,10)+"-"+page+"-"+metric,band,fields:{page,metric,date,expiresAt:new Date(+date+30*day)}};
}
export function reportPipeline(now=Date.now()){
 return [
  {$match:{date:{$gte:new Date((Math.floor(now/day)-27)*day)}}},
  {$group:{_id:{page:"$page",metric:"$metric"},good:{$sum:"$good"},fair:{$sum:"$needs-improvement"},poor:{$sum:"$poor"}}},
  {$sort:{"_id.page":1,"_id.metric":1}},
  {$project:{_id:0,page:"$_id.page",metric:"$_id.metric",good:1,fair:1,poor:1}}
 ];
}
