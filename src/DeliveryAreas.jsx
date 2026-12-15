import React,{useState} from "react";
import {parseZones} from "../api/merchandising.js";
import {estimate} from "./delivery.js";

export default function DeliveryAreas({pinText,text="",update}){
 const pins=[...new Set(pinText.split(/[\s,;]+/).filter(pin=>/^[1-9]\d{5}$/.test(pin)))];
 const [selected,select]=useState("");
 const zones=parseZones(text,pins);
 if(!zones)return <p className="wide" role="alert">Check the rows above for invalid day ranges, duplicate PINs or removed service areas.</p>;
 if(!pins.length)return <p className="wide">Enter a serviceable PIN to configure delivery estimates.</p>;
 const missing=pins.filter(pin=>zones[pin]?.minDays==null);
 const pin=pins.includes(selected)?selected:missing[0]||pins[0];
 return <fieldset className="wide sv-zone">
  <legend>Delivery area editor</legend>
  <p role="status">{pins.length-missing.length} of {pins.length} PINs have delivery estimates.</p>
  <label>Service area<select value={pin} onChange={e=>{if(!e.target.form.querySelector('[data-zone-dirty="yes"]')||window.confirm("Discard unapplied area edits?"))select(e.target.value)}}>
   {pins.map(id=><option key={id} value={id}>{id} · {zones[id]?.city||"Location missing"}{zones[id]?.minDays==null?" · No estimate":""}</option>)}
  </select></label>
  <AreaFields key={pin+":"+text} zone={zones[pin]} apply={fields=>{
   const lines=text.split(/\r?\n/).filter(l=>l.trim()&&l.split(",")[0].trim()!==pin);
   if(fields)lines.push([pin,...fields].join(","));
   select(pin);update(lines.join("\n"));
  }}/>
  <small>Apply each edited PIN, then save store configuration below to publish. Removing details keeps the PIN serviceable.</small>
 </fieldset>;
}
function AreaFields({zone,apply}){
 const initial=[zone?.city||"",zone?.state||"",String(zone?.minDays??""),String(zone?.maxDays??"")];
 const [fields,set]=useState(initial);
 const dirty=fields.some((v,i)=>v!==initial[i]);
 const [city,state,min,max]=fields.map(v=>v.trim());
 const valid=city&&state&&!/[,\r\n]/.test(city+state)&&((!min&&!max)||(/^\d{1,2}$/.test(min)&&/^\d{1,2}$/.test(max)&&+min<=+max));
 return <>
  {dirty&&<p role="status">Apply these edits before saving or changing areas. <button type="button" className="sv-secondary" onClick={()=>set(initial)}>Discard edits</button></p>}
  {["City","State","Minimum calendar days","Maximum calendar days"].map((label,i)=>
   <label key={label}>{label}<input data-zone-dirty={dirty?"yes":"no"} value={fields[i]} maxLength={i<2?80:2} inputMode={i<2?"text":"numeric"}
    onChange={e=>set(fields.map((v,j)=>i===j?e.target.value:v))}/></label>)}
  <p>{valid?(min?estimate({available:true,minDays:+min,maxDays:+max}):"City and state only. No dates will be shown."):"Enter city and state without commas. Leave both days blank or enter a range from 0 to 99."}</p>
  <button type="button" className="sv-secondary" disabled={!valid} onClick={()=>apply(min?[city,state,min,max]:[city,state])}>Apply PIN details</button>
  {zone&&<button type="button" className="sv-secondary" onClick={()=>apply(null)}>Remove details</button>}
 </>;
}
