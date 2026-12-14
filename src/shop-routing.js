const pages=new Set(["home","shop","wishlist","my-orders","account","gallery","about","contact","enquiry","cart","admin","shipping-policy","return-policy","privacy-policy","track-order"]);
export const productPath=code=>"/product/"+encodeURIComponent(code);
export function readRoute({pathname,hash}){
 const value=hash?hash.slice(1):pathname.slice(1);
 if(value.startsWith("product/")){
  let code="";
  try{code=decodeURIComponent(value.slice(8))}catch{}
  return {page:"product",code};
 }
 return {page:pages.has(value)?value:"home"};
}
