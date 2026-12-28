import React from "react";
import {localImageProps} from "./responsive-images.js";

function CollectionVisual({variant,photoCodes,priority=false}){
 const has=(code)=>photoCodes.includes(code);
 const photo=(code,label,primary=false)=>has(code)?<img src={"/products/"+code+".webp"} alt={label} {...localImageProps("/products/"+code+".webp","(max-width: 800px) 30vw, 220px")} loading={priority?"eager":"lazy"} fetchPriority={priority&&primary?"high":"auto"} decoding="async"/>:null;
 if(variant==="classic")return <div className="collection-visual collection-classic" role="img" aria-label="Illustrative classic attar collection featuring three golden-capped glass bottles">
  <div className="classic-vials">{["SV-001","SV-002","SV-010"].map((code,i)=><div className={"classic-vial classic-vial-"+i} key={code}>{photo(code,"Classic attar bottle concept",i===1)||<span className="vial-fallback">❦</span>}</div>)}</div><span className="collection-watermark">CLASSIC</span>
 </div>;
 if(variant==="heritage")return <div className="collection-visual collection-heritage" role="img" aria-label="Illustrative carved wooden presentation case with an attar bottle">
  <div className="wooden-case"><div className="wooden-arch">❦</div><span>SUGANDH<br/>VIRASAT</span></div><div className="heritage-vial">{photo("SV-003","Mitti Ki Khushboo attar concept")||<span className="vial-fallback">❦</span>}</div>
 </div>;
 if(variant==="royal")return <div className="collection-visual collection-royal">{photo("SV-006","Oud-e-Sultan ornamental amber attar concept")||<span className="vial-fallback">❦</span>}<span className="royal-gilt">ROYAL SIGNATURE</span></div>;
 return <div className="collection-visual collection-gift" role="img" aria-label="Illustrative gift presentation case containing five attar fragrance bottles">
 <div className="gift-lid"><span>❦</span><strong>SUGANDH VIRASAT</strong><small>HERITAGE FRAGRANCES</small></div><div className="gift-tray">{["SV-001","SV-002","SV-003","SV-006","SV-009"].map(code=><div className="gift-vial" key={code}>{photo(code,code+" gift bottle concept")||<span className="vial-fallback">❦</span>}</div>)}</div>
 </div>;
}

export default function Packaging({photoCodes,wa,resetCatalogueFilters}){
 return <section className="section-block">
 <div className="sv-atelier-collection-head">
 <div className="page-heading">
 <h1>Our <em>collections.</em>
 </h1>
 <p>Packaging concepts; actual packaging may differ.</p>
 <a className="btn" href="#shop" onClick={resetCatalogueFilters}>Shop fragrances →</a>
 </div>
 <figure>
 <img src="/campaign/atelier-collection.webp" width="1000" height="1000" alt="Illustrative fragrance collection with attar, rose water and incense" loading="eager" decoding="async"/>
 </figure>
 </div>
 <div className="collection-gallery">{[["Classic Collection","Clear glass and gold botanical detailing","classic"],["Heritage Collection","Carved wooden presentation box concept","heritage"],["Royal Signature","Ornamental amber glass and gold cap concept","royal"],["Luxury Gift Collection","Decorative multi-bottle gift box concept","gift"]].map(([name,description,variant])=>
 <article className="gallery-card collection-card" key={name}>
 <div className="gallery-media">
 <CollectionVisual variant={variant} photoCodes={photoCodes}/>
 </div>
 <div>
 <h2>{name}</h2>
 <p>{description}</p>
 <a href={wa("Hello, I would like to enquire about "+name)} target="_blank" rel="noopener noreferrer">Enquire about this collection ↗</a>
 </div>
 </article>)}</div>
 </section>;
}
