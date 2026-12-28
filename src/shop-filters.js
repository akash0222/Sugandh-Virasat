// Keep catalogue state in a shareable fragment. Do not copy arbitrary URL fields.
export const families=["All","Attar","Floral","Earthy","Woody","Musk","Spiced","Rose Water","Dhoop Batti","Agarbatti"];
const sorts=["default","featured","name","price-asc","price-desc"];
export const defaults={category:"All",search:"",pack:"",sort:"default",codOnly:false,minPrice:"",maxPrice:""};
const price=value=>/^\d{1,8}(\.\d{1,2})?$/.test(value)&&Number(value)<=10000000?value:"";

export function readShopFilters({hash,pathname,search}){
 if(hash?!/^#shop(?:\?|$)/.test(hash):pathname!=="/shop")return defaults;
 const params=new URLSearchParams(hash?hash.slice(5):search);
 const category=params.get("category"),sort=params.get("sort");
 return {
  category:families.includes(category)?category:"All",
  search:(params.get("q")||"").slice(0,120),
  pack:(params.get("pack")||"").slice(0,32),
  sort:sorts.includes(sort)?sort:"default",
  codOnly:params.get("cod")==="1",
  minPrice:price(params.get("min")),maxPrice:price(params.get("max"))
 };
}

export function shopHash(filters){
 const params=new URLSearchParams();
 const {category,search,pack,sort,codOnly,minPrice,maxPrice}={...defaults,...filters};
 if(category!=="All")params.set("category",category);
 if(search.trim())params.set("q",search.trim().slice(0,120));
 if(pack)params.set("pack",pack);
 if(sort!=="default")params.set("sort",sort);
 if(codOnly)params.set("cod","1");
 if(price(minPrice))params.set("min",minPrice);
 if(price(maxPrice))params.set("max",maxPrice);
 return "#shop"+(params.size?"?"+params:"");
}
