import {matchingListing} from "./catalogue-media.js";
export function productNotes(product){
 const description=product.description||"";
 if(!/product listing\..*to be confirmed by the merchant\.?$/i.test(description))return description;
 const label=matchingListing(product);
 if(label&&product.sizes?.length){
  const packs=new Intl.ListFormat("en-IN",{type:"disjunction"}).format(product.sizes);
  if(product.category==="Agarbatti"&&product.sizes.every(size=>/^\d+ sticks$/.test(size))){
   const counts=new Intl.ListFormat("en-IN",{type:"disjunction"}).format(product.sizes.map(size=>size.split(" ")[0]));
   return label+" in packs of "+counts+".";
  }
  if(product.category==="Rose Water")return label+" in "+packs+". Check the label for ingredients and intended use.";
  return label+". Pack options include "+packs+".";
 }
 return product.name+" is offered in "+product.sizes.join(", ")+". Contact us for ingredients and packaging details.";
}
export function addSelection(list,product,size){
 if(list.length>=20||list.some(item=>item.code===product.code&&item.size===size))return list;
 return [...list,{code:product.code,name:product.name,size}];
}

export function supportContacts(profile){
 const phone=profile?.supportPhone?.trim()||"+91 9956191939";
 const digits=phone.replace(/\D/g,"");
 const number=digits.length===10&&!phone.startsWith("+")?"91"+digits:digits;
 const email=profile?.supportEmail?.trim()||"abhsingh76@gmail.com";
 return {phone,email,tel:"tel:+"+number,wa:text=>"https://wa.me/"+number+"?text="+encodeURIComponent(text)};
}
