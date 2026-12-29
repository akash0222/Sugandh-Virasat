import {productConceptGallery} from "./catalogue-media.js";
import {localImageProps} from "./responsive-images.js";
import React,{useEffect,useState} from "react";
const names=["Gulab-e-Shahi","Mogra Mehfil","Mitti Ki Khushboo","Khus-e-Bahar","Chandan Amrit","Oud-e-Sultan","Musk Safed","Shahi Shamama","Kesar Mahal","Kewra Noor"];
export function Bottle({index=0,label,variant=""}){return <div className={"art "+variant} role="img" aria-label={"Illustrative bottle for "+(label||names[index])}><span className="art-orbit art-orbit-one"/><span className="art-orbit art-orbit-two"/><span className="art-ornament">✳</span><div className="bottle"><div className="cap"/><div className="neck"/><div className="glass"><div className="glasslabel"><span className="mini-mark">❦</span><small>SUGANDH<br/>VIRASAT</small><b>{label||names[index]}</b></div></div></div><span className="art-caption">CONCEPT VISUAL</span></div>}
// Never display an unrelated stock image as a fragrance photo.
// Real product photographs added in Admin always take priority.
// While those photos are unavailable, use an ingredient-themed branded concept.
const scentStyles={
 "SV-001":["rose","✿"],"SV-002":["jasmine","❀"],"SV-003":["earth","◈"],
 "SV-004":["vetiver","❧"],"SV-005":["sandalwood","♧"],"SV-006":["oud","✧"],
 "SV-007":["musk","✦"],"SV-008":["shamama","❈"],"SV-009":["saffron","✺"],
 "SV-010":["kewra","✿"],
 "SV-011":["nightjasmine","✽"],"SV-012":["bela","❀"],"SV-013":["nargis","✿"],
 "SV-014":["hina","❧"],"SV-015":["baarish","◈"],"SV-016":["amber","✧"],
 "SV-017":["oudgarden","❦"],"SV-018":["kasturi","✦"],
 "SV-019":["cardamom","❈"],"SV-020":["zafran","✺"]
};
// Photo assets are served as ordinary optimized WebP files from public/products.
// Keep admin-selected image URLs authoritative and fall back to the drawn bottle.
export function ProductVisual({product,priority=false,photoCodes=[],imageSizes,background=false}){
 const [broken,setBroken]=useState([]);
 const nonAttar=["Rose Water","Dhoop Batti","Agarbatti"].includes(product.category);
 const code=String(product.code||"");
 const concepts=productConceptGallery(product);
 const hasConcept=photoCodes.includes(code)&&concepts.length>0;
 const usable=url=>url&&!broken.includes(url);
 const merchant=[product.imageUrl,...(product.gallery||[])].find(usable);
 const photo=merchant||concepts.find(usable);
 useEffect(()=>setBroken([]),[product.imageUrl,product.gallery,code]);
 if(photo)return <div className="photo-frame"><img key={photo} className="product-image" src={photo} {...localImageProps(photo,imageSizes??(priority?"(max-width: 800px) 90vw, 560px":"(max-width: 800px) 45vw, 300px"))} alt={merchant?product.name+" product image":product.name+" — AI-generated product illustration"} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":background?"low":"auto"} decoding="async" referrerPolicy="no-referrer" onError={event=>{
  const img=event.currentTarget;
  if(img.hasAttribute("srcset")&&img.currentSrc!==img.src){
   img.removeAttribute("srcset");img.src=photo;return;
  }
  setBroken(previous=>[...previous,photo]);
 }}/></div>;
 if(nonAttar)return <div className="sv-lifestyle-placeholder" role="img" aria-label={product.name+" — product photo pending"}><span aria-hidden="true">{product.category==="Rose Water"?"✿":product.category==="Dhoop Batti"?"♨":"❋"}</span><strong>{product.category}</strong><small>PRODUCT PHOTO COMING SOON</small></div>;
 if(hasConcept&&Number(code.slice(3))<=10){
  const index=Number(code.slice(3))-1;
  const column=index%5,row=Math.floor(index/5);
  return <div className="photo-frame"><div className="attar-photo-sprite" role="img" aria-label={product.name+" — AI-generated luxury attar bottle concept"} style={{backgroundPosition:(column*25)+"% "+(row*100)+"%"}}/></div>;
 }
 const [theme,motif]=scentStyles[product.code]||["classic","❦"];
 return <div className={"scent-concept scent-"+theme}><span className="scent-motif" aria-hidden="true">{motif}</span><Bottle index={product.i||0} label={product.name}/></div>;
}

