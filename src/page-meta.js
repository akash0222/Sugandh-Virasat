import {productPath} from "./shop-routing.js";
import {sellableSizes} from "./quick-add.js";

export const origin="https://sugandhvirasat.vercel.app";
const brand="Sugandh Virasat";
const titles={shop:"Shop fragrances",gallery:"Collections",about:"Our story",contact:"Contact us",enquiry:"Product enquiries",
 wishlist:"Saved products",cart:"Shopping bag",account:"My account","my-orders":"Saved order references","track-order":"Track order",
 admin:"Administration","shipping-policy":"Shipping policy","return-policy":"Returns policy","privacy-policy":"Privacy policy"};
export const publicDescriptions={
 shop:"Compare Indian attars by fragrance family, bottle size and price. Browse Gulab Jal, Dhoop Batti and Agarbatti and check COD availability.",
 about:"Learn what Sugandh Virasat means and how the fragrance traditions of Kannauj inspire our floral, earthy, woody, musk and spice collections.",
 gallery:"Explore illustrations of our classic, heritage, signature and gift packaging. Contact us to confirm the presentation of your chosen fragrance.",
 contact:"Ask Sugandh Virasat about attars, ingredients, packaging, gifts or wholesale quantities. Choose a product and tell us how to reply.",
 "shipping-policy":"Review order processing, delivery coverage, dispatch timing and shipping details before ordering from Sugandh Virasat.",
 "return-policy":"Read how to request a cancellation or return for a Sugandh Virasat order and how to contact customer support.",
 "privacy-policy":"Learn how Sugandh Virasat handles information provided when browsing, making an enquiry or placing an order."
};
const privatePages=new Set(["admin","account","my-orders","track-order","wishlist","cart"]);
export function pageMeta(page,product,state){
 const detail=page==="product";
 const item=detail?product:null;
 const missing=detail&&!item&&state==="ready";
 const label=detail?(item?.name||(missing?"Product unavailable":"Product details")):titles[page];
 const title=label?label+" | "+brand:brand+" | Shop Attars, Gulab Jal & Incense";
 const fallback=publicDescriptions[page]||"Discover attars, rose water and incense at Sugandh Virasat. Explore available packs and prices for Cash on Delivery.";
 const description=([item?.notes,item?.description].find(value=>typeof value==="string"&&value.trim())||fallback).trim().replace(/\s+/g," ").slice(0,180);
 const url=privatePages.has(page)?null:item?origin+productPath(item.code):detail?null:origin+"/"+(Object.hasOwn(publicDescriptions,page)?page:"");
 const image=/^https:\/\//i.test(item?.imageUrl)?item.imageUrl:null;
 const known=item&&/^SV-(?:00[1-9]|01[0-9]|020|AG-00[12]|RW-001|DB-001)$/.test(item.code);
 const preview=image||(url?origin+"/share/"+(known?item.code:"store")+".jpg":null);
 const imageAlt=image?item.name:known?item.name+" · Sugandh Virasat product illustration":"Sugandh Virasat attar packaging illustration";
 const offers=sellableSizes(item).map(size=>({
  "@type":"Offer",name:item.name+" · "+size,url,priceCurrency:"INR",price:item.prices[size].toFixed(2),availability:"https://schema.org/InStock"
 }));
 const schema=item?{"@context":"https://schema.org","@type":"Product",name:item.name,sku:item.code,url,description,category:item.category,brand:{"@type":"Brand",name:brand},
  ...(image?{image}:{}),...(offers.length?{offers}:{})}:null;
 const navigation=page==="home"?{"@context":"https://schema.org","@type":"WebSite",name:brand,url:origin+"/"}:
  item||Object.hasOwn(publicDescriptions,page)?{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
   {"@type":"ListItem",position:1,name:"Home",item:origin+"/"},
   {"@type":"ListItem",position:2,name:label,item:url}
  ]}:null;
 return {navigation,title,description,url,image:preview,imageAlt:preview?imageAlt:null,schema,robots:privatePages.has(page)||missing?"noindex,nofollow":"index,follow"};
}

export function updateHead(meta){
 document.title=meta.title;
 const set=(key,value)=>{
  const attr=key.startsWith("og:")?"property":"name";
  let tag=document.head.querySelector('meta['+attr+'="'+key+'"]');
  if(!value){tag?.remove();return}
  if(!tag){tag=document.createElement("meta");tag.setAttribute(attr,key);document.head.append(tag)}
  tag.content=value;
 };
 set("description",meta.description);
 set("robots",meta.robots);
 set("og:title",meta.title);
 set("og:description",meta.description);
 set("og:url",meta.url);
 set("og:image",meta.image);
 set("og:image:alt",meta.imageAlt);
 set("twitter:image:alt",meta.imageAlt);
 set("og:type",meta.schema?"product":"website");
 set("twitter:card",meta.image?"summary_large_image":"summary");
 set("twitter:title",meta.title);
 set("twitter:description",meta.description);
 set("twitter:image",meta.image);
 let canonical=document.head.querySelector('link[rel="canonical"]');
 if(meta.url){
  if(!canonical){canonical=document.createElement("link");canonical.rel="canonical";document.head.append(canonical)}
  canonical.href=meta.url;
 }else canonical?.remove();
 document.getElementById("sv-navigation-schema")?.remove();
 if(meta.navigation){
  const tag=document.createElement("script");
  tag.type="application/ld+json";
  tag.id="sv-navigation-schema";
  tag.textContent=JSON.stringify(meta.navigation).replaceAll("<","\\u003c");
  document.head.append(tag);
 }
 document.getElementById("sv-schema")?.remove();
 if(meta.schema){
  const tag=document.createElement("script");
  tag.type="application/ld+json";
  tag.id="sv-schema";
  tag.textContent=JSON.stringify(meta.schema).replaceAll("<","\\u003c");
  document.head.append(tag);
 }
}
