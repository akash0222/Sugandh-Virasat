import React,{useEffect,useMemo,useState,useRef} from "react";
import {discoverProducts} from "./catalogue-discovery.js";
import {lowestPack} from "./quick-add.js";
import {families} from "./shop-filters.js";

export default function ShopCollection({filters,update,resetCatalogueFilters,products,packOptions,activePack,card,loadingCatalogue,offlineCatalogue,retry,familyDetails,editorialScent,editorialPath,editorialImageProps}){
 const {category,search,sort,codOnly,minPrice,maxPrice}=filters;
 const setter=key=>value=>update({...filters,[key]:value});
 const setCategory=setter("category"),setSearch=setter("search"),setSort=setter("sort");
 const setPackFilter=setter("pack"),setCodOnly=setter("codOnly"),setMinPrice=setter("minPrice"),setMaxPrice=setter("maxPrice");
 const unavailablePack=!!filters.pack&&!activePack&&!loadingCatalogue&&!offlineCatalogue;
 const filtersActive=unavailablePack||category!=="All"||search.trim()!==""||sort!=="default"||!!activePack||codOnly||minPrice!==""||maxPrice!=="";
 const priceLimited=minPrice!==""||maxPrice!=="";
 const invalidRange=[minPrice,maxPrice].some(v=>v!==""&&(Number(v)<0||Number(v)>10000000))||(minPrice!==""&&maxPrice!==""&&Number(maxPrice)<Number(minPrice));
 const filtered=useMemo(()=>unavailablePack?[]:discoverProducts(products,{pack:activePack,category,search,sort,codOnly,minPrice,maxPrice}),[unavailablePack,products,activePack,category,search,sort,codOnly,minPrice,maxPrice]);
 return <section className="section-block collection-page sv-luxury-shop">
 <div className={"page-heading"+(editorialScent[category]?" sv-collection-heading":"")}>
 <div>
 <h1>{category==="All"?<>Discover your <em>signature.</em>
 </>:<>{category==="Rose Water"?"Gulab Jal":category} <em>collection.</em>
 </>}</h1>
 <p>{category==="All"?"Attars, rose water and incense.":familyDetails.find(f=>f[0]===category)?.[1]}</p>
 </div>{editorialScent[category]&&<figure>
 <img src={editorialPath(editorialScent[category].image)} {...editorialImageProps(editorialScent[category].image,"(max-width:700px) 90vw, 35vw")} alt={category+" — illustrative collection imagery"} loading="lazy" decoding="async"/>
 </figure>}</div>
 <div className="collection-tools">
 <CategoryRail category={category} setCategory={setCategory}/>
 <div className="sv-catalogue-results">
 <p className="result-count" aria-live="polite">{loadingCatalogue?"Loading products…":offlineCatalogue?"The product catalogue is temporarily unavailable. Please try again shortly.":invalidRange?"Correct the price range to view products.":`${filtered.length} ${filtered.length===1?"product":"products"} found`}</p>{filtersActive&&<button type="button" className="sv-reset-catalogue" onClick={resetCatalogueFilters} aria-label="Reset catalogue filters">Clear all filters ✕</button>}</div>
 <label className="catalogue-sort"><span>Sort by</span> <select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}>
 <option value="default">Catalogue order</option>
 <option value="featured">Featured first</option>
 <option value="name">Name A–Z</option>
 <option value="price-asc">Price: Low to high</option>
 <option value="price-desc">Price: High to low</option>
 </select>
 </label>
 <details className="sv-refine-filters">
 <summary>Refine results{(activePack||codOnly||minPrice!==""||maxPrice!=="")&&<span className="sv-refine-active">Active · {Number(!!activePack)+Number(codOnly)+Number(minPrice!=="")+Number(maxPrice!=="")}</span>}</summary>
 <div className="sv-refine-fields">
 {packOptions.length>0&&<label className="catalogue-sort">Available pack <select aria-label="Available pack" value={activePack} onChange={e=>setPackFilter(e.target.value)}>
 <option value="">All sizes</option>{packOptions.map(size=>
 <option key={size}>{size}</option>)}</select>
 </label>}
 <label className="catalogue-cod-filter">
 <input type="checkbox" checked={codOnly} onChange={e=>setCodOnly(e.target.checked)} aria-describedby="stock-delivery-note"/> In stock</label>
 <div className="sv-price-range" role="group" aria-label={activePack?activePack+" price range":"Available pack price range"}>
 <label>From ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} aria-describedby={invalidRange?"sv-price-error":undefined} placeholder="0" value={minPrice} onChange={e=>setMinPrice(e.target.value)}/>
 </label>
 <label>To ₹<input type="number" inputMode="decimal" min="0" max="10000000" step="0.01" aria-invalid={invalidRange} aria-describedby={invalidRange?"sv-price-error":undefined} placeholder="Any" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/>
 </label>
 </div>
 <small id="stock-delivery-note">Check your PIN on the product page for cash on delivery.</small>
 </div>
 </details>
 </div>
{filtersActive&&<div className="sv-applied" role="group" aria-label="Applied filters">
 {search.trim()&&<button type="button" onClick={()=>setSearch("")} aria-label="Remove search filter">Search “{search.trim()}” ×</button>}
 {category!=="All"&&<button type="button" onClick={()=>setCategory("All")} aria-label="Remove category filter">{category==="Rose Water"?"Gulab Jal":category} ×</button>}
 {sort!=="default"&&<button type="button" onClick={()=>setSort("default")} aria-label="Reset sort order">{{featured:"Featured first",name:"Name A–Z","price-asc":"Lowest price first","price-desc":"Highest price first"}[sort]} ×</button>}
 {unavailablePack&&<button type="button" onClick={()=>setPackFilter("")} aria-label="Remove unavailable pack">Pack unavailable ×</button>}
 {activePack&&<button type="button" onClick={()=>setPackFilter("")} aria-label="Remove pack filter">{activePack} ×</button>}
 {codOnly&&<button type="button" onClick={()=>setCodOnly(false)} aria-label="Remove stock filter">In stock ×</button>}
 {minPrice!==""&&<button type="button" onClick={()=>setMinPrice("")} aria-label="Remove minimum price">From ₹{minPrice} ×</button>}
 {maxPrice!==""&&<button type="button" onClick={()=>setMaxPrice("")} aria-label="Remove maximum price">To ₹{maxPrice} ×</button>}
</div>}
{invalidRange&&<p id="sv-price-error" className="form-error" role="alert">Enter prices between ₹0 and ₹10,000,000 with the maximum at least as high as the minimum.</p>}{loadingCatalogue?<div className="grid sv-skeleton-grid" aria-label="Loading products" role="status">{Array.from({length:8},(_,i)=>
 <div className="sv-product-skeleton" key={i}>
 <div/>
 <span/>
 <span/>
 <span/>
 </div>)}</div>:invalidRange?null:filtered.length?<div className="sv-tile-grid">{filtered.map(product=>card(product,priceLimited?lowestPack(product,filters):activePack))}</div>:<div className="empty-feature">
 <h2>{loadingCatalogue?"Loading products":offlineCatalogue?"Unable to load the catalogue":"No matching products"}</h2>
 <p>{loadingCatalogue?"The latest products will appear here.":offlineCatalogue?"The server may be starting after inactivity. Retry loading, or contact us on WhatsApp.":unavailablePack?"The selected pack is no longer available. Remove the pack filter to see other sizes.":"Try another product name, category or price range, or clear your filters."}</p>{offlineCatalogue&&<button className="btn" type="button" onClick={retry}>Retry loading products ↻</button>}{!loadingCatalogue&&!offlineCatalogue&&<button className="outline" onClick={resetCatalogueFilters}>Clear filters</button>}</div>}</section>;
}

function CategoryRail({category,setCategory}){
 const rail=useRef(null);
 const [edges,setEdges]=useState([false,false]);
 useEffect(()=>{
  const el=rail.current;
  function measure(){
   const left=el.scrollLeft>1,right=el.scrollLeft+el.clientWidth<el.scrollWidth-1;
   setEdges(old=>old[0]===left&&old[1]===right?old:[left,right]);
  }
  const observer=new ResizeObserver(measure);
  observer.observe(el);
  el.addEventListener("scroll",measure);
  measure();
  return ()=>{observer.disconnect();el.removeEventListener("scroll",measure)};
 },[]);
 useEffect(()=>{
  const el=rail.current,active=el.querySelector('[aria-pressed=true]');
  if(!active)return;
  const box=active.getBoundingClientRect(),bounds=el.getBoundingClientRect();
  if(box.left<bounds.left||box.right>bounds.right)el.scrollLeft+=box.left-bounds.left-(bounds.width-box.width)/2;
 },[category]);
 function move(direction){
  const el=rail.current;
  el.scrollBy({left:direction*el.clientWidth*.8,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
 }
 return <div className="sv-category-rail">
  <button type="button" aria-label="Previous categories" disabled={!edges[0]} onClick={()=>move(-1)}>‹</button>
  <div className="filter-pills" ref={rail} role="group" aria-label="Filter by product category">{families.map(f=><button type="button" key={f} className={category===f?"active":""} aria-pressed={category===f} onClick={()=>setCategory(f)}>{f}</button>)}</div>
  <button type="button" aria-label="More categories" disabled={!edges[1]} onClick={()=>move(1)}>›</button>
 </div>;
}
