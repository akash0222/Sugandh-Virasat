export function getPin(){try{return sessionStorage.getItem("sv_pin")||""}catch{return ""}}
export function keepPin(value){try{sessionStorage.setItem("sv_pin",value)}catch{}}
export function estimate(q){
 if(!q?.available||q.minDays==null||q.maxDays==null)return "";
 const fmt=new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",timeZone:"Asia/Kolkata"});
 const day=n=>fmt.format(Date.now()+n*86400000);
 return "Estimated delivery "+day(q.minDays)+(q.minDays===q.maxDays?"":" – "+day(q.maxDays));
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

export function deliveryTiming(quote){
 if(!quote?.available)return "";
 return estimate(quote)||"Delivery date unavailable for this PIN. Contact us for timing.";
}
