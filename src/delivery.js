export function getPin(){try{return sessionStorage.getItem("sv_pin")||""}catch{return ""}}
export function keepPin(value){try{sessionStorage.setItem("sv_pin",value)}catch{}}
export function estimate(q,now=Date.now()){
 if(!q?.available||![q.minDays,q.maxDays].every(n=>Number.isInteger(n)&&n>=0&&n<=99)||q.maxDays<q.minDays)return "";
 const zone="Asia/Kolkata";
 const year=new Intl.DateTimeFormat("en-IN",{year:"numeric",timeZone:zone});
 const end=now+q.maxDays*86400000;
 const fmt=new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",timeZone:zone,
  ...(year.format(now)!==year.format(end)?{year:"numeric"}:{})});
 const start=fmt.format(now+q.minDays*86400000);
 return "Estimated delivery "+start+(q.minDays===q.maxDays?"":" – "+fmt.format(end));
}
export function readDraft(){
 const empty={name:"",phone:"",address:"",city:"",state:"",notes:"",website:""};
 try{
  const draft=JSON.parse(sessionStorage.getItem("sv_delivery")||"null");
  if(draft?.until>Date.now())for(const k of Object.keys(empty))if(k!=="website"&&typeof draft[k]==="string")empty[k]=draft[k];
  if(draft?.pincode!==getPin())empty.city=empty.state="";
 }catch{}
 return {...empty,pincode:getPin()};
}
export function saveDraft(form){
 try{sessionStorage.setItem("sv_delivery",JSON.stringify({...form,website:"",until:Date.now()+1800000}))}catch{}
}
export function clearDraft(){try{sessionStorage.removeItem("sv_delivery")}catch{}}

// Quote the store's published guidance verbatim. Business days after dispatch
// must never be converted to a calendar promise measured from today.
export function policyTiming(policy){
 if(typeof policy!=="string")return "";
 const lines=policy.split(/\r?\n/).map(s=>s.trim().replace(/^[-•*]\s*/,""));
 return lines.filter(line=>line.length<=180&&/^(?:order processing|processing time|estimated delivery|delivery time)\b/i.test(line)&&/\d.*\bdays?\b/i.test(line)).slice(0,2).join(" ");
}

export function deliveryTiming(quote,policy){
 if(!quote?.available)return "";
 const range=estimate(quote);
 if(range)return range;
 const general=policyTiming(policy);
 return general?"General shipping guidance. "+general:"Delivery date unavailable for this PIN. Contact us for an estimate before ordering.";
}


// Admin fields may be strings while being edited; never coerce blanks to zero days.
export function configuredDeliveryWindow(min,max){
 if(![min,max].every(value=>/^[0-9]{1,2}$/.test(String(value??""))))return null;
 const minDays=Number(min),maxDays=Number(max);
 return minDays<=maxDays?{minDays,maxDays}:null;
}
