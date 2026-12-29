import {test,expect} from '@playwright/test';
const photo=(color)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><rect width="240" height="320" fill="'+color+'"/></svg>');
const base={active:true,showPrice:true,trackInventory:true,sizes:['3 ml','6 ml'],prices:{'3 ml':200,'6 ml':350},availability:{'3 ml':true,'6 ml':false},maxOrderQuantity:{'3 ml':3,'6 ml':0},imageUrl:photo('tan'),gallery:[photo('tan'),photo('green')]};
const items=[
 {...base,code:'TEST-ROSE',name:'Fixture Rose',category:'Floral',notes:'Rose petals'},
 {...base,code:'TEST-OUD',name:'Fixture Oud',category:'Woody',notes:'Warm wood',prices:{'3 ml':500,'6 ml':800}},
 {...base,code:'TEST-MUSK',name:'Fixture Musk',category:'Musk',notes:'Soft musk',showPrice:false,availability:{'3 ml':false,'6 ml':false},maxOrderQuantity:{'3 ml':0,'6 ml':0}}
];
test.beforeEach(async({page})=>{
 await page.route('**/api/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(route.request().method()!=='GET')return route.fulfill({status:403,json:{error:'Writes disabled'}});
  if(path==='/api/products')return route.fulfill({json:{items}});
  if(path==='/api/storefront/bestsellers')return route.fulfill({json:{codes:[]}});
  return route.fulfill({status:401,json:{error:'Isolated fixture'}});
 });
});
const cards=page=>page.locator('.collection-page .sv-tile h3');
async function shop(page){await page.goto('/#shop');await expect(cards(page)).toHaveCount(3)}
test('early catalogue recovers from a gateway timeout without reloading',async({page})=>{
 let calls=0;
 await page.route('**/api/products',route=>++calls===1?route.fulfill({status:504,body:''}):route.fulfill({json:{items}}));
 await shop(page);
 expect(calls).toBe(2);
});
test('permanent catalogue errors go directly to manual recovery',async({page})=>{
 let calls=0;
 await page.route('**/api/products',route=>{calls++;return route.fulfill({status:403,json:{}})});
 await page.goto('/#shop');
 await expect(page.getByRole('button',{name:'Retry loading products'})).toBeVisible();
 expect(calls).toBe(1);
});
test('search, empty results and reset',async({page})=>{
 await shop(page);
 const search=page.getByRole('combobox',{name:'Search all products',exact:true});
 await search.fill('rose');await search.press('Escape');await expect(cards(page)).toHaveText(['Fixture Rose']);
 await search.fill('nonexistent');await expect(page.getByRole('heading',{name:'No matching products'})).toBeVisible();
 await page.getByRole('button',{name:'Reset catalogue filters'}).click();await expect(cards(page)).toHaveCount(3);
});
test('category and stock filters',async({page})=>{
 await shop(page);
 const filters=page.getByRole('group',{name:'Filter by product category'});
 await filters.getByRole('button',{name:'Woody',exact:true}).click();await expect(cards(page)).toHaveText(['Fixture Oud']);
 await filters.getByRole('button',{name:'All',exact:true}).click();
 await page.locator('.sv-refine-filters summary').click();
 await page.getByRole('checkbox',{name:'In stock'}).check();await expect(cards(page)).toHaveText(['Fixture Rose','Fixture Oud']);
});
test('price sorting keeps hidden prices last',async({page})=>{
 await shop(page);
 const sort=page.getByRole('combobox',{name:'Sort products'});
 await sort.selectOption('price-desc');await expect(cards(page)).toHaveText(['Fixture Oud','Fixture Rose','Fixture Musk']);
 await sort.selectOption('price-asc');await expect(cards(page)).toHaveText(['Fixture Rose','Fixture Oud','Fixture Musk']);
});
test('product navigation, gallery and unavailable pack',async({page})=>{
 await shop(page);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 await expect(page.getByRole('heading',{level:1,name:'Fixture Rose'})).toBeVisible();
 await expect(page).toHaveURL(/product\/TEST-ROSE/);
 const thumb=page.getByRole('button',{name:'Show photo 2'});
 await thumb.click();
 await thumb.press('ArrowRight');
 await expect(page.getByRole('button',{name:'Show photo 1'})).toBeFocused();
 await page.keyboard.press('End');
 await expect(thumb).toBeFocused();
 await expect(page.getByRole('button',{name:'Show photo 2'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Zoom product image'}).click();
 await expect(page.getByRole('button',{name:'Reset zoom'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Reset zoom'}).click();
 await page.getByRole('group',{name:'Choose pack / bottle size'}).getByRole('button',{name:'6 ml',exact:true}).click();
 await expect(page.getByText('This size is currently unavailable for online COD checkout.')).toBeVisible();
 await expect(page.getByRole('button',{name:/Buy now/i})).toHaveCount(0);
});

test('pack changes update every sharing action and the recipient opens the chosen size',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'share',{value:async({url})=>{window.shared=url}});
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.copied=url}}});
 });
 await shop(page);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 const packs=page.getByRole('group',{name:'Choose pack / bottle size'});
 for(const name of ['6 ml','3 ml','6 ml']){
  await packs.getByRole('button',{name,exact:true}).click();
  await expect(page.getByRole('button',{name:'Copy link',exact:true})).toHaveCount(1);
  const url=new URL('/product/TEST-ROSE',page.url());
  url.searchParams.set('pack',name);
  await expect(page.getByLabel('Share this product',{exact:true})).toHaveValue(url.href);
  const share=page.locator('.sv-product-share');
  await expect(share.getByRole('link',{name:/WhatsApp/})).toHaveAttribute('href','https://wa.me/?text='+encodeURIComponent(url.href));
  await share.getByRole('button',{name:'Copy link'}).click();
  await share.getByRole('button',{name:'More sharing options'}).click();
  expect(await page.evaluate(()=>[window.copied,window.shared])).toEqual([url.href,url.href]);
 }
 await page.goto(await page.evaluate(()=>window.copied));
 await expect(page.locator('.modal-price')).toContainText('6 ml');
 await expect(packs.getByRole('button',{name:'6 ml',exact:true})).toHaveAttribute('aria-pressed','true');
});
test('footer has one destination per support action',async({page})=>{
 await page.goto('/');
 for(const hash of ['#track-order','#shipping-policy','#return-policy']){
  await expect(page.locator('footer a[href="'+hash+'"]')).toHaveCount(1);
 }
});

test('rose water uses labelled artwork and compares available packs',async({page})=>{
 const rose={...base,code:'SV-RW-001',name:'Gulab Jal — Rose Water',category:'Rose Water',
  imageUrl:'https://encrypted-tbn0.gstatic.com/images?q=sample',gallery:[],
  sizes:['100 ml','200 ml'],prices:{'100 ml':200,'200 ml':390},
  availability:{'100 ml':true,'200 ml':true},maxOrderQuantity:{'100 ml':4,'200 ml':4}};
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[rose]}}));
 await page.goto('/product/SV-RW-001');
 const gallery=page.getByRole('region',{name:'Product gallery'});
 await expect(gallery.getByRole('img')).toHaveAttribute('src','/products/SV-RW-001.webp');
 await expect(gallery.getByText(/Illustrative product concept/)).toHaveCount(0);
 await expect(page.getByText('Product images are illustrations; actual packaging may differ.')).toBeVisible();
 await page.getByText('Compare available packs',{exact:true}).click();
 await expect(page.getByRole('table',{name:'Available pack prices'})).toContainText('₹1.95 / ml');
});

test('verified reviews recover, load older ratings and keep submissions pending',async({page})=>{
 let requests=0,submission;
 await page.route('**/api/reviews/product/TEST-ROSE*',route=>{
  if(!requests++)return route.fulfill({status:503,json:{}});
  const offset=Number(new URL(route.request().url()).searchParams.get('offset'));
  const items=Array.from({length:offset?1:10},(_,i)=>({id:String(offset+i),rating:offset?1:5,date:'2026-01-01T00:00:00Z',text:'Review number '+(offset+i+1)}));
  return route.fulfill({json:{summary:{count:11,average:4.6,distribution:[1,0,0,0,10]},items}});
 });
 await page.route('**/api/customer/reviews',route=>{
  submission=route.request().postDataJSON();
  return route.fulfill({status:201,json:{ok:true}});
 });
 await page.goto('/product/TEST-ROSE');
 await expect(page.locator('#product-title')).toHaveText('Fixture Rose');
 await page.locator('.sv-product-review-area').scrollIntoViewIfNeeded();
 const panel=page.getByRole('region',{name:'Verified purchase reviews'});
 await panel.getByRole('button',{name:'Retry reviews'}).click();
 await expect(panel.locator('.sv-review-summary')).toContainText('4.6 / 5');
 await expect(panel.locator('progress')).toHaveCount(5);
 await panel.getByText('Show more reviews').click();
 await expect(panel.locator('blockquote')).toHaveCount(11);
 await panel.getByText('Write a review of a delivered order').click();
 await panel.getByLabel('Your review').fill('A lovely floral fragrance.');
 const submit=panel.getByRole('button',{name:'Submit review'});
 await expect(submit).toBeDisabled();
 await panel.getByRole('combobox').selectOption('4');
 await submit.click();
 await expect(panel.getByText(/awaiting moderation/)).toBeVisible();
 expect(submission).toEqual({code:'TEST-ROSE',rating:4,text:'A lovely floral fragrance.'});
 await expect(panel.locator('blockquote')).toHaveCount(11);
});

test('compact catalogue keeps product actions accessible at phone and tablet widths',async({page})=>{
 await shop(page);
 for(const width of [320,768]){
  await page.setViewportSize({width,height:720});
  await expect(page.locator('.sv-tile .tile-heart').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  const small=await page.locator('.sv-tile :is(.tile-heart,.tile-packs button,.tile-action)').evaluateAll(nodes=>nodes.filter(n=>n.offsetWidth<44||n.offsetHeight<44).map(n=>[n.className,n.offsetWidth,n.offsetHeight]));
  expect(small).toEqual([]);
 }
});
test('keyboard search scrolls the selected suggestion into view and resets on Escape',async({page})=>{
 await page.setViewportSize({width:390,height:480});
 await page.route('**/api/products',route=>route.fulfill({json:{items:Array.from({length:6},(_,i)=>({...items[0],code:'TEST-'+i,name:'Fixture fragrance '+i}))}}));
 await page.goto('/');
 const input=page.getByRole('combobox',{name:'Search all products'});
 await input.fill('Fixture');
 await expect(page.getByRole('option')).toHaveCount(6);
 await input.press('ArrowUp');
 await expect(input).toHaveAttribute('aria-activedescendant','result-5');
 await expect.poll(()=>page.locator('#result-5').evaluate(node=>node.getBoundingClientRect().bottom<=node.parentElement.getBoundingClientRect().bottom+1)).toBe(true);
 await input.press('Escape');
 await expect(input).toHaveAttribute('aria-expanded','false');
 await expect(input).toBeFocused();
 await input.press('ArrowDown');
 await expect(input).toHaveAttribute('aria-activedescendant','result-0');
});

test('populated catalogue and product gallery fit supported widths',async({page})=>{
 test.setTimeout(120000);
 for(const width of [320,375,430,768,1024,1366,1920]){
  await page.setViewportSize({width,height:900});
  await shop(page);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
  await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
  await expect(page.getByRole('heading',{level:1,name:'Fixture Rose'})).toBeVisible();
  const gallery=page.getByRole('region',{name:'Product gallery'});
  await expect(gallery).toBeVisible();
  await page.getByRole('button',{name:'Show photo 2'}).click();
  await expect(page.getByRole('button',{name:'Show photo 2'})).toHaveAttribute('aria-pressed','true');
  const image=gallery.getByRole('img').first();
  await expect(image).toBeVisible();
  await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  const imageBounds=await image.boundingBox();
  expect(imageBounds.width).toBeGreaterThan(0);
  expect(imageBounds.x).toBeGreaterThanOrEqual(-1);
  expect(imageBounds.x+imageBounds.width).toBeLessThanOrEqual(width+1);
  const bounds=await gallery.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(-1);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
 }
});

test('mobile navigation opens, switches dropdowns and closes after selection',async({page})=>{
 test.setTimeout(60000);
 for(const width of [320,375,430]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  const toggle=page.locator('button.menu-trigger');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  const categories=nav.locator('summary').filter({hasText:'Categories'});
  await categories.click();
  await expect(categories.locator('..')).toHaveAttribute('open','');
  const account=nav.getByLabel('Customer menu',{exact:true});
  await account.click();
  await expect(categories.locator('..')).not.toHaveAttribute('open','');
  await expect(account.locator('..')).toHaveAttribute('open','');
  await nav.getByRole('link',{name:'Saved order references',exact:true}).click();
  await expect(page).toHaveURL(/#my-orders$/);
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
 }
});

test('keyboard navigation opens dropdowns and Escape restores trigger focus',async({page})=>{
 for(const width of [375,1366]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const toggle=page.locator('button.menu-trigger');
  if(await toggle.isVisible())await toggle.press('Enter');
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  for(const trigger of [nav.locator('summary').filter({hasText:'Categories'}),nav.getByLabel('Customer menu',{exact:true})]){
   await trigger.focus();
   await trigger.press('Enter');
   await expect(trigger.locator('..')).toHaveAttribute('open','');
   await trigger.press('Escape');
   await expect(trigger.locator('..')).not.toHaveAttribute('open','');
   await expect(trigger).toBeFocused();
  }
 }
});

test('product SEO metadata and private route cleanup',async({page})=>{
 await shop(page);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 await expect(page.getByRole('heading',{level:1,name:'Fixture Rose'})).toBeVisible();
 await expect(page).toHaveTitle('Fixture Rose | Sugandh Virasat');
 await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://sugandhvirasat.vercel.app/product/TEST-ROSE');
 await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content','product');
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','index,follow');
 const product=JSON.parse(await page.locator('#sv-schema').textContent());
 expect(product['@type']).toBe('Product');
 expect(product.sku).toBe('TEST-ROSE');
 const breadcrumb=JSON.parse(await page.locator('#sv-navigation-schema').textContent());
 expect(breadcrumb['@type']).toBe('BreadcrumbList');
 await page.goto('/#account');
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content','noindex,nofollow');
 await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
 await expect(page.locator('#sv-schema')).toHaveCount(0);
 await expect(page.locator('#sv-navigation-schema')).toHaveCount(0);
});

test('Phase 43: dropdown labels remain readable and menus stay inside desktop viewport',async({page})=>{
 for(const width of [801,1024,1100,1366,1920]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  await expect(nav).toBeVisible();
  if(width>=1100){
   const bounds=await nav.boundingBox();
   expect(Math.abs(bounds.x)).toBeLessThanOrEqual(1);
   expect(Math.abs(bounds.width-width)).toBeLessThanOrEqual(2);
  }
  for(const trigger of [nav.locator('summary').filter({hasText:'Categories'}),nav.locator('summary').filter({hasText:'Customer Support'}),nav.getByLabel('Customer menu',{exact:true})]){
   await trigger.hover();
   await trigger.click();
   const panel=trigger.locator('..').locator('.sv-customer-menu');
   await expect(panel).toBeVisible();
   const bounds=await panel.boundingBox();
   expect(bounds.x).toBeGreaterThanOrEqual(-1);
   expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
   expect(bounds.y+bounds.height).toBeLessThanOrEqual(901);
   if(width>=1100){
    const contrast=await trigger.evaluate(el=>{
     const lum=c=>{const values=c.match(/\d+/g).slice(0,3).map(n=>{const v=Number(n)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return values[0]*.2126+values[1]*.7152+values[2]*.0722};
     const style=getComputedStyle(el),a=lum(style.color),b=lum(style.backgroundColor);
     return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
   }
   await trigger.press('Escape');
   await expect(panel).not.toBeVisible();
  }
 }
});

test('Phase 49 hero keeps the shopping CTA in the compact campaign',async({page})=>{
 for(const width of [375,768,1366]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const image=page.locator('.sv-home-campaign .sv-cloud-campaign img');
  await expect(image).toBeVisible();
  await expect.poll(()=>image.evaluate(el=>el.complete&&el.naturalWidth>0)).toBe(true);
  await expect(image).toHaveCSS('object-fit',width>800?'cover':'contain');
  await expect(page.locator('.sv-home-campaign .sv-campaign-disclosure')).toHaveCount(0);
  await expect(page.locator('footer')).toContainText('Some imagery is AI-generated');
  const art=await image.boundingBox();
  const copy=await page.locator('.sv-home-campaign .hero-copy').boundingBox();
  if(width>800){
   expect(copy.x+copy.width).toBeLessThanOrEqual(art.x+1);
   expect(Math.abs(copy.y-art.y)).toBeLessThanOrEqual(1);
  }else{
   expect(copy.y).toBeGreaterThanOrEqual(art.y+art.height-1);
   expect(art.width/art.height).toBeCloseTo(16/9,1);
  }
  const cta=await page.getByRole('link',{name:/Explore collection/}).boundingBox();
  expect(cta.y+cta.height).toBeLessThanOrEqual(900);
 }
});

test('Phase 43: price, purchase and delivery precede secondary product information',async({page})=>{
 await shop(page);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 const price=page.locator('.modal-price'),purchase=page.locator('.sv-product-purchase-actions'),delivery=page.locator('.sv-product-delivery'),details=page.locator('.sv-order-guide');
 await expect(purchase).toBeVisible();
 const precedes=(a,b)=>a.evaluate((el,selector)=>Boolean(el.compareDocumentPosition(document.querySelector(selector))&Node.DOCUMENT_POSITION_FOLLOWING),b);
 expect(await precedes(price,'.sv-product-purchase-actions')).toBe(true);
 expect(await precedes(price,'.sv-product-delivery')).toBe(true);
 expect(await precedes(delivery,'.sv-product-purchase-actions')).toBe(true);
 expect(await precedes(purchase,'.sv-order-guide')).toBe(true);
 expect(await precedes(delivery,'.sv-order-guide')).toBe(true);
 await page.getByRole('button',{name:'Increase product quantity'}).click();
 await expect(page.getByRole('button',{name:/Add 2 to bag/})).toBeEnabled();
 await expect(page.locator('.sv-product-total')).toContainText('400');
 await expect(details).toBeVisible();
});

test('Phase 44: PIN input and purchase controls fit phone, tablet and desktop; keyboard check works',async({page})=>{
 await page.route('**/api/shipping/check?*',route=>route.fulfill({json:{available:true,shipping:0}}));
 await page.goto('/product/TEST-ROSE');
 const form=page.locator('.sv-product-delivery'), input=form.getByLabel('Check delivery to your PIN code');
 const check=form.getByRole('button',{name:'Check',exact:true});
 await expect(input).toBeVisible();
 for(const width of [320,390,768,1024,1366]){
  await page.setViewportSize({width,height:900});
  const [field,button,panel]=await Promise.all([input.boundingBox(),check.boundingBox(),form.boundingBox()]);
  expect(field.width).toBeGreaterThanOrEqual(140);
  expect(field.height).toBeGreaterThanOrEqual(44);
  expect(button.height).toBeGreaterThanOrEqual(44);
  for(const b of [field,button]){
   expect(b.x).toBeGreaterThanOrEqual(panel.x-1);
   expect(b.x+b.width).toBeLessThanOrEqual(panel.x+panel.width+1);
  }
  for(const action of await page.locator('.sv-product-purchase-actions button').all()){
   const b=await action.boundingBox();expect(b.height).toBeGreaterThanOrEqual(44);expect(b.x+b.width).toBeLessThanOrEqual(width+1);
  }
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 }
 await expect(check).toBeDisabled();
 await input.fill('201307');await input.press('Tab');await expect(check).toBeFocused();
 await check.press('Enter');
 await expect(form.getByRole('status')).toContainText('Delivery date unavailable');
 await expect(form.getByRole('link',{name:'Ask about delivery timing'})).toBeVisible();
 await page.route('**/api/shipping/check?*',route=>route.fulfill({json:{available:true,shipping:0,minDays:2,maxDays:4}}));
 await input.fill('110001');await check.click();
 await expect(form.getByRole('status')).toContainText('Estimated delivery');
 await expect(form.getByRole('link',{name:'Ask about delivery timing'})).toHaveCount(0);
 await input.fill('110');await expect(form.getByRole('status')).toHaveCount(0);
 await expect(check).toBeDisabled();
});

test('premium storefront consolidates repeated homepage and header controls',async({page})=>{
 const roseWater={...base,code:'TEST-WATER',name:'Fixture Rose Water',category:'Rose Water'};
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[...items,roseWater]}}));
 await page.goto('/');
 await expect(page.locator('.sv-home-campaign .hero-actions a')).toHaveCount(1);
 await expect(page.locator('.sv-home-service-strip,.sv-scent-discovery,.sv-retail-policy-links')).toHaveCount(0);
 const nav=page.getByRole('navigation',{name:'Main navigation'});
 const menu=page.locator('button.menu-trigger');
 if(await menu.isVisible())await menu.click();
 await expect(page.locator('.sv-header-shortcuts a[href="#account"]')).toHaveCount(0);
 await nav.locator('summary').filter({hasText:'Categories'}).click();
 await expect(nav.getByRole('link',{name:'Gulab Jal · Rose Water'})).toBeVisible();
 await nav.getByRole('link',{name:'Gulab Jal · Rose Water'}).click();
 await expect(cards(page)).toHaveText(['Fixture Rose Water']);
 await expect(page.locator('.collection-tools input[type=search]')).toHaveCount(0);
 await expect(page.getByRole('combobox',{name:'Search all products'})).toHaveCount(1);
});

test('editorial filters retain selected criteria when collapsed',async({page})=>{
 await shop(page);
 const refine=page.locator('.sv-refine-filters');
 await expect(refine).not.toHaveAttribute('open','');
 await refine.locator('summary').click();
 await refine.getByRole('checkbox',{name:'In stock'}).check();
 await expect(cards(page)).toHaveText(['Fixture Rose','Fixture Oud']);
 await refine.locator('summary').click();
 await expect(refine.locator('summary')).toContainText('Active');
 await expect(cards(page)).toHaveText(['Fixture Rose','Fixture Oud']);
 await page.getByRole('group',{name:'Filter by product category'}).getByRole('button',{name:'Woody',exact:true}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText('Woody collection.');
 await expect(cards(page)).toHaveText(['Fixture Oud']);
 await page.getByRole('button',{name:'Reset catalogue filters'}).click();
 await expect(cards(page)).toHaveCount(3);
});

test('original editorial imagery supports category discovery without replacing product images',async({page})=>{
 await page.goto('/');
 const attar=page.locator('.sv-retail-category').filter({hasText:'Attar'});
 await expect(attar).toBeVisible();
 const artwork=attar.locator('img');
 await artwork.scrollIntoViewIfNeeded();
 await expect(artwork).toHaveAttribute('src','/campaign/palace-attar.webp');
 await expect.poll(()=>artwork.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 await attar.click();
 await expect(cards(page)).toHaveCount(3);
 await page.getByRole('group',{name:'Filter by product category'}).getByRole('button',{name:'Floral',exact:true}).click();
 await expect(page.locator('.sv-collection-heading img')).toHaveAttribute('src','/campaign/editorial-floral.webp');
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 const editorial=page.getByRole('figure',{name:'Illustrative scent inspiration'});
 await expect(editorial.locator('img')).toHaveAttribute('alt',/illustrative fragrance mood/);
 await editorial.scrollIntoViewIfNeeded();
 await expect.poll(()=>editorial.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 await expect(page.locator('.sv-photos img').first()).toHaveAttribute('src',items[0].imageUrl);
});


test('reference homepage shows four collection cards and real signature product navigation',async({page})=>{
 const extras=[{...base,code:'TEST-WATER',name:'Fixture Rose Water',category:'Rose Water'},{...base,code:'TEST-DHOOP',name:'Fixture Dhoop',category:'Dhoop Batti'},{...base,code:'TEST-AGAR',name:'Fixture Incense',category:'Agarbatti'}];
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[...items,...extras]}}));
 await page.goto('/');
 await expect(page.locator('.sv-retail-category strong')).toHaveText(['Attar','Gulab Jal','Dhoop Batti','Agarbatti']);
 await expect(page.locator('.sv-signature-card')).toHaveCount(4);
 const heritage=page.locator('.sv-retail-editorial .sv-editorial-collection');
 const story=await page.locator('.sv-retail-editorial').boundingBox();
 const art=await heritage.boundingBox();
 expect(art.width).toBeGreaterThan(story.width*.45);
 expect(art.width).toBeLessThanOrEqual(story.width+1);
 await expect(page.locator('.sv-retail-category strong').first()).toHaveCSS('text-align','center');
 await page.locator('.sv-retail-category').filter({hasText:'Gulab Jal'}).click();
 await expect(cards(page)).toHaveText(['Fixture Rose Water']);
 await page.goto('/');
 await page.locator('.sv-signature-card a').first().click();
 await expect(page.locator('#product-title')).toBeVisible();
 await expect(page.locator('.sv-photos img').first()).toBeVisible();
});

test('premium detail has one responsive purchase dock and wishlist, with stock-aware actions',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/product/TEST-ROSE');
 const dock=page.locator('.sv-purchase-dock');
 await expect(dock).toBeVisible();
 await expect(dock).toHaveCSS('position','fixed');
 await expect(page.getByRole('button',{name:'Buy now',exact:true})).toHaveCount(1);
 const nav=page.getByRole('navigation',{name:'Mobile shopping shortcuts'});
 await expect(nav).toBeHidden();
 const dockBox=await dock.boundingBox();
 expect(dockBox.y+dockBox.height).toBeCloseTo(844,0);
 await expect(dock).toContainText('₹200');
 const wishlist=page.getByRole('button',{name:'Save to wishlist'});
 await wishlist.click();
 await expect(page.getByRole('button',{name:'Remove from wishlist'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Increase product quantity'}).click();
 await expect(dock).toContainText('₹400');
 await expect(dock).toContainText('Qty 2');
 const sizes=page.getByRole('group',{name:'Choose pack / bottle size'});
 await sizes.getByRole('button',{name:'6 ml',exact:true}).click();
 await expect(nav).toBeVisible();
 await expect(dock).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Buy now',exact:true})).toHaveCount(0);
 await sizes.getByRole('button',{name:'3 ml',exact:true}).click();
 await expect(dock).toContainText('₹200');
 await page.setViewportSize({width:1366,height:900});
 await expect(dock).toHaveCSS('position','static');
 await expect(page.locator('.sv-zoom img')).toHaveCSS('object-fit','contain');
 const facts=page.locator('.sv-product-facts-panel');
 await expect(facts).toHaveAttribute('open','');
 await facts.locator('summary').click();
 await expect(facts).not.toHaveAttribute('open','');
 await page.goto('/product/TEST-MUSK');
 await expect(page.getByRole('heading',{name:'Fixture Musk'})).toBeVisible();
 await expect(dock).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Save to wishlist'})).toBeVisible();
});

test('generated product gallery removes captions, preserves four photos and respects merchant images',async({page})=>{
 const rose={...items[0],code:'SV-001',name:'Gulab-e-Shahi',imageUrl:'',gallery:[]};
 const other={...items[1],code:'SV-006',name:'Oud-e-Sultan',category:'Woody'};
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[rose,other]}}));
 await page.goto('/product/SV-001');
 const gallery=page.getByRole('region',{name:'Product gallery'});
 await expect(gallery.getByText(/AI-generated|Tap photo to zoom|Scroll to explore/)).toHaveCount(0);
 await expect(gallery.getByText('Full screen',{exact:true})).toHaveCount(0);
 await expect(page.locator('.sv-image-disclosure')).toBeVisible();
 const thumbnails=gallery.getByRole('button',{name:/^Show photo/});
 const count=await thumbnails.count();
 expect(count).toBe(4);
 for(const width of [320,375,430]){
  await page.setViewportSize({width,height:800});
  await expect.poll(()=>gallery.getByRole('button',{name:'Full screen'}).evaluate(button=>{
   const r=button.getBoundingClientRect(),image=button.closest('.sv-gallery-image-area').getBoundingClientRect();
   return r.width>=44&&r.height>=44&&r.left>=image.left&&r.right<=image.right&&r.top>=image.top&&r.bottom<=image.bottom;
  })).toBe(true);
  await expect.poll(()=>gallery.locator('.gallery-rail button').evaluateAll(buttons=>buttons.every(button=>{
   const rect=button.getBoundingClientRect();
   return rect.left>=0&&rect.right<=innerWidth&&rect.width>=40;
  }))).toBe(true);
 }
 await page.setViewportSize({width:1280,height:900});
 for(let i=0;i<count;i++){
  await thumbnails.nth(i).click();
  await expect(gallery.locator('.sv-zoom img')).toHaveAttribute('src',i===0?'/products/SV-001.webp':/\/products\/gallery\/SV-001-/);
  await expect.poll(()=>gallery.locator('.sv-zoom img').evaluate(i=>i.complete&&i.naturalWidth>0)).toBe(true);
 }
 await gallery.getByRole('button',{name:'Full screen'}).click();
 const dialog=page.getByRole('dialog',{name:'Gulab-e-Shahi gallery'});
 await expect(dialog).toBeVisible();
 await expect(dialog.getByText(/AI-generated concept/)).toHaveCount(0);
 await expect(dialog.locator('.sv-screen-reader')).toContainText('4 / 4');
 await dialog.getByRole('button',{name:'Previous image'}).click();
 await expect(dialog.locator('.sv-screen-reader')).toContainText('3 / 4');
 await page.keyboard.press('Escape');
 await page.goto('/product/SV-006');
 await expect(gallery.locator('.sv-zoom img')).toHaveAttribute('src',other.imageUrl);
 await expect(gallery.getByRole('button',{name:/^Show photo/})).toHaveCount(2);
 await expect(gallery.getByText(/AI-generated/)).toHaveCount(0);
 await expect(page.locator('.sv-image-disclosure')).toHaveCount(0);
});

test('only home requests the default hero on a fresh page',async({page})=>{
 const images=[];
 page.on('request',request=>{
  if(request.url().includes('/campaign/palace-hero'))images.push(request.url());
 });
 await shop(page);
 expect(images).toEqual([]);
 await page.goto('/');
 await expect(page.locator('.sv-reference-hero-photo')).toBeVisible();
 await expect.poll(()=>images.length).toBe(1);
});

test('signature shopping shows orderable pricing and saves without navigating',async({page})=>{
 const rose={...items[0],code:'SV-001',availability:{'3 ml':false,'6 ml':true},maxOrderQuantity:{'3 ml':0,'6 ml':3}};
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[rose,...items.slice(1)]}}));
 await page.goto('/');
 const card=page.locator('.sv-signature-card').filter({hasText:'Fixture Rose'});
 await expect(card.locator('.sv-signature-meta')).toContainText('₹350');
 await expect(card.locator(".sv-signature-packs")).toHaveText("6 ml");
 await card.getByRole('button',{name:'Save Fixture Rose to wishlist'}).click();
 await expect(card.getByRole('button')).toHaveAttribute('aria-pressed','true');
 for(const width of [320,390,768,1366]){
  await page.setViewportSize({width,height:840});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  const save=await card.getByRole('button').boundingBox();
  expect(save.width).toBeGreaterThanOrEqual(44);
 }
 await page.getByRole('link',{name:'Shop all fragrances'}).click();
 await expect(cards(page)).toHaveCount(3);
 await expect(page.getByRole('button',{name:'Remove Fixture Rose from wishlist'})).toHaveAttribute('aria-pressed','true');
});

test('catalogue cards retain the bag count across pack choices',async({page})=>{
 const rose={...items[0],availability:{'3 ml':true,'6 ml':true},maxOrderQuantity:{'3 ml':2,'6 ml':2}};
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[rose]}}));
 await page.goto('/#shop');
 const tile=page.locator('.sv-tile').first();
 for(const [size,price,count] of [['3 ml','₹200',1],['6 ml','₹350',2]]){
  await tile.getByRole('button',{name:size,exact:true}).click();
  await expect(tile.locator('.tile-price')).toContainText(price+' / '+size);
  if(count===2)await expect(tile.locator('.tile-meta a')).toHaveText('1 in bag');
  await tile.getByRole('button',{name:'Add to bag'}).click();
  await expect(tile.locator('.tile-meta a')).toHaveText(count+' in bag');
 }
});

test('Phase 49 preserves all four gallery views on narrow and wide screens',async({page})=>{
 const four={...items[0],gallery:[photo('green'),photo('blue'),photo('gold')]};
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[four]}}));
 for(const width of [320,390,768,1366]){
  await page.setViewportSize({width,height:900});
  await page.goto('/product/TEST-ROSE');
  const gallery=page.getByRole('region',{name:'Product gallery'});
  await expect(gallery.getByRole('button',{name:/Show photo/})).toHaveCount(4);
  for(let i=1;i<=4;i++){
   const button=gallery.getByRole('button',{name:'Show photo '+i,exact:true});
   await button.click();
   await expect(button).toHaveAttribute('aria-pressed','true');
   await expect(gallery.locator('.sv-zoom img')).toHaveAttribute('alt','Fixture Rose view '+i);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 }
});

test('Phase 50 pack choices expose prices and unavailable stock without changing gallery',async({page})=>{
 await shop(page);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 const packs=page.getByRole('group',{name:'Choose pack / bottle size'});
 const first=packs.getByRole('button',{name:'3 ml',exact:true});
 const second=packs.getByRole('button',{name:'6 ml',exact:true});
 await expect(first).toContainText('₹200');
 await expect(second).toContainText('₹350');
 await expect(second).toContainText('Unavailable');
 await expect(second).toHaveAccessibleDescription(/₹350.*Unavailable/);
 await second.click();
 await expect(second).toHaveAttribute('aria-pressed','true');
 await expect(page.getByRole('button',{name:'Show photo 2'})).toBeVisible();
 await expect(page.getByRole('button',{name:/Buy now/i})).toHaveCount(0);
 await expect(page.getByRole('navigation',{name:'Breadcrumb'}).locator('[aria-current=page]')).toHaveText('Fixture Rose');
});

test('Phase 52 direct product CSS preserves gallery controls and restores full styles',async({page})=>{
 const requests=[];
 page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('.css'))requests.push(new URL(req.url()).pathname)});
 await page.goto('/product/TEST-ROSE');
 await expect(page.getByRole('heading',{name:'Fixture Rose'})).toBeVisible();
 expect(requests.filter(url=>/\/assets\/route-product-[^/]+\.css$/.test(url))).toHaveLength(1);
 expect(requests.filter(url=>/\/assets\/index-[^/]+\.css$/.test(url))).toHaveLength(0);
 await page.getByRole('button',{name:'Show photo 2'}).click();
 await expect(page.getByRole('button',{name:'Show photo 2'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('navigation',{name:'Breadcrumb'}).getByRole('link',{name:'Shop'}).click();
 await expect(page.locator('.collection-page')).toBeVisible();
 expect(requests.filter(url=>/\/assets\/index-[^/]+\.css$/.test(url))).toHaveLength(1);
});

for(const [name,path,heading] of [['home','/','Fragrance rooted in heritage.'],['product','/product/TEST-ROSE','Fixture Rose']]){
 test('Phase 52 '+name+' optimized styles agree with the full styles on rendered content',async({page})=>{
  await page.goto(path);
  await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  if(name==='home')await expect(page.locator('.sv-signature-card').first()).toBeVisible();
  const differences=await page.evaluate(async()=>{
   const nodes=[...document.querySelectorAll('.site *')].filter(el=>el.getClientRects().length);
   const properties=['display','position','color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','textAlign','paddingTop','paddingRight','paddingBottom','paddingLeft','marginTop','marginBottom','borderTopWidth','borderTopColor','borderRadius','overflowX','overflowY','gap','gridTemplateColumns','flexDirection','alignItems','justifyContent','objectFit','aspectRatio'];
   const snapshot=el=>{const css=getComputedStyle(el);return properties.map(p=>css[p])};
   const before=nodes.map(snapshot);
   await window.svRouteStyles.ensure('shop');
   return nodes.flatMap((el,i)=>{if(!el.isConnected)return [];const after=snapshot(el);return properties.flatMap((property,j)=>before[i][j]===after[j]?[]:[{selector:el.tagName+'.'+String(el.className).slice(0,80),property,before:before[i][j],after:after[j]}])});
  });
  expect(differences).toEqual([]);
 });
}

test('full screen swipe, keyboard navigation and zoom',async({page})=>{
 await shop(page);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 const open=page.getByRole('button',{name:'Full screen'});
 await open.click();
 const dialog=page.getByRole('dialog');
 const image=dialog.getByRole('img');
 await expect(image).toHaveAttribute('alt',/view 1/);
 const area=dialog.locator('.sv-large-view');
 await area.dispatchEvent('touchstart',{touches:[{identifier:1,clientX:200,clientY:50}]});
 await area.dispatchEvent('touchend',{changedTouches:[{identifier:1,clientX:60,clientY:55}]});
 await expect(image).toHaveAttribute('alt',/view 2/);
 await dialog.getByRole('button',{name:'Zoom in'}).click();
 await area.press('ArrowLeft');
 await expect(image).toHaveAttribute('alt',/view 2/);
 await dialog.getByRole('button',{name:'Reset zoom'}).click();
 await page.keyboard.press('ArrowLeft');
 await expect(image).toHaveAttribute('alt',/view 1/);
 await page.keyboard.press('Escape');
 await expect(dialog).toHaveCount(0);
});

test('compact phones keep four views and product title above the purchase bar',async({page})=>{
 const rose={...items[0],code:'SV-001',name:'Gulab-e-Shahi',imageUrl:'',gallery:[]};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[rose]}}));
 await page.goto('/product/SV-001');
 await expect(page.locator('.gallery-rail button')).toHaveCount(6);
 for(const [width,height] of [[320,640],[375,850],[390,844],[430,932]]){
  await page.setViewportSize({width,height});
  await expect.poll(()=>page.evaluate(()=>{
   const bar=document.querySelector('.sv-purchase-dock').getBoundingClientRect();
   const buttons=Array.from(document.querySelectorAll('.gallery-rail button'),b=>b.getBoundingClientRect());
   return buttons.every(b=>b.left>=0&&b.right<=innerWidth&&b.bottom<=bar.top&&Math.abs(b.y+b.height/2-buttons[0].y-buttons[0].height/2)<2)
    &&document.querySelector('h1').getBoundingClientRect().bottom<=bar.top;
  }),{message:'Gallery and heading at '+width}).toBe(true);
 }
});

test('home catalogue link, category scrolling and independent filter removal',async({page})=>{
 await page.setViewportSize({width:375,height:850});
 await page.goto('/');
 await page.locator('.sv-view-catalogue').click();
 await expect(cards(page)).toHaveCount(3);
 await page.getByRole('button',{name:'More categories',exact:true}).click();
 await expect(page.getByRole('button',{name:'Previous categories',exact:true})).toBeEnabled();
 await page.locator('.sv-refine-filters summary').click();
 await page.getByRole('checkbox',{name:'In stock'}).check();
 await page.locator('.sv-price-range input').last().fill('250');
 await page.locator('.sv-refine-filters summary').click();
 await expect(cards(page)).toHaveCount(1);
 await page.getByRole('button',{name:'Remove maximum price'}).click();
 await expect(cards(page)).toHaveCount(2);
 await page.getByRole('button',{name:'Remove stock filter'}).click();
 await expect(cards(page)).toHaveCount(3);
});

test('gallery keeps original photos when responsive files fail and centers keyboard zoom',async({page})=>{
 const rose={...items[0],code:'SV-001',name:'Gulab-e-Shahi',imageUrl:'',gallery:[]};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[rose]}}));
 await page.route('**/products/responsive/**',r=>r.abort());
 await page.goto('/product/SV-001');
 const gallery=page.locator('.sv-photos');
 const viewer=gallery.locator('.sv-zoom');
 await expect(gallery.getByRole('button',{name:/^Show photo/})).toHaveCount(4);
 await viewer.press('End');
 await expect(gallery.getByRole('button',{name:'Show photo 4'})).toHaveAttribute('aria-pressed','true');
 await viewer.press('Home');
 await expect.poll(()=>viewer.locator('img').evaluate(i=>i.currentSrc.endsWith('/products/SV-001.webp')&&i.naturalWidth>0)).toBe(true);
 await viewer.press('Enter');
 await expect.poll(()=>viewer.evaluate(el=>el.scrollLeft>0&&el.scrollTop>0)).toBe(true);
 await viewer.press('Escape');
 await expect(viewer).toHaveAttribute('aria-pressed','false');
});

test('pack filter selects an available pack and mobile Shop returns to the top without resetting it',async({page})=>{
 await page.setViewportSize({width:375,height:700});
 await shop(page);
 await page.locator('.sv-refine-filters summary').click();
 const packs=page.getByLabel('Available pack',{exact:true});
 await expect(packs.locator('option')).toHaveText(['All sizes','3 ml']);
 await packs.selectOption({label:'3 ml'});
 await expect(cards(page)).toHaveCount(2);
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await page.getByRole('navigation',{name:'Mobile shopping shortcuts'}).getByRole('link',{name:'Shop',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBe(0);
 await expect(packs).toHaveValue('3 ml');
 await page.getByRole('button',{name:'Remove pack filter'}).click();
 await expect(cards(page)).toHaveCount(3);
});

test('home orders distinct selections and shows only verified feedback',async({page})=>{
 const fresh={...items[0],code:'TEST-FRESH',name:'New Rose',createdAt:'2026-01-01'};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[...items,fresh]}}));
 await page.route('**/api/storefront/bestsellers',r=>r.fulfill({json:{codes:['TEST-MUSK','TEST-OUD','TEST-OUD','REMOVED']}}));
 const review={id:'one',code:'TEST-OUD',date:'2026-01-03T10:30:00Z',rating:5,text:'Warm and woody',verifiedPurchase:true};
 await page.route('**/api/reviews/highlights',r=>r.fulfill({json:{items:[review,{...review,id:'two',verifiedPurchase:false,text:'Unverified'}]}}));
 await page.goto('/');
 await expect(page.locator('.sv-home-shelf h3')).toHaveText(['Fixture Oud','New Rose']);
 await page.locator('.sv-retail-editorial').scrollIntoViewIfNeeded();
 await expect(page.locator('.sv-review-card p')).toHaveText(['Warm and woody']);
 await expect(page.locator('.sv-review-card small')).toContainText('2026');
 await expect(page.locator('.sv-review-card').getByRole('img',{name:'5 out of 5 stars'})).toBeVisible();
 await expect(page.getByText('Ranked by units delivered.')).toHaveCount(1);
 await expect(page.locator('#sv-main h2').filter({hasText:/Signature Fragrances|Bestselling products|New arrivals|Verified customer reviews|Our Kannauj heritage|Frequently asked questions/i})).toHaveText(['Signature Fragrances','Bestselling products','New arrivals','Verified customer reviews','Our Kannauj heritage','Frequently asked questions']);
});

test('price limits follow the selected sellable pack',async({page})=>{
 const rose={...items[0],availability:{'3 ml':true,'6 ml':true},maxOrderQuantity:{'3 ml':3,'6 ml':2}};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[rose,...items.slice(1)]}}));
 await shop(page);
 await page.locator('.sv-refine-filters summary').click();
 await page.getByLabel('Available pack',{exact:true}).selectOption({label:'6 ml'});
 const max=page.locator('.sv-price-range input').last();
 await max.fill('300');
 await expect(cards(page)).toHaveCount(0);
 await max.fill('350');
 await expect(cards(page)).toHaveText(['Fixture Rose']);
});

test('shoppers can remove a query and a sort independently of stock filters',async({page})=>{
 await shop(page);
 const search=page.getByRole('combobox',{name:'Search all products'});
 await search.fill('rose');
 await search.press('Enter');
 await page.getByLabel('Sort products').selectOption('price-desc');
 await page.locator('.sv-refine-filters summary').click();
 await page.getByLabel('In stock').check();
 await expect(cards(page)).toHaveCount(1);
 await page.getByRole('button',{name:'Remove search filter'}).click();
 await expect(cards(page)).toHaveText(['Fixture Oud','Fixture Rose']);
 await page.getByRole('button',{name:'Reset sort order'}).click();
 await expect(cards(page)).toHaveText(['Fixture Rose','Fixture Oud']);
 await expect(page.getByLabel('In stock')).toBeChecked();
});

test('unsupported PIN offers help and clears feedback when edited',async({page})=>{
 await page.route('**/api/shipping/check?*',r=>r.fulfill({json:{available:false,reason:'Outside coverage'}}));
 await page.goto('/product/TEST-ROSE');
 const pin=page.getByLabel('Check delivery to your PIN code');
 await pin.fill('110001');
 await pin.press('Enter');
 await expect(pin).toHaveAccessibleDescription(/Outside coverage/);
 await expect(page.locator('#product-pin-result a')).toHaveAttribute('href','#contact');
 await expect(page.getByRole('button',{name:'Buy now'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Add 1 to bag'})).toBeEnabled();
 await page.getByRole('button',{name:'Change PIN'}).click();
 await expect(pin).toBeFocused();
 await pin.fill('201307');
 await expect(page.locator('#product-pin-result')).toHaveCount(0);
});

test('attar spellings work in live search with a second fragrance term',async({page})=>{
 await shop(page);
 const search=page.getByRole('combobox',{name:'Search all products'});
 await search.fill('ittar rose');
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await search.fill('attar');
 await search.press('Escape');
 await expect(cards(page)).toHaveCount(3);
});

test('chosen pack survives navigation and reload and reaches the enquiry inbox request',async({page})=>{
 const rose={...items[0],availability:{'3 ml':true,'6 ml':true},maxOrderQuantity:{'3 ml':3,'6 ml':2}};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[rose,...items.slice(1)]}}));
 await page.route('**/api/storefront-config',r=>r.fulfill({json:{enquiryEmail:true}}));
 let enquiry;
 await page.route('**/api/enquiries',r=>{
  enquiry=r.request().postDataJSON();
  return r.fulfill({status:201,json:{ok:true}});
 });
 await shop(page);
 await page.locator('.sv-refine-filters summary').click();
 await page.getByLabel('Available pack',{exact:true}).selectOption({label:'6 ml'});
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await cards(page).getByRole('link',{name:'Fixture Rose'}).click();
 const chosen=page.getByRole('group',{name:'Choose pack / bottle size'}).getByRole('button',{name:'6 ml',exact:true});
 await expect(chosen).toHaveAttribute('aria-pressed','true');
 await page.reload();
 await expect(chosen).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.modal-price')).toContainText('₹350');
 await page.locator('.sv-order-guide summary').click();
 await page.getByRole('link',{name:'Ask about ingredients or packaging'}).click();
 const form=page.locator('.enquiry-form');
 await expect(form.getByRole('combobox',{name:'Product',exact:true})).toHaveValue(rose.code);
 await expect(form.getByRole('combobox',{name:'Pack size',exact:true})).toHaveValue('6 ml');
 await form.getByLabel('Your name').fill('Fixture Shopper');
 await form.getByLabel('Reply by').selectOption('email');
 await form.getByLabel('Your message').fill('Does it include a box?');
 await form.getByRole('button',{name:/Send enquiry/}).click();
 expect(enquiry).toBeUndefined();
 await form.getByLabel('Email address').fill('buyer@example.invalid');
 await form.getByRole('button',{name:/Send enquiry/}).click();
 await expect(page.locator('.contact-card [role=status]')).toContainText('reply by email');
 expect(enquiry).toMatchObject({email:'buyer@example.invalid',phone:'',items:[{name:rose.name,code:rose.code,size:'6 ml'}]});
});

test('legacy enquiries open the product selector without an enquiry bag',async({page})=>{
 await page.goto('/#enquiry');
 const form=page.locator('.enquiry-form');
 await form.getByRole('combobox',{name:'Product',exact:true}).selectOption('TEST-ROSE');
 await expect(form.getByRole('combobox',{name:'Pack size',exact:true})).toHaveValue('');
 await expect(form.getByLabel('WhatsApp number')).toBeVisible();
 await expect(form.getByLabel('Reply by')).toHaveCount(0);
});

test('filtered links survive reload, Back and clear without losing the selected pack',async({page})=>{
 await shop(page);
 await page.getByRole('group',{name:'Filter by product category'}).getByRole('button',{name:'Floral',exact:true}).click();
 await page.getByLabel('Sort products').selectOption('price-desc');
 await page.locator('.sv-refine-filters summary').click();
 await page.getByLabel('Available pack',{exact:true}).selectOption('3 ml');
 await page.getByLabel('In stock').check();
 await page.locator('.sv-price-range input').last().fill('220');
 await expect(page).toHaveURL(/#shop\?category=Floral&pack=3\+ml&sort=price-desc&cod=1&max=220$/);
 const original=page.url();
 await page.reload();
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await expect(page.getByRole('button',{name:'Remove pack filter'})).toContainText('3 ml');
 await expect(page.getByLabel('Sort products')).toHaveValue('price-desc');
 await cards(page).getByRole('link').click();
 await expect(page.locator('.modal-price')).toContainText('3 ml');
 await page.goBack();
 await expect(page).toHaveURL(original);
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await page.getByRole('button',{name:'Reset catalogue filters'}).click();
 await expect(page).toHaveURL(/#shop$/);
 await expect(cards(page)).toHaveCount(3);
});

test('public routes get distinct canonical links and private pages clear them',async({page})=>{
 for(const key of ['shop','about','contact','gallery','shipping-policy','return-policy','privacy-policy']){
  await page.goto('/#'+key);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://sugandhvirasat.vercel.app/'+key);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content','https://sugandhvirasat.vercel.app/'+key);
  await expect(page.locator('#sv-main h1').first()).toBeVisible();
 }
 await page.goto('/#wishlist');
 await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex,nofollow');
});

test('a stale shared pack cannot silently show products priced for other sizes',async({page})=>{
 await page.goto('/#shop?pack=12+ml');
 await expect(page.getByText(/selected pack is no longer available/)).toBeVisible();
 await expect(cards(page)).toHaveCount(0);
 await page.getByRole('button',{name:'Remove unavailable pack'}).click();
 await expect(cards(page)).toHaveCount(3);
});

test('all sizes price range opens the matching variant and respects an explicit pack',async({page})=>{
 const rose={...items[0],sizes:['3 ml','12 ml'],prices:{'3 ml':150,'12 ml':580},availability:{'3 ml':true,'12 ml':true},maxOrderQuantity:{'3 ml':3,'12 ml':2}};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[rose]}}));
 await page.goto('/#shop');
 await page.locator('.sv-refine-filters summary').click();
 const bounds=page.locator('.sv-price-range input');
 await bounds.first().fill('500');
 await bounds.last().fill('600');
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await expect(page.locator('.sv-tile .tile-price')).toContainText('₹580');
 await expect(page.getByRole('button',{name:'12 ml',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByLabel('Available pack',{exact:true}).selectOption('3 ml');
 await expect(cards(page)).toHaveCount(0);
 await page.getByRole('button',{name:'Remove pack filter'}).click();
 await cards(page).getByRole('link').click();
 await expect(page.locator('.modal-price')).toContainText('12 ml');
 await expect(page.locator('.modal-price')).toContainText('₹580');
});

test('joined rose water names agree in suggestions and search results',async({page})=>{
 const water={...items[0],code:'SV-RW-001',name:'Gulab Jal — Rose Water',category:'Rose Water'};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[water,...items]}}));
 await page.goto('/#shop');
 const search=page.getByRole('combobox',{name:'Search all products'});
 for(const text of ['rosewater','gulabjal']){
  await search.fill(text);
  await expect(page.getByRole('option',{name:/Gulab Jal/})).toBeVisible();
  await expect(cards(page)).toHaveText([water.name]);
  await search.press('Escape');
 }
});

test('unit costs follow the selected pack and distinguish dhoop sticks from the cone illustration',async({page})=>{
 const product={...base,name:'Dhoop Batti — Classic',code:'SV-DB-001',category:'Dhoop Batti',imageUrl:'',gallery:[],
  sizes:['20 sticks','10 cones'],prices:{'20 sticks':100,'10 cones':50},availability:{'20 sticks':true,'10 cones':true},maxOrderQuantity:{'20 sticks':3,'10 cones':3}};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[product]}}));
 await page.goto('/product/SV-DB-001');
 const packs=page.getByRole('group',{name:'Choose pack / bottle size'});
 await expect(packs.getByRole('button',{name:'10 cones'})).toHaveAccessibleDescription('₹50 · ₹5 / cone');
 await page.getByRole('button',{name:'Show photo 3'}).click();
 const sticks=packs.getByRole('button',{name:'20 sticks'});
 await expect(sticks).toContainText('₹5 / stick');
 await sticks.click();
 await expect(page.locator('.sv-image-disclosure')).toContainText('You selected incense sticks.');
 await expect(page.getByRole('button',{name:'Show photo 3'})).toHaveAttribute('aria-pressed','true');
 await page.getByText('Compare available packs',{exact:true}).click();
 await expect(page.locator('.sv-compare tr[aria-current=true] th')).toHaveText('20 sticks');
});

test('broken merchant media falls back to matching illustrations only',async({page})=>{
 const product={...items[0],code:'SV-001',name:'Gulab-e-Shahi',imageUrl:'/unavailable-cover.jpg',gallery:[]};
 await page.route('**/unavailable-cover.jpg',route=>route.abort());
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[product]}}));
 await page.goto('/#shop');
 await expect(page.locator('.sv-tile img.product-image')).toHaveAttribute('src','/products/SV-001.webp');
 await page.goto('/product/SV-001');
 await expect(page.locator('.sv-image-disclosure')).toBeVisible();
 await expect(page.locator('.gallery-rail img')).toHaveCount(4);
 product.name='New fragrance';
 await page.reload();
 await expect(page.locator('#product-title')).toHaveText(product.name);
 await expect(page.getByRole('img',{name:'Illustrative bottle for New fragrance'})).toBeVisible();
 await expect(page.locator('img[src*="/products/SV-001"]')).toHaveCount(0);
});

test('mobile gallery reserves the original for zoom and desktop offers a sharper cover',async({page})=>{
 const rose={...items[0],code:'SV-001',name:'Gulab-e-Shahi',imageUrl:'',gallery:[]};
 await page.route('**/api/products*',r=>r.fulfill({json:{items:[rose]}}));
 await page.setViewportSize({width:390,height:844});
 await page.goto('/product/SV-001');
 const cover=page.locator('.sv-zoom img');
 await expect(cover).toHaveAttribute('srcset',/480w$/);
 await page.getByRole('button',{name:'Zoom product image'}).click();
 await expect.poll(()=>cover.evaluate(el=>el.currentSrc.endsWith('/products/SV-001.webp')&&el.naturalWidth>0)).toBe(true);
 await page.getByRole('button',{name:'Reset zoom'}).click();
 await page.setViewportSize({width:1366,height:900});
 await expect(cover).toHaveAttribute('srcset',/SV-001\.webp 768w$/);
});

test('exact product codes agree in suggestions and catalogue, even with a shared suffix',async({page})=>{
 const products=[{...items[0],code:'SV-001'}, {...items[1],code:'SV-AG-001'}, {...items[1],name:'Water',code:'SV-RW-001'}];
 await page.route('**/api/products',r=>r.fulfill({json:{items:products}}));
 await shop(page);
 const search=page.getByRole('combobox',{name:'Search all products'});
 for(const query of ['SV-001','sv001','SV 001']){
  await search.fill(query);
  await expect(page.getByRole('listbox',{name:'Matching products'}).getByRole('option')).toHaveCount(1);
  await expect(page.getByRole('listbox',{name:'Matching products'}).getByRole('option')).toContainText('Fixture Rose');
  await expect(cards(page)).toHaveText(['Fixture Rose']);
 }
 await search.press('Enter');
 await expect(cards(page)).toHaveText(['Fixture Rose']);
});

test('typed sizes select the matching pack through filtering, reload and keyboard search',async({page})=>{
 const rose={...items[0],sizes:['3 ml','12 ml'],prices:{'3 ml':150,'12 ml':580},availability:{'3 ml':true,'12 ml':true},maxOrderQuantity:{'3 ml':3,'12 ml':2}};
 await page.route('**/api/products',r=>r.fulfill({json:{items:[rose,{...items[1],name:'Rose mist'}]}}));
 await page.goto('/#shop');
 const input=page.getByRole('combobox',{name:'Search all products'});
 await input.fill('rose 12 ml');
 await expect(cards(page)).toHaveText(['Fixture Rose']);
 await expect(page.locator('.sv-tile .tile-price')).toContainText('₹580');
 await expect(page.getByRole('listbox',{name:'Matching products'}).getByRole('option')).toContainText('12 ml');
 await input.press('Enter');
 await expect(page).toHaveURL(/#shop\?q=rose&pack=12\+ml$/);
 await page.reload();
 await expect(cards(page).getByRole('link')).toHaveAttribute('href','/product/TEST-ROSE?pack=12+ml');
 await page.getByRole('button',{name:'Remove pack filter'}).click();
 await expect(cards(page)).toHaveCount(2);
 await input.fill('rose 12ml');
 await expect(page.getByRole('listbox',{name:'Matching products'}).getByRole('option')).toHaveCount(1);
 await input.press('ArrowDown');
 await input.press('Enter');
 await expect(page.locator('.modal-price')).toContainText('₹580');
 await input.fill('rose 3ml');
 await expect(page.getByRole('listbox',{name:'Matching products'}).getByRole('option',{name:/Fixture Rose/})).toBeVisible();
 await page.getByRole('listbox',{name:'Matching products'}).getByRole('option',{name:/Fixture Rose/}).click();
 await expect(page.locator('.modal-price')).toContainText('₹150');
 await expect(page).toHaveURL(/TEST-ROSE\?pack=3\+ml$/);
});

test('saved stock filters never confirm delivery without a PIN quote',async({page})=>{
 await page.goto('/#shop?cod=1');
 await expect(cards(page)).toHaveText(['Fixture Rose','Fixture Oud']);
 await page.locator('.sv-refine-filters summary').click();
 const stock=page.getByRole('checkbox',{name:'In stock',exact:true});
 await expect(stock).toBeChecked();
 await expect(stock).toHaveAccessibleDescription(/Check your PIN/);
 await expect(page.locator('.collection-tools')).not.toContainText('Available for COD');
 await expect(page.getByRole('button',{name:'Remove stock filter'})).toHaveText('In stock ×');
});

test('stick and cone links stay distinct, and a removed size cannot be shared as a different pack',async({page})=>{
 const product={...base,code:'SV-DB-001',name:'Dhoop',category:'Dhoop Batti',sizes:['20 sticks','20 cones'],
  prices:{'20 sticks':100,'20 cones':95},availability:{'20 sticks':true,'20 cones':true},maxOrderQuantity:{'20 sticks':2,'20 cones':2}};
 await page.route('**/api/products',r=>r.fulfill({json:{items:[product]}}));
 await page.goto('/product/SV-DB-001?pack=40+sticks');
 await expect(page.getByText(/This pack is no longer listed/)).toBeVisible();
 await expect(page.getByLabel('Share this product',{exact:true})).toHaveCount(0);
 for(const unit of ['sticks','cones']){
  await page.getByRole('button',{name:'20 '+unit,exact:true}).click();
  const url=new URL('/product/SV-DB-001?pack=20+'+unit,page.url());
  await expect(page.getByLabel('Share this product',{exact:true})).toHaveValue(url.href);
  await page.goto(url.href);
  await expect(page.locator('.modal-price')).toContainText('20 '+unit);
 }
});
