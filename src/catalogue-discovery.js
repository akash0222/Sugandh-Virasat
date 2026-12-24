import {sellableSizes} from "./quick-add.js";
import {inspiration} from "./scent-inspiration.js";
// Pure storefront discovery rules. Keep prices hidden when the merchant disables them.
export function visibleStartingPrice(product) {
  if (product?.showPrice !== true) return null;
  const prices = (product.sizes || []).map(size => product.prices?.[size])
    .filter(price => typeof price === "number" && Number.isFinite(price) && price > 0);
  const available=(product.sizes||[]).filter(size=>product.trackInventory===true&&product.availability?.[size]===true)
   .map(size=>product.prices?.[size]).filter(v=>Number.isFinite(v)&&v>0);
  if(available.length)return Math.min(...available);
  return prices.length ? Math.min(...prices) : null;
}

export function availableForCOD(product) {
  if (product?.showPrice !== true || product?.trackInventory !== true) return false;
  return (product.sizes || []).some(size =>
    product.availability?.[size] === true &&
    typeof product.prices?.[size] === "number" &&
    Number.isFinite(product.prices[size]) && product.prices[size] > 0
  );
}

export function matchesSearch(product,query){
 const normalize=value=>String(value).toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").replace(/\s+/g," ").trim();
 const family=isAttarCategory(product.category)?"attar attars ittar ittars itra":"";
 const searchable=normalize([family,product.name,product.notes,inspiration(product),product.scentProfile,product.fragranceNotes,product.category,product.code,normalize(product.code||"").replaceAll(" ","")].join(" "));
 const term=normalize(query);
 if(!term)return true;
 const words=searchable.split(" ");
 return term.split(" ").every(token=>words.some(word=>token.length===1&&term.includes(" ")?word===token:word.startsWith(token)));
}

export const isAttarCategory=category=>["Floral","Earthy","Woody","Musk","Spiced","Attar"].includes(category);
export function matchesCategory(product,category){
 return category==="All"||(category==="Attar"?isAttarCategory(product.category):product.category===category);
}

export function discoverProducts(products, { category = "All", search = "", sort = "default", pack = "", codOnly = false, minPrice = "", maxPrice = "" } = {}) {
  const term = String(search).trim().toLocaleLowerCase();
  const priceFor = product => pack ? product.prices?.[pack] : visibleStartingPrice(product);
  const filtered = products.filter(product =>
    (!pack || sellableSizes(product).includes(pack)) &&
    matchesCategory(product,category) &&
    (!codOnly || availableForCOD(product)) &&
    ((minPrice === "" && maxPrice === "") || ((price=>price!==null&&(minPrice===""||price>=Number(minPrice))&&(maxPrice===""||price<=Number(maxPrice)))(priceFor(product)))) &&
    matchesSearch(product,term)
  );
  if (sort === "default") return filtered;
  return [...filtered].sort((a, b) => {
    const pa = priceFor(a), pb = priceFor(b);
    if (sort === "price-asc" || sort === "price-desc") {
      if (pa === null && pb !== null) return 1;
      if (pb === null && pa !== null) return -1;
      if (pa !== null && pb !== null && pa !== pb) return sort === "price-asc" ? pa - pb : pb - pa;
    }
    if (sort === "name") return String(a.name || "").localeCompare(String(b.name || ""));
    if (sort === "featured" && Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
    return products.indexOf(a) - products.indexOf(b);
  });
}

