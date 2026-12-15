// These illustrations are tied to a specific listing, never an entire category.
const concepts=new Map([
 ["SV-AG-001",["Agarbatti — Rose","Agarbatti","Rose-scented incense sticks"]],
 ["SV-AG-002",["Agarbatti — Sandalwood","Agarbatti","Sandalwood-scented incense sticks"]],
 ["SV-DB-001",["Dhoop Batti — Classic","Dhoop Batti","Classic dhoop incense"]],
 ["SV-RW-001",["Gulab Jal — Rose Water","Rose Water","Gulab Jal (rose water)"]]
]);
export function matchingListing(p){
 const row=concepts.get(p.code);
 return row&&p.name===row[0]&&p.category===row[1]?row[2]:"";
}
export function lifestyleConcept(p){
 return matchingListing(p)?"/products/"+p.code+".webp":null;
}
export function searchThumbnail(url){
 try{return /^(?:encrypted-)?tbn\d*\.gstatic\.com$/i.test(new URL(url).hostname)}
 catch{return false}
}
export function storefrontMedia(p){
 const photos=[...new Set([p.imageUrl,...(p.gallery||[])])].filter(url=>url&&!searchThumbnail(url));
 return {imageUrl:photos[0]||"",gallery:photos.slice(1)};
}
