import React,{useEffect,useState} from "react";

export async function firstPage(api,url){
 const products=url.endsWith("/products");
 const limit=products?100:25;
 const data=await api(url+"?page=1&limit="+limit);
 if(!Array.isArray(data.items))throw Error("Incomplete list returned. Try again.");
 // Inventory review and bulk editing need the complete catalogue, including hidden packs.
 if(products&&data.total>limit){
  const ids=new Set(data.items.map(p=>p.id));
  for(let page=2;data.items.length<data.total;page++){
   const next=await api(url+"?page="+page+"&limit="+limit);
   if(!next.items?.length||next.total!==data.total)throw Error("Catalogue changed. Refresh to retry.");
   for(const item of next.items){
    if(ids.has(item.id))throw Error("Catalogue changed. Refresh to retry.");
    ids.add(item.id);
    data.items.push(item);
   }
  }
 }
 return data;
}

export function usePages({rows,source,kind,api,filters,active=true}){
 const [dates,setDates]=useState({from:"",to:""});
 const [position,setPosition]=useState({key:"",number:1});
 const [limit,setLimit]=useState(25);
 const [response,setResponse]=useState(null);
 const [retry,setRetry]=useState(0);
 const {from,to}=dates;
 const {query="",status="All",type="All"}=filters;
 const key=JSON.stringify([filters,dates,limit]);
 const page=key===position.key?position.number:1;
 useEffect(()=>{setPosition({key,number:1})},[key]);
 const invalid=from&&to&&from>to;
 const remote=source?.total>source?.items?.length;
 const first=page===1&&limit===25&&!query.trim()&&status==="All"&&type==="All"&&!from&&!to;
 const fetchPage=remote&&!first&&active&&!invalid;
 const requestKey=JSON.stringify([key,page,retry]);
 const go=number=>setPosition({key,number});
 useEffect(()=>{
  if(!fetchPage)return;
  let live=true;
  const timer=setTimeout(async()=>{
   try{
    const params=new URLSearchParams({page,limit,status,type,from,to});
    const data=await api("/api/admin/"+kind+"?"+params,{headers:{"X-Store-Search":encodeURIComponent(query.trim())}});
    if(!live)return;
    if(!Array.isArray(data.items)||!Number.isSafeInteger(data.total)||data.page!==page)throw Error("Incomplete list returned. Try again.");
    const last=Math.max(1,Math.ceil(data.total/limit));
    if(page>last){go(last);return}
    setResponse({source,requestKey,data});
   }catch(error){if(live)setResponse({source,requestKey,error:error.message})}
  },query?220:0);
  return ()=>{live=false;clearTimeout(timer)};
 },[source,requestKey,fetchPage]);
 const result=response&&response.source===source&&response.requestKey===requestKey?response:null;
 const error=invalid?"End date must be on or after the start date.":fetchPage&&result?.error;
 const loading=fetchPage&&!result;
 const data=first?source:result?.data;
 const local=from||to?rows.filter(row=>{
  const time=Date.parse(row.createdAt);
  return (!from||time>=Date.parse(from+"T00:00:00+05:30"))&&(!to||time<Date.parse(to+"T00:00:00+05:30")+86400000);
 }):rows;
 const total=remote?data?.total||0:local.length;
 const last=Math.max(1,Math.ceil(total/limit));
 const current=Math.min(page,last);
 const start=(current-1)*limit;
 const items=loading||error?[]:remote?data?.items||[]:local.slice(start,start+limit);
 const controls=<div className="sv-record-controls">
  {kind!=="products"&&<><label>From (IST)<input type="date" value={from} onChange={e=>setDates({...dates,from:e.target.value})}/></label>
  <label>To (IST)<input type="date" value={to} onChange={e=>setDates({...dates,to:e.target.value})}/></label>
  {(from||to)&&<button type="button" onClick={()=>setDates({from:"",to:""})}>Clear dates</button>}</>}
  <label>Rows per page<select value={limit} onChange={e=>setLimit(Number(e.target.value))}>{[25,50,100].map(n=><option key={n}>{n}</option>)}</select></label>
  {error?<span role="alert">{error} {!invalid&&<button type="button" onClick={()=>setRetry(n=>n+1)}>Retry</button>}</span>:<span role="status">{loading?"Loading…":(total?start+1:0)+"–"+(start+items.length)+" of "+total+" "+kind}</span>}
  <button type="button" disabled={loading||!!error||current<=1} onClick={()=>go(current-1)}>Previous</button>
  <button type="button" disabled={loading||!!error||current>=last} onClick={()=>go(current+1)}>Next</button>
 </div>;
 return {controls,items,empty:!loading&&!error&&!total};
}
