import {lowestPack} from "./quick-add.js";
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

// Inventory, price and order limits determine stock. Delivery requires a separate PIN quote.
export function hasStock(product) {
 return !!lowestPack(product);
}

// Keep the raw input intact while typing. Use the same pack constraint for
// suggestions, card prices, deep links and the removable filter on submission.
export function withSearchPack(filters) {
 const query=filters.search||"";
 const sizes=[...query.matchAll(/(?:^|\s)(\d{1,5})[\s-]*(ml|sticks?|cones?)(?=\s|$)/gi)];
 if(sizes.length!==1)return filters;
 const [token,amount,unit]=sizes[0];
 const suffix=unit.toLowerCase().replace(/^(stick|cone)$/,"$1s");
 const search=query.replace(token," ").trim().replace(/\s+/g," ");
 return {...filters,search,pack:amount+" "+suffix};
}

const compactCode=value=>String(value||"").toLowerCase().replace(/[\s_-]+/g,"");

export function matchesSearch(product,query){
 const normalize=value=>String(value).toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").replace(/\s+/g," ").trim();
 const family=isAttarCategory(product.category)?"attar attars ittar ittars itra":"";
 // Include joined spellings, e.g. gulabjal, rosewater and dhoopbatti.
 const joined=[product.name,product.category].map(value=>normalize(value||"").replaceAll(" ",""));
 const searchable=normalize([family,...joined,product.name,product.notes,inspiration(product),product.scentProfile,product.fragranceNotes,product.category,product.code,normalize(product.code||"").replaceAll(" ","")].join(" "));
 const term=normalize(query);
 if(!term)return true;
 const words=searchable.split(" ");
 return term.split(" ").every(token=>words.some(word=>token.length===1&&term.includes(" ")?word===token:word.startsWith(token)));
}

export const isAttarCategory=category=>["Floral","Earthy","Woody","Musk","Spiced","Attar"].includes(category);
export function matchesCategory(product,category){
 return category==="All"||(category==="Attar"?isAttarCategory(product.category):product.category===category);
}

export function discoverProducts(products,filters={}) {
  const {category="All",search="",sort="default",pack="",codOnly=false,minPrice="",maxPrice=""}=withSearchPack(filters);
  const term = String(search).trim().toLocaleLowerCase();
  // Resolve a complete code before word matching. SV-001 must not match SV-AG-001.
  const code=compactCode(term);
  const exact=code&&(products.find(p=>p.code?.toLowerCase()===term)||
    products.find(p=>compactCode(p.code)===code));
  const restrictPack = !!pack || minPrice !== "" || maxPrice !== "";
  const prices = new Map();
  const filtered = (exact?[exact]:products).filter(product => {
    if (!matchesCategory(product,category) || (codOnly && !hasStock(product)) || (!exact && !matchesSearch(product,term))) return false;
    const size = restrictPack ? lowestPack(product,{pack,minPrice,maxPrice}) : "";
    if (restrictPack && !size) return false;
    prices.set(product,size ? product.prices[size] : visibleStartingPrice(product));
    return true;
  });
  const priceFor = product => prices.get(product);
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

