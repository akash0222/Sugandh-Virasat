import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import postcss from 'postcss';

// Only positive, route-exclusive class or ID selectors are eligible for removal.
// Do not classify classes inside :not(), :is(), :has(), attribute values or strings.
const scopes={
 home:new Set(['sv-view-catalogue','sv-signature-packs','sv-home-shelf','promo-atelier-art','promo-kicker','promo-play','promo-controls','promo-art','promo-copy','promo-seal','promo-go','promo-dot',
  'sv-home-campaign','sv-retail-hero','sv-retail-categories','sv-retail-category','sv-retail-category-grid','sv-retail-category-photo','sv-category-skeleton','sv-category-disclosure','sv-retail-editorial','sv-retail-editorial-art','sv-palace-story-copy','sv-retail-faq','sv-retail-help','sv-retail-ready-section','sv-home-recent','sv-signature-section','sv-signature-grid','sv-signature-card','sv-signature-copy','sv-signature-cta','sv-signature-meta','sv-signature-photo','sv-signature-save','sv-atelier-collection-head','sv-browse-all','sv-verified-bestsellers','sv-new-arrivals','hero','hero-copy','hero-visual','hero-actions','hero-lead','sv-cloud-campaign','sv-promo','sv-editorial-collection','sv-retail-stock-empty','sv-campaign-disclosure','sv-reference-hero-photo']),
 product:new Set(['sv-gallery-dialog','sv-view-head','sv-large-view','sv-share-actions','sv-gallery-image-area','sv-facts','sv-delivery-unavailable','sv-delivery-success','sv-pin-warning','sv-gallery-nav','sv-product-category-name',
  'sv-detail','detail-layout','sv-premium-product','sv-photos','sv-zoom','gallery-rail','sv-photo-tools','sv-detail-stock','sv-pack-picker','sv-product-title-row','sv-product-intro','sv-product-wishlist','sv-product-quantity-row','sv-product-total','sv-product-purchase-actions','sv-product-bag-notice','sv-product-secondary','sv-product-specs','sv-product-facts-panel','sv-product-review-area','sv-product-recommendations','sv-product-delivery','sv-product-share','sv-product-reviews','sv-compare','sv-best-pack','sv-scent-editorial','sv-dock-summary','sv-purchase-dock','sv-price-unavailable','modal-info','modal-price','sv-order-guide','sv-product-category','sv-product-quantity','sv-loading-heading','sv-loading-caption','sv-loading-line','sv-loading-controls','sv-detail-loading']),
 shop:new Set(['filter-pills','sv-applied','sv-category-rail','sv-skeleton-grid','sv-product-skeleton',
  'collection-page','collection-tools','sv-luxury-shop','sv-catalogue-results','sv-price-range','catalogue-cod-filter','catalogue-sort','sv-refine-filters','sv-refine-fields','sv-refine-active','sv-reset-catalogue','sv-collection-heading']),
 other:new Set(['sv-remove-dialog','sv-cart-list','sv-cart-qty','sv-checkout-progress','sv-account-signin-layout','collection-visual','gallery-media','collection-classic','collection-gift','collection-heritage','collection-royal','sv-account-panel','sv-tracking-result','sv-enquiry-card','promo-edit-fields','banner-dates','admin','auth-form','admin-table','admin-form','enquiry-confirmation','enquiry-selections',
  'sv-admin-site','sv-admin','admin-fields','admin-box','sv-customer-account','sv-cart-page','sv-cart-checkout','sv-my-orders','sv-tracking-page','sv-public-policy','contact-page','enquiry-page','sv-story-hero','collection-gallery','collection-card','gallery-card','gallery-media','enquiry-form','enquiry-layout','contact-card','contact-intro','sv-tracking-panel','sv-tracking-summary','order-guide']),
};
// The homepage uses dedicated signature cards, not ShopCard; product recommendations still use ShopCard.
const catalogueCardClasses=new Set(["sv-tile","sv-tile-grid","tile-media","tile-picture","tile-badge","tile-heart","tile-info","tile-meta","sv-choice","tile-price","sv-selected-size","tile-packs","tile-action"]);
function positiveClasses(selector){
 // An escaped selector is uncommon and intentionally retained, rather than interpreted.
 if(selector.includes('\\'))return [];
 let depth=0,quote='',visible='';
 for(const char of selector){
  if(quote){if(char===quote)quote='';continue}
  if(char==='"'||char==="'"){quote=char;continue}
  if(char==='('||char==='['){depth++;visible+=' ';continue}
  if(char===')'||char===']'){depth=Math.max(0,depth-1);visible+=' ';continue}
  if(depth===0)visible+=char;
 }
 return [...visible.matchAll(/\.([A-Za-z_][\w-]*)/g)].map(m=>m[1]);
}
export function cssForRoute(css,route){
 if(!['home','product'].includes(route))throw Error('Unsupported optimized route');
 const root=postcss.parse(css);
 root.walkRules(rule=>{
  // Rules inside keyframes are not selectors for HTML elements.
  if(rule.parent?.type==='atrule'&&/keyframes$/i.test(rule.parent.name))return;
  const keep=rule.selectors.filter(selector=>{
   const classes=positiveClasses(selector);
   if(route==="home"&&classes.some(name=>catalogueCardClasses.has(name)))return false;
   return !Object.entries(scopes).some(([page,exclusive])=>page!==route&&classes.some(name=>exclusive.has(name)));
  });
  if(!keep.length)rule.remove();
  else if(keep.length!==rule.selectors.length)rule.selectors=keep;
 });
 // Keep declaration order and specificity of everything that remains.
 root.walkAtRules(at=>{if(Array.isArray(at.nodes)&&!at.nodes.length)at.remove()});
 return root.toString();
}
export async function buildRouteStyles(dir='dist'){
 const index=join(dir,'index.html'),html=await readFile(index,'utf8');
 const marker=/<link\s+rel="stylesheet"\s+crossorigin\s+href="(\/assets\/index-[^"]+\.css)">/;
 const found=html.match(marker);
 if(!found)throw Error('Expected exactly one Vite entry stylesheet');
 const full=found[1],css=await readFile(join(dir,full.slice(1)),'utf8');
 const files={full};
 for(const route of ['home','product']){
  const reduced=cssForRoute(css,route);
  const hash=createHash('sha256').update(reduced).digest('hex').slice(0,16);
  files[route]='/assets/route-'+route+'-'+hash+'.css';
  if(reduced.length>=css.length)throw Error('Route stylesheet did not reduce CSS: '+route);
  await writeFile(join(dir,files[route].slice(1)),reduced);
  console.log('Route CSS',route,Buffer.byteLength(reduced),'of',Buffer.byteLength(css),'bytes');
 }
 // Script executes at the previous entry link position, maintaining the stylesheet order.
 // Keep the full link as a no-script fallback. No deferred full CSS network request on first view.
 const script=`<script>
(function(){
 var files=${JSON.stringify(files)};
 function page(){var value=location.hash?location.hash.slice(1):location.pathname.slice(1);return value.indexOf("product/")===0?"product":(!value||value==="home")?"home":"full";}
 var initial=page(),current,fullReady=false,pending;
 function load(href,initialLoad){
  return new Promise(function(resolve,reject){
   var link=document.createElement("link");link.rel="stylesheet";link.href=href;link.crossOrigin="anonymous";
   if(initialLoad){link.setAttribute("blocking","render");link.fetchPriority="high";}
   link.onload=function(){var previous=current;current=link;if(previous)previous.remove();resolve();};
   link.onerror=function(){link.remove();reject(new Error("Stylesheet unavailable"));};
   if(current)current.before(link);else document.head.append(link);
  });
 }
 function loadFull(){if(fullReady)return null;if(pending)return pending;
  pending=load(files.full,false).then(function(){fullReady=true;pending=null;},function(error){pending=null;throw error;});return pending;
 }
 var ready=load(files[initial],true).then(function(){fullReady=initial==="full";},function(){return loadFull();});
 window.svRouteStyles={ready:ready,ensure:function(next){if(fullReady||next===initial)return null;return loadFull();}};
})();
</script><noscript>${found[0]}</noscript>`;
 await writeFile(index,html.replace(marker,()=>script));
 return files;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await buildRouteStyles();
