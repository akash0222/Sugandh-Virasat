export function productNotes(product){
 const description=product.description||"";
 if(!/product listing\..*to be confirmed by the merchant\.?$/i.test(description))return description;
 return product.name+" is offered in "+product.sizes.join(", ")+". Contact us for ingredients and packaging details.";
}
export function addSelection(list,product,size){
 if(list.length>=20||list.some(item=>item.code===product.code&&item.size===size))return list;
 return [...list,{code:product.code,name:product.name,size}];
}
