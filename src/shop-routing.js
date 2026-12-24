const pages=new Set(["home","shop","wishlist","my-orders","account","gallery","about","contact","cart","admin","shipping-policy","return-policy","privacy-policy","track-order"]);

export function productPath(code,pack){
 const path="/product/"+encodeURIComponent(code);
 return pack?path+"?"+new URLSearchParams({pack}):path;
}

export function questionLink(code,pack){
 if(!code)return "#contact";
 const query=new URLSearchParams({product:code});
 if(pack)query.set("pack",pack);
 return "#contact?"+query;
}

export function readRoute({pathname,hash,search=""}){
 // A new hash route must not inherit the previous product's query string.
 const value=hash?hash.slice(1):pathname.slice(1)+search;
 const split=value.indexOf("?");
 const path=split<0?value:value.slice(0,split);
 const query=new URLSearchParams(split<0?"":value.slice(split+1));
 const pack=query.get("pack");
 if(path.startsWith("product/")){
  let code="";
  try{code=decodeURIComponent(path.slice(8))}catch{}
  return {page:"product",code,...(pack?{pack}:{})};
 }
 if(path==="enquiry"||path==="contact"){
  const code=query.get("product");
  return {page:"contact",...(path==="enquiry"||code?{productQuestion:true}:{}),...(code?{code,...(pack?{pack}:{})}:{})};
 }
 return {page:pages.has(path)?path:"home"};
}
