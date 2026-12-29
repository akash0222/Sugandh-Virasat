import AxeBuilder from '@axe-core/playwright';
import {test,expect} from '@playwright/test';
const revision='2026-01-01T10:00:00Z';
async function setup(page,{signedIn=true,photoReview=false,incomplete=false,role="owner",sales=false,extra=[]}={}){
 let authorized=signedIn;
 let products=[{id:'p1',code:'TEST-ROSE',name:'Fixture Rose',category:'Floral',sizes:['3 ml'],prices:{'3 ml':200},active:true,showPrice:true,trackInventory:true,stock:{'3 ml':2},updatedAt:revision}];
 if(photoReview){
  products[0].imageUrl='https://encrypted-tbn0.gstatic.com/images?q=fixture';
  products.push({...products[0],id:'p2',code:'TEST-OUD',name:'Fixture Oud',imageUrl:'https://example.invalid/cover.jpg'});
  await page.route('https://**/*',route=>route.abort());
 }
 let orders=[{id:'FIXTURE-00000001',name:'Fixture Customer',status:'New',total:260,subtotal:200,shipping:60,createdAt:revision,items:[{name:'Fixture Rose',size:'3 ml',quantity:1,lineTotal:200}]}];
 let coupons=[],content={announcement:{enabled:false,text:''},banners:[]};
 const writes=[],session={role,sections:role==="analyst"?["overview","sales"]:role==="fulfillment"?["overview","orders"]:["overview","products","enquiries","orders","commerce","coupons","storefront",...extra,...(sales?["sales"]:[])]};
 await page.route('**/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
  const ok=json=>route.fulfill({json}),fail=(status,error)=>route.fulfill({status,json:{error}});
  if(path==='/api/admin/session'&&method==='GET')return authorized?ok(session):fail(401,'Sign in required');
  if(path==='/api/admin/login'&&method==='POST'){
   const b=req.postDataJSON();if(b.username!=='fixture-admin'||b.password!=='fixture-only')return fail(401,'Fixture invalid credentials');
   authorized=true;return ok(session);
  }
  if(!authorized)return fail(401,'Sign in required');
  if(method==='GET'){
   if(path==='/api/admin/sales-insights')return ok({window:new URL(req.url()).searchParams.get("window"),generatedAt:revision,report:{totalOrders:3,openOrders:1,deliveredOrders:1,cancelledOrders:1,deliveredOrderValue:260,openOrderValue:260,averageDeliveredOrderValue:260,orderStatuses:[{status:"Delivered",count:1,value:260}],trend:[{period:"2026-01-01",orders:3,delivered:1,cancelled:1,deliveredValue:260}],bestSellers:[{name:"Fixture Rose",code:"TEST-ROSE",units:1,value:200}],lowStock:[{name:"Fixture Rose",code:"TEST-ROSE",size:"3 ml",quantity:2}]}});
   if(path==='/api/admin/products'&&incomplete){incomplete=false;return ok({})}
   if(path==='/api/admin/products')return ok({items:products});
   if(path==='/api/admin/orders')return ok({items:orders});
   if(path==='/api/admin/enquiries')return ok({items:[]});
   if(path==='/api/admin/store-settings')return ok({shipping:{enabled:false,flatRate:null,pincodes:[]},policies:{shipping:'',returns:'',privacy:''}});
   if(path==='/api/admin/coupons')return ok({items:coupons});
   if(path==='/api/admin/storefront/content')return ok(content);
  }
  const body=req.postData()?req.postDataJSON():null;
  if(method==='POST'&&path==='/api/admin/logout'){authorized=false;return ok({ok:true})}
  if(method==='POST'&&path==='/api/admin/products'){products.push({...body,id:'p2'});}
  else if(method==='PATCH'&&path==='/api/admin/products/p2'){products=products.map(p=>p.id==='p2'?{...p,...body}:p)}
  else if(method==='DELETE'&&path==='/api/admin/products/p2'){products=products.filter(p=>p.id!=='p2')}
  else if(method==='PATCH'&&path==='/api/admin/products/p1/stock'){products[0]={...products[0],...body}}
  else if(method==='PATCH'&&path==='/api/admin/orders/FIXTURE-00000001'){orders[0]={...orders[0],...body}}
  else if(method==='POST'&&path==='/api/admin/coupons'){coupons.push({...body,usedCount:0})}
  else if(method==='PATCH'&&path==='/api/admin/coupons/TEST10'){coupons[0]={...coupons[0],...body}}
  else if(method==='PUT'&&path==='/api/admin/storefront/content'){content=body}
  else return fail(403,'Unmocked API blocked');
  writes.push({method,path,body});return ok({ok:true});
 });
 await page.goto('/#admin');return writes;
}
async function nav(page,name){
 await expect(page.getByRole('heading',{name:'Business dashboard'})).toBeVisible();
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
 await page.getByRole('navigation',{name:'Admin sections'}).getByRole('button',{name,exact:true}).click();
}
async function expectAdminLogo(logo){
 await expect(logo).toBeVisible();
 await expect(logo).toHaveAttribute('src','/favicon.svg?v=sv1');
 await expect.poll(()=>logo.evaluate(img=>img.complete && img.naturalWidth>0)).toBe(true);
}
test('admin login rejection, dashboard and logout',async({page})=>{
 await setup(page,{signedIn:false});
 await expectAdminLogo(page.locator('.sv-auth-logo'));
 await page.getByLabel('Username').fill('fixture-admin');await page.getByLabel('Password').fill('wrong');
 await page.getByRole('button',{name:/Sign in securely/}).click();await expect(page.getByRole('alert')).toContainText('Fixture invalid credentials');
 await page.getByLabel('Password').fill('fixture-only');await page.getByRole('button',{name:/Sign in securely/}).click();
 await expect(page.getByRole('heading',{name:'Business dashboard'})).toBeVisible();
 await expect(page.getByText('2 left',{exact:true})).toBeVisible();
 await expect(page.getByText('#00000001',{exact:true})).toBeVisible();
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});if(await toggle.isVisible())await toggle.click();
 await expectAdminLogo(page.locator('.sv-sidebar-logo'));
 await page.getByRole('button',{name:/Sign out/}).click();await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
});
test('product creation, search, edit and deletion',async({page})=>{
 const writes=await setup(page);await nav(page,'Products');
 await page.getByRole('button',{name:/Add product/}).click();
 await page.getByLabel('Product name').fill('Fixture Oud');await page.getByLabel('Product code').fill('TEST-OUD');
 await page.getByRole('button',{name:'Create product'}).click();await expect(page.getByText('Product added successfully')).toBeVisible();
 await page.getByRole('searchbox',{name:'Search products'}).fill('TEST-OUD');
 const row=page.locator('.sv-product-table tbody tr');await expect(row).toHaveCount(1);
 await row.getByRole('button',{name:'Edit',exact:true}).click();await page.getByLabel('Product name').fill('Fixture Oud Updated');
 await page.getByRole('button',{name:'Save changes'}).click();await expect(row).toContainText('Fixture Oud Updated');
 page.once('dialog',d=>d.accept());await row.getByRole('button',{name:'Delete',exact:true}).click();await expect(row).toHaveCount(0);
 expect(writes.map(w=>w.method)).toEqual(['POST','PATCH','DELETE']);
});
test('inventory update includes revision',async({page})=>{
 const writes=await setup(page);await nav(page,'Inventory & Delivery');
 await page.locator('.sv-inventory-table').getByRole('button',{name:'Edit stock'}).click();
 await page.getByLabel('Available 3 ml').fill('12');await page.getByRole('button',{name:'Save inventory'}).click();
 await expect(page.getByText('Inventory updated for Fixture Rose')).toBeVisible();
 await expect(page.locator('.sv-inventory-table')).toContainText('3 ml: 12');
 expect(writes[0].body).toEqual({trackInventory:true,stock:{'3 ml':12},expectedUpdatedAt:revision});
});
test('order details, confirmation and status filter',async({page})=>{
 const writes=await setup(page);await nav(page,'Orders');
 await page.getByRole('button',{name:'View order details'}).click();await expect(page.getByRole('heading',{name:'Fragrance selection'})).toBeVisible();
 await page.getByLabel('Update order status').selectOption('Confirmed');await expect(page.getByText('Order status updated')).toBeVisible();
 await expect(page.getByRole("link",{name:/Print order copy/})).toHaveAttribute("href","/api/admin/orders/FIXTURE-00000001/invoice");
 await page.getByLabel('Filter order status').selectOption('New');await expect(page.locator('.sv-order-card')).toHaveCount(0);
 await page.getByLabel('Filter order status').selectOption('Confirmed');await expect(page.locator('.sv-order-card')).toHaveCount(1);
 expect(writes[0].body).toEqual({status:'Confirmed'});
});
test('coupon creation and disabling',async({page})=>{
 const writes=await setup(page);await nav(page,'Coupons & Discounts');
 await page.getByLabel('Coupon code').fill('TEST10');await page.getByLabel('Starts',{exact:true}).fill('2026-01-01T09:00');await page.getByLabel('Expires',{exact:true}).fill('2027-01-01T09:00');
 await page.getByLabel('Enable on creation').check();await page.getByRole('button',{name:'Create coupon'}).click();
 const row=page.locator('.sv-coupon-table tbody tr');await expect(row).toContainText('TEST10');
 await row.getByRole('button',{name:'Disable',exact:true}).click();await expect(row.getByRole('button',{name:'Enable',exact:true})).toBeVisible();
 expect(writes[0].body).toMatchObject({code:'TEST10',value:10,active:true});expect(writes[1].body).toEqual({active:false});
});
test('banner creation and save',async({page})=>{
 const writes=await setup(page);await nav(page,'Homepage Content');
 await page.getByRole('button',{name:/Add banner/}).click();await page.getByLabel('Headline').fill('Fixture promotion');
 await page.getByLabel('Description',{exact:true}).fill('Synthetic banner for regression');
 await page.getByLabel('Enabled',{exact:true}).check();
 await page.getByRole('button',{name:'Save homepage content'}).click();
 await expect(page.getByText(/Homepage content saved/)).toBeVisible();
 expect(writes[0].body.banners[0]).toMatchObject({title:'Fixture promotion',enabled:true,href:'#shop'});
});

test('catalogue photo filters distinguish search thumbnails from merchant images without writes',async({page})=>{
 const writes=await setup(page,{photoReview:true});
 const rows=page.locator('.sv-product-table tbody tr');
 await nav(page,'Products');
 await expect(rows).toHaveCount(2);
 const group=page.getByRole('group',{name:'Catalogue checks'});
 for(const name of [/Search thumbnails/,/Missing photos/]){
  const filter=group.getByRole('button',{name});
  await filter.click();
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Fixture Rose');
  await filter.click();
  await expect(rows).toHaveCount(2);
 }
 expect(writes).toEqual([]);
});

test('authenticated fixture admin layouts fit mobile tablet and desktop',async({page})=>{
 test.setTimeout(120000);
 await setup(page);
 for(const width of [375,768,1366]){
  await page.setViewportSize({width,height:900});
  for(const section of ['Products','Orders','Inventory & Delivery']){
   await page.goto('/#admin');
   await page.reload();
   await nav(page,section);
   await expect(page.getByRole('heading',{name:section==='Orders'?'COD order management':section==='Inventory & Delivery'?'Inventory & delivery':'Products',exact:true})).toBeVisible();
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),{message:section+' at '+width+'px'}).toBeLessThanOrEqual(1);
  }
 }
});

test('authenticated admin WCAG accessibility audit',async({page},testInfo)=>{
 test.setTimeout(120000);
 await setup(page);
 await expect(page.getByRole('heading',{name:'Business dashboard'})).toBeVisible();
 const findings=[];
 async function scan(section){
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  findings.push({section,violations:result.violations});
 }
 await scan('Dashboard');
 for(const [section,heading] of [['Products','Products'],['Orders','COD order management'],['Inventory & Delivery','Inventory & delivery']]){
  await page.reload();
  await nav(page,section);
  await expect(page.getByRole('heading',{name:heading,exact:true})).toBeVisible();
  await scan(section);
 }
 await testInfo.attach('admin-wcag-audit',{body:JSON.stringify(findings,null,2),contentType:'application/json'});
 expect(findings.flatMap(({section,violations})=>violations.filter(v=>v.impact==='critical').map(v=>({section,id:v.id,nodes:v.nodes.map(n=>n.target)})))).toEqual([]);
});

test('Phase 44: delivery editor counts default and PIN-specific estimates separately',async({page})=>{
 await setup(page);
 await page.route('**/api/admin/store-settings',route=>route.fulfill({json:{shipping:{enabled:true,flatRate:0,pincodes:['201307','110001'],zoneText:'110001,New Delhi,Delhi,0,1'},policies:{shipping:'Shipping terms',returns:'Return terms',privacy:'Privacy terms'}}}));
 await nav(page,'Inventory & Delivery');
 const editor=page.getByRole('group',{name:'Delivery area editor'});
 await expect(editor).toContainText('1 of 2 PINs have delivery estimates');
 await expect(editor).toContainText('201307 · Location missing · No estimate');
 await expect(editor).toContainText('general shipping guidance');
 const defaults=page.locator('.sv-commerce-grid > label');
 await defaults.filter({hasText:'Minimum calendar days'}).locator('input').fill('2');
 await defaults.filter({hasText:'Maximum calendar days'}).locator('input').fill('4');
 await expect(editor).toContainText('2 of 2 PINs have delivery estimates');
 await expect(editor).toContainText('1 use a PIN-specific window; 1 use the default window.');
 await expect(editor).toContainText('201307 · Location missing · Default estimate');
 await defaults.filter({hasText:'Maximum calendar days'}).locator('input').fill('1');
 await expect(editor).toContainText('1 of 2 PINs have delivery estimates');
});

test('malformed inventory is recoverable without logging out',async({page})=>{
 await setup(page,{incomplete:true});
 await expect(page.getByText(/Incomplete list returned/)).toBeVisible();
 await page.getByRole('button',{name:'Retry data loading'}).click();
 await expect(page.getByText(/Incomplete list returned/)).toHaveCount(0);
 const toggle=page.getByRole("button",{name:"Toggle admin navigation"});if(await toggle.isVisible())await toggle.click();
 await expect(page.getByRole('navigation',{name:'Admin sections'})).toBeVisible();
});

test('filter low packs and inspect catalogue requirements',async({page})=>{
 await setup(page);
 await nav(page,'Inventory & Delivery');
 await page.getByRole('button',{name:'Bulk edit inventory'}).click();
 await page.getByLabel('Stock filter').selectOption('out');
 await expect(page.locator('#sv-bulk-inventory-panel tbody tr')).toHaveCount(0);
 await page.getByLabel('Stock filter').selectOption('low');
 await expect(page.locator('#sv-bulk-inventory-panel tbody tr')).toHaveCount(1);
 await page.goto('/#home');
 await page.reload();
 await page.goto('/#admin');
 await nav(page,'Products');
 await page.getByText(/Photography and product details/).click();
 await expect(page.getByText('TEST-ROSE-front.jpg')).toBeVisible();
});

test('owner can read conversion for opted-in visits',async({page})=>{
 await setup(page);
 await page.route('**/api/admin/checkout-stats',route=>route.fulfill({json:{opened:10,eligible:6,submitted:4,confirmed:3}}));
 await page.getByText(/Checkout conversion/).click();
 await expect(page.getByText('30.0% of bag visits reached a COD receipt')).toBeVisible();
});

test('analyst report shows live summaries, date filters and aggregate export',async({page})=>{
 await setup(page,{role:"analyst"});
 const summary=page.getByRole('region',{name:'Sales summary'});
 await expect(summary.getByText('Delivered order value',{exact:true})).toBeVisible();
 await expect(page.getByText('Loaded products',{exact:true})).toHaveCount(0);
 await expect(page.getByText('Loaded enquiries',{exact:true})).toHaveCount(0);
 await page.getByLabel('Reporting period').selectOption('90');
 await page.getByRole('button',{name:'Full sales report →'}).click();
 await expect(page.getByLabel('Reporting period')).toHaveValue('90');
 await expect(page.getByRole('heading',{name:'Sales & stock insights'})).toBeVisible();
 const requested=page.waitForRequest(r=>r.url().includes('/api/admin/sales-insights?window=7'));
 await page.getByLabel('Reporting period').selectOption('7');
 await requested;
 await expect(page.getByRole('heading',{name:'Fulfilment status'})).toBeVisible();
 await expect(page.getByRole('region',{name:'Order activity table'})).toContainText('2026-01-01');
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Export CSV'}).click();
 expect((await download).suggestedFilename()).toBe('sugandh-virasat-sales-7.csv');
});
test('fulfilment dashboard does not request or show sales data',async({page})=>{
 let calls=0;
 page.on('request',request=>{if(request.url().includes('/api/admin/sales-insights'))calls++});
 await setup(page,{role:'fulfillment'});
 await expect(page.getByRole('heading',{name:'Orders requiring attention'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Sales at a glance'})).toHaveCount(0);
 await expect(page.getByText('Loaded enquiries',{exact:true})).toHaveCount(0);
 expect(calls).toBe(0);
});

test('Phase 50 module search respects permissions and clears after navigation',async({page})=>{
 const writes=await setup(page,{role:'fulfillment'});
 await expect(page.getByRole('heading',{name:'Business dashboard'})).toBeVisible();
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
 const search=page.getByRole('searchbox',{name:'Find a module'});
 const menu=page.getByRole('navigation',{name:'Admin sections'});
 await search.fill('products');
 await expect(menu.getByText('No matching modules')).toBeVisible();
 await expect(menu.getByRole('button')).toHaveCount(0);
 await search.fill('orders');
 await expect(menu.getByRole('button')).toHaveCount(1);
 await menu.getByRole('button',{name:'Orders',exact:true}).click();
 await expect(page.getByRole("heading",{name:"COD order management"})).toBeVisible();
 if(await toggle.isVisible()){
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await toggle.click();
 }
 await expect(search).toHaveValue('');
 expect(writes).toEqual([]);
});

test('closed mobile navigation stays out of keyboard navigation',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await setup(page);
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 const menu=page.getByRole('navigation',{name:'Admin sections'});
 await expect(toggle).toBeVisible();
 await expect(menu).toHaveCount(0);
 await toggle.press('Enter');
 await expect(menu.locator('[aria-current="page"]')).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(toggle).toBeFocused();
 await expect(menu).toHaveCount(0);
 await page.setViewportSize({width:1024,height:768});
 await expect(menu).toBeVisible();
});

test('order totals, server pages, date filters and recovery',async({page})=>{
 await setup(page);
 let fail=true;
 await page.route('**/api/admin/orders?*',route=>{
  const params=new URL(route.request().url()).searchParams;
  const number=Number(params.get('page'));
  if(number===2&&fail){fail=false;return route.fulfill({status:503,json:{error:'Page unavailable'}})}
  const narrow=params.get('from')||route.request().headers()['x-store-search'];
  const rows=Array.from({length:narrow?1:number===1?25:2},(_,i)=>({
   id:'FIXTURE-'+(10000000+(number-1)*25+i),name:narrow?'Filtered customer':'Buyer '+((number-1)*25+i),status:'New',
   phone:'9999999999',createdAt:revision,items:[],subtotal:100,total:100,shipping:0
  }));
  return route.fulfill({json:{page:number,items:rows,total:narrow?1:27,counts:{New:27}}});
 });
 await page.reload();
 await nav(page,'Orders');
 const panel=page.locator('.sv-record-controls');
 await expect(panel).toContainText('1–25 of 27 orders');
 await panel.getByRole('button',{name:'Next'}).click();
 await expect(panel).toContainText('Page unavailable');
 await panel.getByRole('button',{name:'Retry'}).click();
 await expect(panel).toContainText('26–27 of 27 orders');
 await expect(page.locator('.sv-order-card')).toHaveCount(2);
 await page.getByLabel('From (IST)').fill('2026-01-01');
 await expect(panel).toContainText('1–1 of 1 orders');
 await page.getByLabel('To (IST)').fill('2025-12-31');
 await expect(panel.getByRole('alert')).toBeVisible();
 await panel.getByRole('button',{name:'Clear dates'}).click();
 await expect(panel).toContainText('1–25 of 27 orders');
 await page.getByLabel('Search orders').fill('Filtered');
 await expect(page.locator('.sv-order-card')).toHaveCount(1);
 await expect(page.locator('.sv-order-card')).toContainText('Filtered customer');
});

test('bulk PIN drafts deduplicate, protect zones and preview shipping thresholds',async({page})=>{
 const writes=await setup(page);
 await page.route('**/api/admin/store-settings',route=>route.fulfill({json:{shipping:{enabled:true,flatRate:60,freeShippingThreshold:500,pincodes:['201307'],zoneText:'201307,Noida,UP'},policies:{shipping:'',returns:'',privacy:''}}}));
 await nav(page,'Inventory & Delivery');
 const tools=page.getByRole('group',{name:'Bulk PIN management'});
 const batch=tools.getByLabel('Paste PIN codes');
 await batch.fill('201307,123');
 await expect(tools.getByRole('alert')).toContainText('Invalid PINs');
 await batch.fill('201307,110001\n110001');
 await expect(tools.getByRole('button',{name:/Remove 1 matching/})).toBeDisabled();
 await tools.getByRole('button',{name:/Add 1 new/}).click();
 await expect(page.getByLabel('Serviceable six-digit PIN codes')).toHaveValue('201307, 110001');
 await tools.getByLabel('Test PIN').fill('110001');
 await tools.getByLabel('Test subtotal').fill('499');
 await expect(tools).toContainText('Shipping ₹60');
 await tools.getByLabel('Test subtotal').fill('500');
 await expect(tools).toContainText('Shipping ₹0');
 await batch.fill('110001');
 page.once('dialog',d=>d.accept());
 await tools.getByRole('button',{name:/Remove 1 matching/}).click();
 await expect(tools).toContainText('COD delivery is not available');
 expect(writes).toHaveLength(0);
});

async function changeModule(page,name){
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')!=='true')await toggle.click();
 await page.getByRole('navigation',{name:'Admin sections'}).getByRole('button',{name,exact:true}).click();
}
test('business edits survive cancelled navigation and unconfirmed saves',async({page})=>{
 await setup(page,{extra:['business']});
 let saves=0;
 await page.route('**/api/admin/business-settings',route=>route.fulfill({json:route.request().method()==='GET'?
  {profile:{displayName:'Shop'},categories:[]}:{ok:++saves>1}}));
 await nav(page,'Business Profile');
 const name=page.getByLabel('Business / trading name');
 await name.fill('Edited shop');
 const visit=page.locator('.sv-workspace-header a[href="#home"]');
 if(await visit.isVisible()){
  const cancel=page.waitForEvent('dialog').then(d=>d.dismiss());
  await visit.click();await cancel;
  await expect(page).toHaveURL(/#admin$/);
  await expect(name).toHaveValue('Edited shop');
 }
 await expect(page.getByText('Unsaved changes',{exact:true})).toBeVisible();
 const dialog=page.waitForEvent('dialog').then(d=>d.dismiss());
 await changeModule(page,'Products');await dialog;
 await expect(name).toHaveValue('Edited shop');
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 if(await toggle.isVisible())await expect(toggle).toHaveAttribute('aria-expanded','false');
 const save=page.getByRole('button',{name:'Save settings',exact:true});
 await save.click();
 await expect(page.getByText(/Could not confirm the save/)).toBeVisible();
 await expect(name).toHaveValue('Edited shop');
 await save.click();
 await expect(page.getByText(/Settings saved\./)).toBeVisible();
 await changeModule(page,'Products');
 await expect(page.getByRole('button',{name:/Add product/})).toBeVisible();
});
test('stock and pending delivery edits require explicit discard',async({page})=>{
 const writes=await setup(page);
 await nav(page,'Inventory & Delivery');
 await page.locator('.sv-inventory-table').getByRole('button',{name:'Edit stock'}).click();
 const stock=page.getByLabel('Available 3 ml');
 await stock.fill('18');
 page.once('dialog',d=>d.dismiss());
 await page.locator('.sv-inventory-editor').getByRole('button',{name:'Cancel'}).click();
 await expect(stock).toHaveValue('18');
 page.once('dialog',d=>d.accept());
 await page.locator('.sv-inventory-editor').getByRole('button',{name:'Cancel'}).click();
 await expect(stock).toHaveCount(0);
 await page.getByLabel('Paste PIN codes').fill('201307');
 const dialog=page.waitForEvent('dialog').then(d=>d.accept());
 await changeModule(page,'Products');await dialog;
 await expect(page.getByRole('button',{name:/Add product/})).toBeVisible();
 expect(writes).toEqual([]);
});
test('customer directory recovers from incomplete data and clears searches',async({page})=>{
 await setup(page,{extra:['customers']});
 let first=true;
 await page.route('**/api/admin/customers?*',route=>{
  if(first){first=false;return route.fulfill({json:{}})}
  const filtered=new URL(route.request().url()).searchParams.get('search');
  const items=filtered?[]:[{name:'Test Buyer',phone:'0000000000',orderCount:1}];
  return route.fulfill({json:{items,total:items.length,page:1,pageSize:25}});
 });
 await nav(page,'Customers');
 await expect(page.getByText(/directory response incomplete/)).toBeVisible();
 await page.getByRole('button',{name:'Retry',exact:true}).click();
 await expect(page.getByText('Test Buyer')).toBeVisible();
 await page.getByLabel('Search by name or phone').fill('absent');
 await page.getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.getByText('Test Buyer')).toHaveCount(0);
 await page.getByRole('button',{name:'Clear search'}).click();
 await expect(page.getByText('Test Buyer')).toBeVisible();
});

test('bulk inventory retains edited quantities when discard is declined',async({page})=>{
 const writes=await setup(page);
 await nav(page,'Inventory & Delivery');
 await page.getByRole('button',{name:'Bulk edit inventory'}).click();
 await page.getByLabel('Select Fixture Rose',{exact:true}).check();
 const qty=page.getByLabel('Fixture Rose 3 ml stock',{exact:true});
 await qty.fill('9');
 page.once('dialog',d=>d.dismiss());
 await page.getByRole('button',{name:'Clear selection'}).click();
 await expect(qty).toHaveValue('9');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Clear selection'}).click();
 await expect(qty).toHaveCount(0);
 expect(writes).toEqual([]);
});

test('incomplete coupon list is distinct from an empty list',async({page})=>{
 await setup(page);
 let ok=false;
 await page.route('**/api/admin/coupons',r=>r.fulfill({json:ok?{items:[]}:{}}));
 await nav(page,'Coupons & Discounts');
 await expect(page.getByText(/Incomplete coupons data/)).toBeVisible();
 await expect(page.getByText(/No coupon campaigns/)).toHaveCount(0);
 ok=true;
 await page.getByRole('button',{name:'Refresh',exact:true}).click();
 await expect(page.getByText(/No coupon campaigns/)).toBeVisible();
});

test('module search clears before drawer close and Enter opens a unique allowed match',async({page})=>{
 await page.setViewportSize({width:375,height:800});
 await setup(page,{role:'fulfillment'});
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 await toggle.click();
 const input=page.getByRole('searchbox',{name:'Find a module'});
 await input.fill('products');
 await input.press('Escape');
 await expect(input).toHaveValue('');
 await expect(toggle).toHaveAttribute('aria-expanded','true');
 await page.getByRole('button',{name:'Close module menu',exact:true}).click();
 await expect(toggle).toBeFocused();
 await toggle.click();
 await input.fill('orders');
 await input.press('Enter');
 await expect(page.getByRole('heading',{name:'COD order management'})).toBeVisible();
 await expect(toggle).toHaveAttribute('aria-expanded','false');
});

test('an unconfirmed coupon stays editable until deliberately discarded',async({page})=>{
 const writes=await setup(page);
 await nav(page,'Coupons & Discounts');
 await page.route('**/api/admin/coupons',r=>r.request().method()==='POST'?r.fulfill({json:{ok:false}}):r.fallback());
 const code=page.getByLabel('Coupon code');
 await code.fill('WINTER10');
 await page.getByLabel('Starts',{exact:true}).fill('2026-12-24T09:00');
 await page.getByLabel('Expires',{exact:true}).fill('2027-12-24T09:00');
 await page.getByRole('button',{name:'Create coupon'}).click();
 await expect(page.getByRole('alert')).toContainText('Could not confirm');
 await expect(code).toHaveValue('WINTER10');
 await page.getByRole('button',{name:'Refresh',exact:true}).click();
 await expect(page.getByText('Unsaved coupon',{exact:true})).toBeVisible();
 const stay=page.waitForEvent('dialog').then(d=>d.dismiss());
 await changeModule(page,'Products');await stay;
 await expect(code).toHaveValue('WINTER10');
 const leave=page.waitForEvent('dialog').then(d=>d.accept());
 await changeModule(page,'Products');await leave;
 await expect(page.getByRole('button',{name:/Add product/})).toBeVisible();
 expect(writes).toEqual([]);
});

test('dispatch draft survives filtering, paging and failed saves and clears after confirmation',async({page})=>{
 await setup(page);
 let saves=0;
 const order={id:'507f1f77bcf86cd799439011',name:'Dispatch Fixture',status:'Confirmed',createdAt:revision,total:200,items:[]};
 await page.route('**/api/admin/orders?*',r=>{
  const p=new URL(r.request().url()).searchParams;
  const number=Number(p.get('page'));
  const found=number===1&&p.get('status')!=='New';
  const items=found?[order]:[];
  return r.fulfill({json:{page:number,items,total:p.get('status')==='New'?0:26}});
 });
 await page.route('**/api/admin/orders/*/dispatch',r=>{
  if(++saves===1)return r.fulfill({status:503,json:{error:'Temporary failure'}});
  order.dispatch=r.request().postDataJSON();
  return r.fulfill({json:{ok:true,dispatch:order.dispatch}});
 });
 await nav(page,'Orders');
 await page.getByRole('button',{name:'View order details'}).click();
 await page.getByRole('button',{name:'Edit dispatch'}).click();
 const courier=page.getByLabel('Courier (optional)',{exact:true});
 await courier.fill('Sample Courier');
 await expect(page.getByLabel('Update order status')).toBeDisabled();
 const filter=page.getByLabel('Filter order status');
 await filter.selectOption('New');
 await expect(page.locator('.sv-order-card')).toHaveCount(0);
 await filter.selectOption('All');
 await expect(courier).toHaveValue('Sample Courier');
 await page.locator('.sv-record-controls').getByRole('button',{name:'Next'}).click();
 await expect(page.locator('.sv-order-card')).toHaveCount(0);
 await page.locator('.sv-record-controls').getByRole('button',{name:'Previous'}).click();
 await expect(courier).toHaveValue('Sample Courier');
 const stay=page.waitForEvent('dialog').then(d=>d.dismiss());
 await changeModule(page,'Products');await stay;
 await expect(courier).toHaveValue('Sample Courier');
 const cancel=page.waitForEvent('dialog').then(d=>d.dismiss());
 await page.locator('.sv-dispatch-form').getByRole('button',{name:'Cancel'}).click();await cancel;
 const save=page.getByRole('button',{name:'Save dispatch details'});
 await save.click();
 await expect(page.getByText('Temporary failure')).toBeVisible();
 await expect(courier).toHaveValue('Sample Courier');
 await save.click();
 await expect(page.getByText('Dispatch details updated')).toBeVisible();
 await expect(courier).toHaveCount(0);
 await expect(page.getByLabel('Update order status')).toBeEnabled();
 await changeModule(page,'Products');
 await expect(page.getByRole('button',{name:/Add product/})).toBeVisible();
 expect(saves).toBe(2);
});

test('catalogue plan distinguishes illustrations and flags mixed-pack prices without a write',async({page})=>{
 const writes=await setup(page);
 const incense={id:'p1',name:'Agarbatti — Rose',code:'SV-AG-001',category:'Agarbatti',
  imageUrl:'https://encrypted-tbn0.gstatic.com/images?q=fixture',sizes:['20 sticks','40 sticks','100 sticks'],
  prices:{'20 sticks':100,'40 sticks':180,'100 sticks':480},stock:{},active:true,trackInventory:true,showPrice:true};
 await page.route('**/api/admin/products*',route=>route.fulfill({json:{items:[incense]}}));
 await page.reload();
 await nav(page,'Products');
 const check=page.getByRole('button',{name:/Review pack prices/});
 await expect(check).toContainText('1');
 await check.click();
 await expect(page.locator('.sv-product-table .sv-admin-thumb')).toHaveAttribute('src','/products/SV-AG-001.webp');
 const plan=page.locator('.catalogue-plan');
 await plan.locator('summary').click();
 await expect(plan.locator('img')).toHaveCount(4);
 await expect(plan).toContainText('4 illustrations · No merchant photos');
 await expect(plan.locator('.pack-warning')).toHaveText('One pack of 100 sticks costs ₹480.00. Pay ₹460.00 for 2 × 40 sticks + 1 × 20 sticks and save ₹20.00.');
 expect(writes).toEqual([]);
});
