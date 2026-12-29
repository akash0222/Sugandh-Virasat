import {searchThumbnail,productConceptGallery} from "./catalogue-media.js";
import React from "react";
import {localImageProps} from "./responsive-images.js";
import {merchantImages,checks,packReview,photosOf,missingDetails} from "./catalogue-review.js";
import "./catalogue-review.css";
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(n/100);
function PackWarning({pack}){
 const {alternative:a,paise,size}=pack;
 if(!a)return null;
 const mix=(a.parts||[a]).map(part=>part.count+" × "+part.size).join(" + ");
 return <p className="pack-warning">One pack of {size} costs {money(paise)}. Pay {money(a.cost)} for {mix} and save {money(paise-a.cost)}.</p>;
}

export function CataloguePlan({items}){
 const [opened,setOpened]=React.useState(false);
 return <details className="sv-panel catalogue-plan" onToggle={event=>setOpened(event.currentTarget.open)}>
  <summary>Photography and product details · {items.length} matching products</summary>
  {opened&&<>
   <p>Check the front, label, packaging and contents against the actual pack. Merchant links take priority over illustrations. Search thumbnails are excluded. Price checks compare equal quantities before discounts or stock limits.</p>
   <ul>{items.map(p=>{
    const count=merchantImages(p).length;
    const art=count?[]:productConceptGallery(p);
    const missing=[...(!p.description?.trim()?["Description"]:[]),...missingDetails(p)];
    return <li key={p.id}>
     <div><strong>{p.name} · {p.code}</strong>
      <div>{count?count+" merchant photo link"+(count===1?"":"s"):art.length?art.length+" illustrations · No merchant photos":"No product photos"}</div>
      {art.length>0&&<div className="plan-views">{art.map((url,i)=><img key={url} alt={p.name+" illustration "+(i+1)} width="52" height="52" loading="lazy" decoding="async" src={url} {...localImageProps(url,"56px")}/>)}</div>}
     </div>
     <div>{count<4&&<div>Suggested file · <strong>{p.code+"-"+["front","label","pack","contents"][count]+".jpg"}</strong></div>}
      {missing.length>0&&<div>Verify · {missing.join(", ")}</div>}
      {packReview(p).filter(pack=>pack.alternative).map(pack=><PackWarning key={pack.size} pack={pack}/>)}
     </div>
    </li>
   })}</ul>
  </>}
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
  {rows.map(pack=><div key={pack.size}>
   <strong>{pack.size}</strong> · {money(pack.paise/pack.amount)} per {pack.unit}
   <PackWarning pack={pack}/>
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
   {/^https:\/\//i.test(url)&&!searchThumbnail(url)&&<img src={url} alt={"Packaging view "+(i+1)} referrerPolicy="no-referrer"/>}
   <strong>{i?"Image "+(i+1):"Cover"}</strong>
   {i>0&&<button type="button" onClick={()=>move(i,0)}>Make cover</button>}
   {i>1&&<button type="button" onClick={()=>move(i,i-1)}>Move earlier</button>}
   <button type="button" onClick={()=>change(images.filter(v=>v!==url))}>Remove {i+1}</button>
  </div>)}</div>
  {missingDetails(draft).length>0&&<p>Details to verify · {missingDetails(draft).join(", ")}</p>}
 </fieldset>;
}
