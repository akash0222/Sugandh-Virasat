import {matchingListing} from "./catalogue-media.js";
import {inspiration} from "./scent-inspiration.js";

// Only use editorial copy for unchanged listings with no merchant scent notes.
const introductions=new Map([
 ["SV-001", "Picture a courtyard filled with roses in full bloom. Gulab-e-Shahi puts the rose at the heart of an elegant floral scent."],
 ["SV-002", "Think of a freshly strung garland of mogra. This floral scent captures the freshness of the blossoms and their distinctive perfume."],
 ["SV-003", "The first drops of monsoon rain hit dry ground. Mitti Ki Khushboo recalls that familiar moment when the scent of earth rises into the air."],
 ["SV-004", "Khus-e-Bahar takes its cue from vetiver. Its cool green character offers a fresh take on earthy fragrances."],
 ["SV-005", "Imagine the smooth warmth of sandalwood. Chandan Amrit brings a creamy softness to the woody scent family."],
 ["SV-006", "Oud-e-Sultan explores the darker side of woody scents. Choose it if you enjoy the bold, deep character of oud."],
 ["SV-007", "Musk Safed recalls the clean scent of freshly folded linen. Its powdery softness makes it a subtle choice."],
 ["SV-008", "Shahi Shamama evokes a box of fragrant spices opened on a cool evening. A warm choice for anyone drawn to traditional aromatic blends."],
 ["SV-009", "Kesar Mahal brings to mind the warmth of saffron threads. Its inviting spice is the focus of this scent."],
 ["SV-010", "Kewra Noor captures the bright sweetness of kewra flowers. Try it if you like a fresh floral scent with a distinctly sweet edge."],
 ["SV-011", "Think of jasmine blooming after sunset. Raat Ki Rani evokes the heady scent of flowers filling the night air."],
 ["SV-012", "Bela-e-Noor takes inspiration from delicate bela blossoms. A gentle choice for those who prefer lighter floral scents."],
 ["SV-013", "Nargis Nazakat evokes the soft perfume of narcissus flowers. Its understated floral character suits a taste for delicate scents."],
 ["SV-014", "Hina-e-Kannauj recalls the green scent of freshly mixed henna. Earthy warmth gives the fragrance its depth."],
 ["SV-015", "Baarish-e-Sahar evokes a walk just after rain at dawn. Cool earth and fresh morning air share the spotlight."],
 ["SV-016", "Amber-e-Shahi draws on the warmth of amber. Its resinous character gives this woody scent a sense of richness."],
 ["SV-017", "Oud Gulzar pairs the depth of oud with the impression of a garden in bloom. A choice for those drawn to both woods and flowers."],
 ["SV-018", "Kasturi Noor explores the softer side of musk. Its smooth, comforting character recalls the feel of a favourite shawl."],
 ["SV-019", "Imagine cracking open a cardamom pod. Ilaichi Mehfil captures the gentle sweetness behind that first burst of spice."],
 ["SV-020", "Zafran-e-Khas puts saffron front and centre. Its expressive warmth suits those who like a pronounced spice character."],
]);

export function productNotes(product){
 if(inspiration(product)&&introductions.has(product.code))return introductions.get(product.code);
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
