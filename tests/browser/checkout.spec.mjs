import {test,expect} from '@playwright/test';
const product={code:'TEST-ROSE',name:'Fixture Rose',category:'Floral',notes:'Rose petals',active:true,showPrice:true,trackInventory:true,sizes:['3 ml'],prices:{'3 ml':200},availability:{'3 ml':true},maxOrderQuantity:{'3 ml':3}};
async function setup(page,{signedIn=true,seed=true,conflict=false,mail=false}={}){
 const orders=[];
 if(seed)await page.addInitScript(()=>{if(!sessionStorage.getItem('fixture-seeded')){sessionStorage.setItem('sv_cart',JSON.stringify([{code:'TEST-ROSE',size:'3 ml',quantity:1}]));sessionStorage.setItem('fixture-seeded','1')}});
 await page.route('**/api/**',async route=>{
  const req=route.request(),url=new URL(req.url()),path=url.pathname,method=req.method();
  if(method==='GET'){
   if(path==='/api/products')return route.fulfill({json:{items:[product]}});
   if(path==='/api/customer/session')return route.fulfill(signedIn?{json:{orderMode:'live',email:'fixture@example.invalid',paymentTest:false,orderEmailAvailable:mail}}:{status:401,json:{}});
   if(path==='/api/customer/coupon/offers')return route.fulfill({json:{items:[]}});
   if(path==='/api/shipping/check')return route.fulfill({json:url.searchParams.get('pincode')==='110001'?{available:true,shipping:60,city:'New Delhi',state:'Delhi'}:{available:false,reason:'Fixture PIN not serviceable'}});
   if(path==='/api/storefront/bestsellers')return route.fulfill({json:{codes:[]}});
  }
  if(method==='POST'&&path==='/api/customer/coupon/preview'){
   const body=req.postDataJSON();
   return route.fulfill(body.code==='SAVE50'?{json:{code:'SAVE50',discount:50}}:{status:400,json:{error:'Fixture coupon invalid'}});
  }
  if(method==='POST'&&path==='/api/orders'){
   orders.push(req.postDataJSON());
   return route.fulfill(conflict?{status:409,json:{code:'REVIEW_TOTAL',error:'Order total changed'}}:{json:{orderId:mail?'507f1f77bcf86cd799439011':'FIXTURE-ORDER-1',total:210,shipping:60,discount:50}});
  }
  return route.fulfill({status:403,json:{error:'Unmocked API blocked'}});
 });
 return orders;
}
const place=page=>page.getByRole('button',{name:/Place COD order/});
const payable=page=>page.locator('.sv-payable strong');
async function cart(page){await page.goto('/#cart');await expect(page.locator('.sv-cart-line')).toHaveCount(1);await expect(page.locator('.sv-cart-line')).toContainText('Fixture Rose')}
async function coupon(page,code){await page.getByLabel('Have a coupon?').fill(code);await page.getByRole('button',{name:'Apply',exact:true}).click()}
async function address(page){await page.getByLabel('PIN code').fill('110001');await expect(page.getByLabel('City',{exact:true})).toHaveValue('New Delhi');await page.getByLabel('Full name').fill('Fixture Customer');await page.getByLabel('Mobile number').fill('9999999999');await page.getByLabel('Delivery address').fill('Fixture test address only')}
test('product add, stock cap and removal',async({page})=>{
 await setup(page,{seed:false});await page.goto('/product/TEST-ROSE');
 await page.getByRole('group',{name:'Choose pack / bottle size'}).getByRole('button',{name:'3 ml',exact:true}).click();
 await page.getByRole('button',{name:/Buy now/i}).click();
 await expect(page.locator('.sv-cart-line')).toContainText('Fixture Rose');
 const plus=page.getByRole('button',{name:'Increase quantity for Fixture Rose 3 ml'});
 await plus.click();await plus.click();await expect(plus).toBeDisabled();
 await expect(page.locator('.sv-line-total')).toHaveText('₹600');
 await page.getByRole('button',{name:'Decrease quantity for Fixture Rose 3 ml'}).click();
 await expect(page.locator('.sv-line-total')).toHaveText('₹400');
 const remove=page.getByRole('button',{name:'Remove',exact:true});
 await remove.click();
 const dialog=page.getByRole('dialog',{name:'Remove item from bag'});
 await dialog.getByRole('button',{name:'Keep in bag'}).click();
 await expect(dialog).toBeHidden();
 await expect(page.locator('.sv-line-total')).toHaveText('₹400');
 await remove.click();
 await dialog.getByRole('button',{name:'Remove item'}).click();
 await expect(page.getByRole('heading',{name:'Your bag is empty'})).toBeVisible();
});
test('signed-out checkout blocked even with valid delivery',async({page})=>{
 const orders=await setup(page,{signedIn:false});await cart(page);await address(page);
 await expect(payable(page)).toHaveText('₹260');await expect(place(page)).toBeDisabled();expect(orders).toHaveLength(0);
});
test('delivery rejection and coupon invalidation on quantity change',async({page})=>{
 await setup(page);await cart(page);
 await page.getByLabel('PIN code').fill('999999');await expect(page.getByText('Fixture PIN not serviceable')).toBeVisible();await expect(place(page)).toBeDisabled();
 await address(page);await expect(payable(page)).toHaveText('₹260');
 await coupon(page,'INVALID');await expect(page.getByText('Fixture coupon invalid')).toBeVisible();
 await coupon(page,'SAVE50');await expect(payable(page)).toHaveText('₹210');
 await page.getByRole('button',{name:'Increase quantity for Fixture Rose 3 ml'}).click();
 await expect(payable(page)).toHaveText('₹460');await expect(page.getByText('Coupon SAVE50 applied:',{exact:false})).toHaveCount(0);
});
for(const conflict of [false,true])test(conflict?'changed total blocks repeat checkout':'COD confirmation and exact reviewed payload',async({page})=>{
 const orders=await setup(page,{conflict});await cart(page);await address(page);await coupon(page,'SAVE50');
 await expect(payable(page)).toHaveText('₹210');await place(page).click();
 if(conflict){await expect(page.getByText('Order total changed')).toBeVisible();await expect(place(page)).toBeDisabled();await expect(page.getByRole('button',{name:'Refresh shopping bag'})).toBeVisible()}
 else{await expect(page.getByRole('heading',{name:'Order request received'})).toBeVisible();await expect(page.getByText('FIXTURE-ORDER-1')).toBeVisible()}
 expect(orders).toHaveLength(1);expect(orders[0]).toMatchObject({items:[{code:'TEST-ROSE',size:'3 ml',quantity:1}],couponCode:'SAVE50',pincode:'110001',review:{subtotal:20000,shipping:6000,discount:5000,total:21000}});expect(orders[0].requestId).toMatch(/^[0-9a-f-]{36}$/i);
});
test('PIN feedback updates with free delivery and clears stale dates',async({page})=>{
 await setup(page,{signedIn:false});
 await page.route('**/api/shipping/check?*',route=>route.fulfill({json:{available:true,shipping:0,minDays:2,maxDays:4}}));
 await cart(page);
 const pin=page.getByLabel('PIN code');
 await pin.fill('201307');
 await expect(page.locator('.pin-result')).toContainText('Free delivery');
 await expect(page.locator('.pin-result')).toContainText('Estimated delivery');
 await expect(page.getByRole('link',{name:/Sign in to continue checkout/})).toHaveCount(1);
 await expect(page.getByRole('link',{name:/Sign in to continue checkout/})).toHaveAttribute('href','#account');
 expect(await page.locator('.sv-checkout-quote').evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('.sv-checkout-fields')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await pin.fill('201');
 await expect(page.locator('.pin-result')).toHaveCount(0);
 await expect(payable(page)).toHaveCount(0);
 await expect(place(page)).toBeDisabled();
});

test('delivery retry recovers from an interrupted quote without placing an order',async({page})=>{
 const orders=await setup(page);
 await page.route('**/api/shipping/check?*',route=>route.fulfill({status:503,json:{}}),{times:1});
 await cart(page);
 await page.getByLabel('PIN code').fill('110001');
 const retry=page.getByRole('button',{name:'Retry delivery check'});
 await expect(retry).toBeVisible();
 await expect(place(page)).toBeDisabled();
 await retry.click();
 await expect(payable(page)).toHaveText('₹260');
 await expect(page.locator('.pin-result')).toContainText('Delivery date unavailable');
 await expect(page.getByLabel('City',{exact:true})).toHaveValue('New Delhi');
 await expect(retry).toHaveCount(0);
 expect(orders).toHaveLength(0);
});
test('checkout restores delivery draft and bag after reload without horizontal overflow',async({page})=>{
 const orders=await setup(page,{signedIn:false});
 await cart(page);await address(page);
 await page.reload();
 await expect(page.getByLabel('Delivery address')).toHaveValue('Fixture test address only');
 await expect(page.getByLabel('PIN code')).toHaveValue('110001');
 await expect(payable(page)).toHaveText('₹260');
 await expect(place(page)).toBeDisabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 expect(orders).toHaveLength(0);
});
test('expired customer session at submission requires sign-in and preserves the cart',async({page})=>{
 await setup(page);
 let attempts=0;
 await page.route('**/api/orders',route=>{attempts++;return route.fulfill({status:401,json:{error:'Session expired'}})});
 await cart(page);await address(page);
 await place(page).click();
 await expect(page.getByRole('alert')).toContainText('Session expired');
 await expect(place(page)).toBeDisabled();
 await expect(page.locator('.sv-cart-line')).toContainText('Fixture Rose');
 await expect(page.getByRole('link',{name:'Sign in to continue checkout ↗'})).toBeVisible();
 expect(attempts).toBe(1);
});

test('product PIN validation, retry and delivery quote through checkout',async({page})=>{
 await setup(page,{seed:false});
 let calls=0;
 await page.route('**/api/shipping/check?*',route=>route.fulfill({json:++calls===1?{available:true}:{available:true,shipping:60,city:'New Delhi',state:'Delhi',minDays:2,maxDays:5,freeShippingRemaining:300}}));
 await page.goto('/product/TEST-ROSE');
 const pin=page.getByPlaceholder('6-digit PIN');
 await pin.fill('010001');
 await expect(page.getByText('Enter six digits starting with 1–9.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Check',exact:true})).toBeDisabled();
 await pin.clear();
 await expect(pin).toHaveValue('');
 await pin.pressSequentially('110001');
 await expect(pin).toHaveValue('110001');
 await page.getByRole('button',{name:'Check',exact:true}).click();
 await page.getByRole('button',{name:'Retry',exact:true}).click();
 await expect(page.locator('.sv-product-delivery')).toContainText('Estimated delivery');
 await expect(page.locator('.sv-product-delivery')).toContainText('New Delhi');
 await page.getByRole('button',{name:/Buy now/i}).click();
 await expect(page.getByLabel('PIN code')).toHaveValue('110001');
 await expect(page.locator('.pin-result')).toContainText('Add ₹300 more for free delivery');
 await expect(payable(page)).toHaveText('₹260');
});

test('expanded gallery and published scent profile',async({page})=>{
 await setup(page,{seed:false});
 const photos=['https://fixture.invalid/one.svg','https://fixture.invalid/two.svg'];
 await page.route('https://fixture.invalid/**',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="green"/></svg>'}));
 await page.route('**/api/products*',route=>route.fulfill({json:{items:[{...product,imageUrl:photos[0],gallery:photos,scentProfile:'Soft floral'},{...product,code:'TEST-TWO',name:'Second Rose',scentProfile:'Fresh floral'}]}}));
 await page.goto('/product/TEST-ROSE');
 await expect(page.locator('.sv-facts')).toContainText('Soft floral');
 await expect(page.locator('.sv-profile-preview')).toContainText('Fresh floral');
 const open=page.getByRole('button',{name:'Full screen'});
 await open.click();
 const dialog=page.getByRole('dialog',{name:'Fixture Rose gallery'});
 await expect(dialog).toContainText('1 / 2');
 await dialog.getByRole('button',{name:'Next image'}).click();
 await expect(dialog.locator('img')).toHaveAttribute('src',photos[1]);
 await dialog.getByRole('button',{name:'Zoom in'}).click();
 await expect(dialog.getByRole('button',{name:'Reset zoom'})).toBeVisible();
 await page.keyboard.press('ArrowLeft');
 await expect(dialog.locator('img')).toHaveAttribute('src',photos[0]);
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(open).toBeFocused();
});

test('populated checkout and removal dialog fit supported widths',async({page})=>{
 test.setTimeout(120000);
 const orders=await setup(page);
 await cart(page);await address(page);await coupon(page,'SAVE50');
 await expect(payable(page)).toHaveText('₹210');
 for(const width of [320,375,430,768,1024,1366,1920]){
  await page.setViewportSize({width,height:900});
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
  await page.locator('.sv-cart-line').getByRole('button',{name:'Remove',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Remove item from bag'});
  await expect(dialog).toBeVisible();
  const bounds=await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(-1);
  expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);
  await dialog.getByRole('button',{name:'Keep in bag'}).click();
  await expect(dialog).toBeHidden();
 }
 expect(orders).toHaveLength(0);
});

test('a restored bag can be reduced after stock drops by multiple units',async({page})=>{
 await setup(page,{seed:false});
 await page.addInitScript(()=>sessionStorage.setItem('sv_cart',JSON.stringify([{code:'TEST-ROSE',size:'3 ml',quantity:5}])));
 await cart(page);
 const minus=page.getByRole('button',{name:/Decrease quantity/});
 await expect(page.getByText(/Only 3 available/)).toBeVisible();
 await minus.click();
 await expect(page.locator('.sv-quantity-stepper output')).toHaveText('4');
 await minus.click();
 await expect(page.getByText(/Only 3 available/)).toHaveCount(0);
 await expect(page.locator('.sv-line-total')).toHaveText('₹600');
 await expect(page.getByRole('button',{name:/Increase quantity/})).toBeDisabled();
});

test('offline catalogue retry restores a saved cart',async({page})=>{
 await setup(page);
 await page.route('**/api/products',route=>route.fulfill({status:503,json:{}}),{times:3});
 await page.goto('/#cart');
 await page.getByRole('button',{name:'Retry loading products'}).click();
 await expect(page.locator('.sv-cart-line')).toContainText('Fixture Rose');
});

test('default delivery and opt-in checkout stages',async({page})=>{
 await setup(page);
 const stages=[];
 await page.addInitScript(()=>localStorage.setItem('sv_checkout_metrics','yes'));
 await page.route('**/api/checkout-stats',route=>{stages.push(route.request().postDataJSON());return route.fulfill({status:204})});
 await page.route('**/api/customer/addresses',route=>route.fulfill({json:{revision:1,items:[{label:'Home',name:'Test Buyer',phone:'9999999999',address:'Test Street 22',city:'Delhi',state:'Delhi',pincode:'110001'}]}}));
 await cart(page);
 await expect(page.getByLabel('Full name')).toHaveValue('Test Buyer');
 await expect(place(page)).toBeEnabled();
 await place(page).click();
 await expect(page.getByText('Order request received')).toBeVisible();
 await expect.poll(()=>stages.length).toBe(4);
 expect(stages.map(x=>Object.keys(x))).toEqual(Array(4).fill(['stage']));
 expect(stages.map(x=>x.stage).sort()).toEqual(['confirmed','eligible','opened','submitted']);
});

test('saved addresses respect existing drafts and analytics stay off by default',async({page})=>{
 await setup(page);
 const sent=[];
 await page.addInitScript(()=>sessionStorage.setItem('sv_delivery',JSON.stringify({until:Date.now()+60000,name:'Existing Buyer'})));
 await page.route('**/api/checkout-stats',route=>{sent.push(route.request().postDataJSON());return route.fulfill({status:204})});
 await page.route('**/api/customer/addresses',route=>route.fulfill({json:{revision:1,items:[{label:'Home',name:'Saved Buyer',phone:'9999999999',address:'Test Street 22',city:'Delhi',state:'Delhi',pincode:'110001'}]}}));
 await cart(page);
 const saved=page.getByRole('button',{name:/Home · Default/});
 await expect(saved).toBeVisible();
 await expect(page.getByLabel('Full name')).toHaveValue('Existing Buyer');
 await saved.click();
 await expect(page.getByLabel('Full name')).toHaveValue('Saved Buyer');
 await expect(place(page)).toBeEnabled();
 expect(sent).toEqual([]);
});

test('checkout preference is separate from performance consent',async({page})=>{
 await setup(page);
 await page.goto('/#privacy-policy');
 const consent=page.getByRole('checkbox',{name:/Share checkout stages/});
 await expect(consent).not.toBeChecked();
 await consent.check();
 await page.reload();
 await expect(consent).toBeChecked();
 await expect(page.getByRole('checkbox',{name:/Share performance measurements/})).not.toBeChecked();
 await consent.uncheck();
});

test('email preference is optional and tracking inherits only the receipt reference',async({page})=>{
 const orders=await setup(page,{mail:true});await cart(page);await address(page);await coupon(page,'SAVE50');
 const opt=page.getByRole('checkbox',{name:/Email me order and dispatch updates/});
 await expect(opt).not.toBeChecked();
 await opt.check();await place(page).click();
 await expect(page.getByRole('heading',{name:'Order request received'})).toBeVisible();
 expect(orders[0].emailUpdates).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.getByRole('link',{name:/Track order status/}).click();
 await expect(page.getByLabel('Order reference',{exact:true})).toHaveValue('507f1f77bcf86cd799439011');
 await expect(page.getByLabel('Checkout phone number')).toHaveValue('');
 expect(page.url()).not.toContain('507f1f77bcf86cd799439011');
 await page.route('**/api/orders/track',route=>route.fulfill({json:{order:{id:'507f1f77bcf86cd799439011',status:'Shipped',createdAt:'2026-01-01T10:00:00Z',items:[],total:210,discount:50,subtotal:200,shipping:60}}}));
 await page.getByLabel('Checkout phone number').fill('9999999999');
 await page.getByRole('button',{name:/^Track order/}).click();
 await expect(page.locator('.sv-tracking-totals')).toContainText('Coupon discount');
 await expect(page.getByText('Courier details are pending.')).toBeVisible();
});

test('Phase 50 checkout readiness explains delivery and authentication gates',async({page})=>{
 const orders=await setup(page,{signedIn:false});
 await cart(page);await address(page);
 await expect(place(page)).toBeDisabled();
 await expect(place(page)).toHaveAccessibleDescription(/Verified sign-in is required/);
 expect(orders).toHaveLength(0);
});

test('malformed signed-in session cannot unlock checkout',async({page})=>{
 const orders=await setup(page);
 await page.route('**/api/customer/session',route=>route.fulfill({json:{email:true}}));
 await cart(page);await address(page);
 await expect(page.getByText('Unable to verify customer sign-in')).toBeVisible();
 await expect(place(page)).toBeDisabled();
 expect(orders).toHaveLength(0);
});

test('invalid coupon discount cannot change the reviewed COD total',async({page})=>{
 const orders=await setup(page);
 await page.route('**/api/customer/coupon/preview',route=>route.fulfill({json:{code:'SAVE50',discount:9999}}));
 await cart(page);await address(page);await coupon(page,'SAVE50');
 await expect(page.getByText('Could not verify the coupon discount. Please try again.')).toBeVisible();
 await expect(payable(page)).toHaveText('₹260');
 expect(orders).toHaveLength(0);
});

test('sign-in from shopping bag resumes checkout with draft and submits once',async({page})=>{
 const orders=await setup(page,{signedIn:false});
 let signedIn=false;
 await page.route('**/api/customer/session',route=>route.fulfill(signedIn?{json:{orderMode:'live',email:'fixture@example.invalid'}}:{status:401,json:{}}));
 await page.route('**/api/customer/config',route=>route.fulfill({json:{emailEnabled:true,googleEnabled:false}}));
 await page.route('**/api/customer/email/send',route=>route.fulfill({json:{ok:true}}));
 await page.route('**/api/customer/email/check',route=>{signedIn=true;return route.fulfill({json:{orderMode:'live',email:'fixture@example.invalid'}})});
 await cart(page);await address(page);
 await expect(place(page)).toBeDisabled();
 await page.getByRole('link',{name:'Sign in to continue checkout ↗'}).click();
 await expect(page.getByRole("link",{name:"Back to bag",exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByRole("link",{name:"Back to bag",exact:true})).toBeVisible();
 await page.getByLabel('Email address').fill('fixture@example.invalid');
 await page.getByRole('button',{name:'Send email code'}).click();
 await page.getByLabel('Verification code').fill('123456');
 await page.getByRole('button',{name:'Verify and sign in'}).click();
 await expect(page).toHaveURL(/#cart$/);
 await expect(page.getByLabel('Delivery address')).toHaveValue('Fixture test address only');
 await expect(page.getByLabel('PIN code')).toHaveValue('110001');
 await expect(payable(page)).toHaveText('₹260');
 await coupon(page,'SAVE50');
 await expect(payable(page)).toHaveText('₹210');
 await place(page).click();
 await expect(page.getByRole('heading',{name:'Order request received'})).toBeVisible();
 expect(orders).toHaveLength(1);
 expect(orders[0].review.total).toBe(21000);
});

test('session retry keeps the checkout form and does not reload',async({page})=>{
 const orders=await setup(page);
 let calls=0;
 await page.route('**/api/customer/session',route=>route.fulfill(++calls===1?{status:503,json:{}}:{json:{orderMode:'live',email:'fixture@example.invalid'}}));
 await cart(page);
 await page.getByLabel('Full name').fill('Test Buyer');
 const original=await page.evaluate(()=>performance.timeOrigin);
 await page.getByRole('button',{name:'Retry account check'}).click();
 await expect(page.locator('.sv-checkout-identity')).toContainText('fixture@example.invalid');
 await expect(page.getByLabel('Full name')).toHaveValue('Test Buyer');
 expect(await page.evaluate(()=>performance.timeOrigin)).toBe(original);
 expect(orders).toHaveLength(0);
});

test('returning to a product quotes the saved PIN and clears stale availability',async({page})=>{
 await setup(page,{seed:false});
 await page.goto('/product/TEST-ROSE');
 const pin=page.getByPlaceholder('6-digit PIN');
 await pin.fill('110 001');
 await expect(pin).toHaveValue('110001');
 await page.reload();
 const result=page.locator('.sv-product-delivery');
 await expect(result).toContainText('COD available for 110001');
 await pin.fill('201307');
 await expect(result).not.toContainText('New Delhi');
 await result.getByRole('button',{name:'Check',exact:true}).click();
 await expect(result.locator('.sv-delivery-unavailable')).toBeVisible();
});

test('compact bag shortcut tracks quantities and moves focus without submitting',async({page})=>{
 const orders=await setup(page);
 await page.setViewportSize({width:320,height:640});
 await cart(page);
 const summary=page.locator('.sv-bag-jump');
 await expect(summary).toContainText('₹200');
 await page.getByRole('button',{name:/Increase quantity for/}).click();
 await expect(summary).toContainText('₹400');
 await summary.getByRole('button',{name:'Go to delivery'}).click();
 const heading=page.getByRole('heading',{name:'Delivery details'});
 await expect(heading).toBeFocused();
 await expect(heading).toBeInViewport();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(orders).toHaveLength(0);
 await page.setViewportSize({width:1280,height:800});
 await expect(summary).toBeHidden();
});

test('saving from the bag preserves the order and survives reload',async({page})=>{
 const orders=await setup(page);
 await cart(page);
 const line=page.locator('.sv-cart-line');
 await line.getByRole('button',{name:/Save to wishlist/}).click();
 await expect(line.getByRole("button",{name:/Remove from wishlist/})).toHaveAttribute("aria-pressed","true");
 await page.reload();
 await expect(line.getByRole('button',{name:/Remove from wishlist/})).toHaveAttribute('aria-pressed','true');
 await expect(line.locator('.sv-line-total')).toHaveText('₹200');
 await line.getByRole('button',{name:/Remove from wishlist/}).click();
 await expect(line.getByRole('button',{name:/Save to wishlist/})).toBeVisible();
 expect(orders).toHaveLength(0);
});

test('Enter applies a coupon without submitting the order and updates the mobile total',async({page})=>{
 const orders=await setup(page);
 await page.setViewportSize({width:375,height:750});
 await cart(page);await address(page);
 await expect(payable(page)).toHaveText('₹260');
 const input=page.getByLabel('Have a coupon?');
 await input.fill(' save50 ');await input.press('Enter');
 await expect(payable(page)).toHaveText('₹210');
 await expect(page.locator('.sv-bag-jump')).toContainText('₹210');
 expect(orders).toHaveLength(0);
});

for(const emailStatus of ['accepted','failed'])test('receipt separates order success from email status '+emailStatus,async({page})=>{
 await setup(page,{mail:true});
 let orders=0;
 await page.route('**/api/orders',route=>{
  orders++;
  expect(route.request().postDataJSON().emailUpdates).toBe(true);
  return route.fulfill({status:201,json:{orderId:'507f1f77bcf86cd799439011',total:260,subtotal:200,shipping:60,emailStatus}});
 });
 await cart(page);await address(page);
 await page.getByRole('checkbox',{name:/Email me order/}).check();
 await place(page).click();
 await expect(page.getByRole('heading',{name:'Order request received'})).toBeVisible();
 await expect(page.getByText(emailStatus==='accepted'?/accepted by the email service/:/could not confirm the email update/)).toBeVisible();
 expect(orders).toBe(1);
});

test('an undated PIN quotes the published policy on the product and bag',async({page})=>{
 await setup(page);
 const shipping='Order processing takes 1–2 business days.\nEstimated delivery is 3–7 business days after dispatch.';
 await page.route('**/api/storefront-config',r=>r.fulfill({json:{policies:{shipping}}}));
 await page.goto('/product/TEST-ROSE');
 const pin=page.getByLabel('Check delivery to your PIN code');
 await pin.fill('110001');
 await pin.press('Enter');
 await expect(page.locator('#product-pin-result')).toContainText('3–7 business days after dispatch');
 await cart(page);
 await page.getByLabel('PIN code').fill('110001');
 await expect(page.locator('.pin-result')).toContainText('1–2 business days');
 await expect(page.locator('.pin-result')).toContainText('3–7 business days after dispatch');
 await expect(page.locator('.pin-result a[href="#shipping-policy"]')).toBeVisible();
});

test('tracking explains a short reference before contacting the order API',async({page})=>{
 await setup(page);
 let calls=0;
 await page.route('**/api/orders/track',r=>{calls++;return r.fulfill({status:404,json:{error:'Fixture'}})});
 await page.goto('/#track-order');
 const panel=page.locator('.sv-tracking-panel');
 await panel.getByLabel('Order reference').fill('99439011');
 await panel.getByLabel('Checkout phone number').fill('9999999999');
 await panel.getByRole('button',{name:/Track order/}).click();
 await expect(panel.getByRole('alert')).toContainText('full 24-character');
 expect(calls).toBe(0);
});

test('bag actions, labels and checkout controls fit narrow, landscape and wide screens',async({page})=>{
 const orders=await setup(page);
 await page.route('**/api/products',r=>r.fulfill({json:{items:[{...product,imageUrl:'/products/SV-001.webp',name:'Gulab-e-Shahi'}]}}));
 await page.goto('/#cart');
 await expect(page.locator('.sv-cart-line')).toContainText('Gulab-e-Shahi');
 await address(page);
 const line=page.locator('.sv-cart-line');
 for(const [width,height] of [[320,640],[360,800],[390,844],[768,1024],[740,360],[1348,926]]){
  await page.setViewportSize({width,height});
  const geometry=await line.evaluate(el=>{
   const rect=s=>el.querySelector(s).getBoundingClientRect();
   const buttons=[...el.querySelectorAll('.sv-bag-actions>button')].map(b=>b.getBoundingClientRect());
   const nav=[...document.querySelectorAll('.sv-mobile-bottom-nav>a')].filter(a=>a.offsetWidth);
   return {inline:rect('.bag-item strong').left>=rect('.bag-picture').right,
    height:buttons.every(b=>b.height>=44),paired:Math.abs(buttons[0].top-buttons[1].top)<2,
    labels:nav.every(a=>parseFloat(getComputedStyle(a).fontSize)>=12&&a.offsetHeight>=44),
    count:nav.length,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(geometry.overflow).toBeLessThanOrEqual(1);
  expect(geometry).toMatchObject({inline:true,height:true,labels:true,count:width<=800?5:0});
  if(width>=360)expect(geometry.paired).toBe(true);
  await place(page).scrollIntoViewIfNeeded();
  await expect(place(page)).toBeInViewport();
 }
 await page.setViewportSize({width:360,height:800});
 await page.addStyleTag({content:'html{font-size:125% !important}'});
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
 expect(orders).toHaveLength(0);
});

test('customer can correct an unsupported PIN before buying and retain a single bag line',async({page})=>{
 const orders=await setup(page,{seed:false});
 await page.goto('/product/TEST-ROSE');
 const pin=page.getByPlaceholder('6-digit PIN');
 await pin.fill('209725');
 await pin.press('Enter');
 await page.getByRole('button',{name:'Change PIN',exact:true}).click();
 await expect(pin).toBeFocused();
 await pin.fill('110001');
 await pin.press('Enter');
 await expect(page.locator('.sv-product-delivery')).toContainText('New Delhi');
 await page.getByRole('button',{name:'Increase product quantity'}).click();
 await page.getByRole('button',{name:'Add 2 to bag'}).click();
 await page.getByRole('link',{name:'View bag',exact:true}).click();
 await expect(page.locator('.sv-cart-line')).toHaveCount(1);
 await expect(page.locator('.sv-line-total')).toHaveText('₹400');
 await expect(page.getByLabel('City',{exact:true})).toHaveValue('New Delhi');
 await expect(payable(page)).toHaveText('₹460');
 expect(orders).toHaveLength(0);
});
