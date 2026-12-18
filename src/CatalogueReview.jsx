import {searchThumbnail} from "./catalogue-media.js";
import React from "react";
import {merchantImages,checks,packReview,photosOf,missingDetails} from "./catalogue-review.js";
import "./catalogue-review.css";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(n/100);
export function CataloguePlan({items}){
 const rows=items.map(p=>({...p,count:merchantImages(p).length,missing:[...(!p.description?.trim()?["Description"]:[]),...missingDetails(p)]}));
 return <details className="sv-panel">
  <summary>Photography and product details · {rows.length} matching products</summary>
  <p>Use four original views per listing where available. Photograph the front, label, packaging and contents. Check each image against the pack before publishing. Counts include merchant links only and cannot verify authenticity.</p>
  <div style={{overflowX:"auto"}}><table><thead><tr><th>Product</th><th>Photo links</th><th>Suggested filename</th><th>Details to verify</th></tr></thead>
  <tbody>{rows.map(p=><tr key={p.id}><td>{p.name} · {p.code}</td><td>{p.count}</td><td>{p.count>=4?"Review gallery":p.code+"-"+["front","label","pack","contents"][p.count]+".jpg"}</td><td>{p.missing.join(", ")||"Review complete fields"}</td></tr>)}</tbody></table></div>
 </details>
}
export function ReviewFilters({products,value,change}){
 return <div className="catalogue-review" role="group" aria-label="Catalogue checks">
  {Object.entries(checks).map(([label,test])=><button key={label} type="button" aria-pressed={value===label} onClick={()=>change(value===label?"":label)}>
   <strong>{products.filter(test).length}</strong>{label}
  </button>)}
 </div>;
}
export function PriceReview({product}){
 const rows=packReview(product);
 if(!rows.length)return null;
 return <div className="pack-review" aria-live="polite">
  {rows.map(({size,amount,unit,paise,alternative:a})=><div key={size}>
   <strong>{size}</strong> · {money(paise/amount)} per {unit}
   {a&&<p>{a.count} × {a.size} costs {money(a.cost)}. That’s {money(paise-a.cost)} less than one {size} pack.</p>}
  </div>)}
 </div>;
}
export function PricingPreview({items,prices,visibility}){
 return <details className="pack-preview"><summary>Preview changes for {items.length} products</summary>
  {items.map(p=><div key={p.id}><strong>{p.code} · {p.name}</strong>
   <p>{visibility==="keep"?(p.showPrice?"Visible":"Hidden"):visibility==="show"?"Show prices":"Hide prices"}</p>
   {Object.keys(prices).map(k=><p key={k}>{k} · {p.prices?.[k]?money(Math.round(p.prices[k]*100)):"Unset"} → {money(Math.round(prices[k]*100))}</p>)}
   <PriceReview product={{...p,prices:{...p.prices,...prices}}}/>
  </div>)}
 </details>;
}
export function ProductPhotos({draft,setDraft,upload,disabled}){
 const images=photosOf(draft);
 function change(list){setDraft(d=>({...d,imageUrl:list[0]||"",gallery:list.slice(1)}))}
 function move(i,j){
  const next=[...images];
  next.splice(j,0,next.splice(i,1)[0]);change(next);
 }
 return <fieldset className="pack-photos" disabled={disabled}>
  <legend>Packaging photos · {images.length}/6</legend>
  <p>The first image is the cover. Upload JPG, PNG or WebP files up to 5 MB each, or use HTTPS links. Save the product to publish.</p>
  <p>Start with the front of the pack, then add the back label and a view of the contents. Use photos of this exact product.</p>
  {images.some(searchThumbnail)&&<p role="alert">Search thumbnails are hidden from the shop. Remove them and upload original photos before saving.</p>}
  <label>Upload photos<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={images.length>=6} onChange={upload}/></label>
  <div className="pack-gallery">{images.map((url,i)=><div key={url}>
   {/^https:\/\//i.test(url)&&<img src={url} alt={"Packaging view "+(i+1)} referrerPolicy="no-referrer"/>}
   <strong>{i?"Image "+(i+1):"Cover"}</strong>
   {i>0&&<button type="button" onClick={()=>move(i,0)}>Make cover</button>}
   {i>1&&<button type="button" onClick={()=>move(i,i-1)}>Move earlier</button>}
   <button type="button" onClick={()=>change(images.filter(v=>v!==url))}>Remove {i+1}</button>
  </div>)}</div>
  {missingDetails(draft).length>0&&<p>Details to verify · {missingDetails(draft).join(", ")}</p>}
 </fieldset>;
}
