import {test,expect} from '@playwright/test';
const email='fixture@example.invalid';
async function setup(page,{signedIn=true,empty=false,wishlistOffline=false,trackingId="",googleOnly=false}={}){
 let book={revision:0,items:[]};
 let verified=signedIn, codes=['TEST-ROSE'];
 const orders=empty?[]:Array.from({length:6},(_,i)=>({id:'FIXTURE-'+String(i+1).padStart(8,'0'),status:i===0?'New':'Shipped',total:260,createdAt:'2026-01-01T10:00:00Z',items:[{name:'Fixture Rose',size:'3 ml',quantity:1}],canRequestCancellation:i===0}));
 if(trackingId)orders[0].id=trackingId;
 if(orders[1]){
  orders[1].dispatch={courier:'Fixture Express',trackingNumber:'IN123',trackingUrl:'https://courier.example.test/IN123'};
  orders[1].statusHistory=[{status:"Shipped",at:"2026-01-01T10:20:00Z"}];
 }
 const calls=[];
 await page.addInitScript(()=>localStorage.setItem('sv_wishlist',JSON.stringify(['TEST-OUD'])));
 await page.route('**/api/**',async route=>{
  const req=route.request(),path=new URL(req.url()).pathname,method=req.method();
  const ok=json=>route.fulfill({json});
  const fail=(status,error)=>route.fulfill({status,json:{error}});
  if(verified&&path==='/api/customer/addresses'){
   if(method==='PUT')book={revision:book.revision+1,items:req.postDataJSON().items};
   return ok(book);
  }
  if(method==='GET'){
   if(path==='/api/products')return ok({items:[]});
   if(path==='/api/customer/config')return ok(googleOnly?{emailEnabled:false,googleEnabled:true,googleClientId:"fixture.apps.googleusercontent.com"}:{emailEnabled:true,googleEnabled:false});
   if(path==='/api/customer/session')return verified?ok({email}):fail(401,'Sign in required');
   if(path==='/api/storefront/bestsellers')return ok({codes:[]});
   if(verified&&path==='/api/customer/orders')return ok({items:orders});
   if(verified&&path==='/api/customer/returns')return ok({items:[]});
   if(verified&&path==='/api/customer/wishlist'){if(wishlistOffline){wishlistOffline=false;return fail(503,"Unavailable")}return ok({codes})}
  }
  if(googleOnly&&method==='POST'&&path==='/api/customer/google'){
   calls.push({path});
   if(req.postDataJSON().credential!=='fixture-ok')return fail(401,'Fixture sign-in rejected');
   verified=true;return ok({email});
  }
  if(method==='POST'&&path==='/api/customer/email/send'){calls.push({path,body:req.postDataJSON()});return ok({ok:true})}
  if(method==='POST'&&path==='/api/customer/email/check'){
   const body=req.postDataJSON();calls.push({path,body});
   if(body.email!==email||body.code!=='123456')return fail(400,'Fixture invalid code');
   verified=true;return ok({email});
  }
  if(method==='POST'&&path==='/api/customer/logout'){verified=false;calls.push({path});return ok({ok:true})}
  if(verified&&method==='PUT'&&path==='/api/customer/wishlist'){codes=req.postDataJSON().codes;calls.push({path,codes});return ok({codes})}
  if(verified&&method==='POST'&&path==='/api/customer/orders/'+orders[0]?.id+'/cancellation'){
   calls.push({path});orders[0].canRequestCancellation=false;orders[0].cancellation='Requested';return ok({ok:true});
  }
  return fail(403,'Unmocked API blocked');
 });
 await page.goto('/#account');
 return calls;
}
test('email verification error, success and logout',async({page})=>{
 const calls=await setup(page,{signedIn:false});
 await page.getByLabel('Email address').fill(email);
 await page.getByRole('button',{name:'Send email code'}).click();
 await expect(page.getByRole('heading',{name:'Verify email code'})).toBeVisible();
 await page.getByLabel('Verification code').fill('000000');
 await page.getByRole('button',{name:'Verify and sign in'}).click();
 await expect(page.getByRole('alert')).toContainText('Fixture invalid code');
 await page.getByLabel('Verification code').fill('123456');
 await page.getByRole('button',{name:'Verify and sign in'}).click();
 await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
 await expect(page.locator('.sv-account-welcome')).toContainText(email);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Customer sign-in'})).toBeVisible();
 expect(calls.map(c=>c.path)).toEqual(['/api/customer/email/send','/api/customer/email/check','/api/customer/email/check','/api/customer/logout']);
 expect(calls[0].body).toEqual({email});
});
test('dashboard history, expansion and refresh',async({page})=>{
 await setup(page);
 const rows=page.locator('.sv-account-order');
 await expect(rows).toHaveCount(5);
 await expect(rows.first()).toContainText('Fixture Rose');
 await expect(rows.first()).toContainText('₹260.00');
 await page.getByRole('button',{name:/Account orders/}).click();
 await expect(page.locator('#account-orders')).toBeFocused();
 await page.getByRole('button',{name:/View all 6 orders/}).click();
 await expect(rows).toHaveCount(6);
 await page.getByRole('button',{name:/Show recent five/}).click();
 await expect(rows).toHaveCount(5);
 const refreshed=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/customer/orders');
 await page.getByRole('button',{name:/Refresh/}).click();await refreshed;
 await expect(rows).toHaveCount(5);
});
test('empty order history',async({page})=>{
 await setup(page,{empty:true});
 await expect(page.getByRole('heading',{name:'No account orders yet'})).toBeVisible();
 await expect(page.locator('.sv-account-order')).toHaveCount(0);
});

test('wishlist outage preserves order history and prevents unsafe sync',async({page})=>{
 const calls=await setup(page,{wishlistOffline:true});
 await expect(page.getByText(/Account wishlist unavailable/)).toBeVisible();
 await expect(page.getByText('Order #00000001',{exact:true})).toBeVisible();
 for(const name of ['Save device wishlist','Load account wishlist']){
  await expect(page.getByRole('button',{name})).toBeDisabled();
 }
 expect(calls).toEqual([]);
 await page.getByRole('button',{name:'Retry wishlist'}).click();
 await expect(page.getByText('1 fragrance saved in your account.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Load account wishlist'})).toBeEnabled();
});
test('wishlist merge and explicit device sync',async({page})=>{
 const calls=await setup(page);
 await expect(page.getByText('1 fragrance saved in your account.')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('sv_wishlist')))).toEqual(['TEST-OUD']);
 await page.getByRole('button',{name:'Save device wishlist'}).click();
 await expect(page.getByText('Wishlist saved to your account.')).toBeVisible();
 expect(calls.find(c=>c.path==='/api/customer/wishlist').codes.sort()).toEqual(['TEST-OUD','TEST-ROSE']);
 await page.getByRole('button',{name:'Load account wishlist'}).click();
 await expect(page.getByText('Account wishlist loaded on this device.')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('sv_wishlist')).sort())).toEqual(['TEST-OUD','TEST-ROSE']);
});
test('cancellation confirmation and duplicate prevention',async({page})=>{
 const calls=await setup(page);
 const cancel=page.getByRole('button',{name:'Request cancellation'});
 await expect(cancel).toHaveCount(1);
 page.once('dialog',d=>{expect(d.message()).toContain('#00000001');return d.dismiss()});await cancel.click();
 expect(calls).toHaveLength(0);
 page.once('dialog',d=>d.accept());await cancel.click();
 await expect(page.getByText('Cancellation: Requested',{exact:true})).toBeVisible();
 await expect(cancel).toHaveCount(0);
 expect(calls).toEqual([{path:'/api/customer/orders/FIXTURE-00000001/cancellation'}]);
});

test('signed-in order history clears on logout and stays private on reload',async({page})=>{
 await setup(page);
 await expect(page.locator('.sv-account-order')).toHaveCount(5);
 await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Customer sign-in'})).toBeVisible();
 await page.reload();
 await expect(page.getByRole('heading',{name:'Customer sign-in'})).toBeVisible();
 await expect(page.locator('.sv-account-order')).toHaveCount(0);
 await expect(page.locator('main')).not.toContainText('Fixture Rose');
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
});

test('Phase 44: saved references and private account history have distinct navigation',async({page})=>{
 await setup(page,{signedIn:false});
 const links=page.getByRole('navigation',{name:'Order help without sign-in'});
 await links.getByRole('link',{name:'Saved order references'}).click();
 await expect(page.getByRole('heading',{name:'Saved order references.'})).toBeVisible();
 const options=page.getByRole('navigation',{name:'Order history options'});
 await expect(options.getByRole('link',{name:'Track by order reference'})).toHaveAttribute('href','#track-order');
 await options.getByRole('link',{name:/Account purchase history/}).click();
 await expect(page.getByRole('heading',{name:'Customer sign-in'})).toBeVisible();
 await expect(page.locator('.sv-account-order')).toHaveCount(0);
});

test('manage delivery addresses and choose a default',async({page})=>{
 await setup(page);
 const panel=page.getByRole('region',{name:'Saved delivery addresses'});
 for(const label of ['Home','Work']){
  await panel.getByRole('button',{name:'Add address'}).click();
  for(const [key,value] of Object.entries({label,name:'Test Buyer',phone:'9999999999',pincode:'110001',address:'Test Street 22',city:'Delhi',state:'Delhi'}))await panel.locator('input[name="'+key+'"]').fill(value);
  await panel.getByRole('button',{name:'Save address'}).click();
  await expect(panel.getByRole('button',{name:'Edit '+label})).toBeVisible();
 }
 const search=panel.getByRole('searchbox',{name:'Find saved address'});
 await search.fill('work');
 await expect(panel.locator('article')).toHaveCount(1);
 await expect(panel.locator('article')).not.toContainText('Default');
 await panel.getByRole('button',{name:'Make default'}).click();
 await expect(panel.locator('article').first()).toContainText('Work');
 await panel.getByRole('button',{name:'Edit Work'}).click();
 await panel.getByLabel('Address label').fill('Office');
 await panel.getByRole('button',{name:'Save address'}).click();
 page.once('dialog',d=>d.accept());
 await panel.getByRole('button',{name:'Remove Office'}).click();
 await expect(panel.locator('article')).toHaveCount(1);
 await expect(panel.locator('article')).toContainText('Home');
});

test('account shows shipment events and a private invoice only after confirmation',async({page})=>{
 await setup(page);
 const rows=page.locator('.sv-account-order');
 await expect(rows.first()).toContainText('New');
 await expect(rows.first().getByRole('link',{name:/Print order copy/})).toHaveCount(0);
 const shipped=rows.nth(1);
 await shipped.getByText("Order updates",{exact:true}).click();
 await expect(shipped.getByText('Fixture Express')).toBeVisible();
 await expect(shipped.getByText('IN123')).toBeVisible();
 await expect(shipped.locator('time')).toContainText('IST');
 await expect(shipped.getByRole('link',{name:/Track with courier/})).toHaveAttribute('href','https://courier.example.test/IN123');
 await expect(shipped.getByRole('link',{name:/Print order copy/})).toHaveAttribute('href','/api/customer/orders/FIXTURE-00000002/invoice');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('Phase 50 order status filter is local and preserves complete history',async({page})=>{
 const calls=await setup(page);
 const rows=page.locator('.sv-account-order');
 const filter=page.getByLabel('Filter orders by status');
 await expect(filter).toBeVisible();
 await filter.selectOption('New');
 await expect(rows).toHaveCount(1);
 await expect(rows.first()).toContainText('Order #00000001');
 await filter.selectOption('Shipped');
 await expect(rows).toHaveCount(5);
 await expect(rows.first()).toContainText('Order #00000002');
 await filter.selectOption('All');
 await page.getByRole('button',{name:/View all 6 orders/}).click();
 await expect(rows).toHaveCount(6);
 expect(calls).toEqual([]);
});

test('Phase 51 sign-in options outage can recover without reloading',async({page})=>{
 await setup(page,{signedIn:false});
 await expect(page.getByLabel('Email address')).toBeVisible();
 let checks=0;
 await page.route('**/api/customer/config',route=>++checks===1?route.fulfill({status:503,json:{error:'Unavailable'}}):route.fulfill({json:{emailEnabled:true,googleEnabled:false}}));
 await page.reload();
 await expect(page.getByRole('alert')).toContainText('Sign-in options could not load');
 await expect(page.getByLabel('Email address')).toHaveCount(0);
 await page.getByRole('button',{name:'Retry sign-in check'}).click();
 await expect(page.getByLabel('Email address')).toBeVisible();
 expect(checks).toBe(2);
});
test('Phase 51 session outage stays distinct from signed out and recovers',async({page})=>{
 await setup(page,{signedIn:false});
 await expect(page.getByLabel('Email address')).toBeVisible();
 let checks=0;
 await page.route('**/api/customer/session',route=>++checks===1?route.fulfill({status:503,json:{error:'Unavailable'}}):route.fulfill({status:401,json:{error:'Sign in required'}}));
 await page.reload();
 await expect(page.getByRole('alert')).toContainText('could not verify your customer session');
 await expect(page.getByLabel('Email address')).toHaveCount(0);
 await page.getByRole('button',{name:'Retry sign-in check'}).click();
 await expect(page.getByLabel('Email address')).toBeVisible();
});
test('Phase 51 blocked Google script shows retry and leaves email fallback available',async({page})=>{
 await setup(page,{signedIn:false});
 await expect(page.getByLabel('Email address')).toBeVisible();
 await page.route('**/api/customer/config',route=>route.fulfill({json:{emailEnabled:true,googleEnabled:true,googleClientId:'fixture.apps.googleusercontent.com'}}));
 let loads=0;
 await page.route('https://accounts.google.com/gsi/client',route=>{loads++;return loads===1?route.abort():route.fulfill({contentType:'application/javascript',body:'window.google={accounts:{id:{initialize(){},renderButton(el){el.textContent="Fixture Google sign-in"}}}}'})});
 await page.reload();
 await expect(page.getByRole('alert')).toContainText('Google sign-in could not load');
 await expect(page.getByLabel('Email address')).toBeVisible();
 await page.getByRole('button',{name:'Retry Google sign-in'}).click();
 await expect(page.getByText('Fixture Google sign-in')).toBeVisible();
 await expect(page.getByRole('button',{name:'Retry Google sign-in'})).toHaveCount(0);
});

test('malformed successful email response cannot navigate to checkout or show a signed-in account',async({page})=>{
 await setup(page,{signedIn:false});
 await page.route('**/api/customer/email/check',route=>route.fulfill({json:{ok:true}}));
 await page.getByLabel('Email address').fill(email);
 await page.getByRole('button',{name:'Send email code'}).click();
 await page.getByLabel('Verification code').fill('123456');
 await page.getByRole('button',{name:'Verify and sign in'}).click();
 await expect(page.getByRole('alert')).toContainText('Sign-in could not be verified');
 await expect(page.getByRole('heading',{name:'Verify email code'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Welcome back.'})).toHaveCount(0);
 expect(new URL(page.url()).hash).toBe('#account');
});

test('email resend waits, resets the entered code and keeps the destination',async({page})=>{
 const calls=await setup(page,{signedIn:false});
 await page.clock.install();
 await page.getByLabel('Email address').fill(email);
 await page.getByRole('button',{name:'Send email code'}).click();
 const resend=page.getByRole('button',{name:/Resend/});
 await expect(resend).toBeDisabled();
 await page.getByLabel('Verification code').fill('123456');
 await page.clock.fastForward(62000);
 await expect(resend).toBeEnabled();
 await resend.click();
 await expect(page.getByLabel('Verification code')).toHaveValue('');
 expect(calls.filter(c=>c.path==='/api/customer/email/send').map(c=>c.body.email)).toEqual([email,email]);
});

test('order search combines with status, finds older purchases and clears on a compact phone',async({page})=>{
 const calls=await setup(page);
 await page.setViewportSize({width:320,height:700});
 const query=page.getByRole('searchbox',{name:'Find an order'});
 const rows=page.locator('.sv-account-order');
 await query.fill('#00000006');
 await expect(rows).toHaveCount(1);
 await expect(rows.first()).toContainText('Order #00000006');
 await page.getByLabel('Filter orders by status').selectOption('New');
 await expect(page.getByText('No orders match these filters.')).toBeVisible();
 await query.fill(' rose ');
 await expect(rows).toHaveCount(1);
 await expect(rows.first()).toContainText('Order #00000001');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.locator('.sv-order-tools').getByRole('button',{name:'Clear filters'}).click();
 await expect(query).toHaveValue('');
 await expect(rows).toHaveCount(5);
 await expect(page.getByRole('button',{name:/View all 6 orders/})).toBeVisible();
 expect(calls).toEqual([]);
});

test('return reason counts trimmed text and submits once for a delivered order',async({page})=>{
 await setup(page);
 let posted=[];
 await page.route('**/api/customer/orders',r=>r.fulfill({json:{items:[{id:'DELIVERED-12345678',status:'Delivered',items:[],total:200,canReturn:true,returnUntil:'2030-01-01T10:00:00Z'}]}}));
 await page.route('**/api/customer/returns',r=>{
  if(r.request().method()==='POST'){posted.push(r.request().postDataJSON());return r.fulfill({json:{ok:true}})}
  return r.fulfill({json:{items:posted.map(p=>({...p,status:'Requested'}))}});
 });
 await page.reload();
 const reason=page.getByPlaceholder('Describe the reason for returning this delivered order');
 await reason.fill('   short   ');
 await expect(page.getByText('10 more characters required')).toBeVisible();
 const submit=page.getByRole('button',{name:'Submit return request'});
 await expect(submit).toBeDisabled();
 await reason.fill('  Bottle arrived damaged  ');
 await submit.click();
 await expect(page.locator('.sv-account-return-status')).toContainText('Requested');
 await expect(submit).toHaveCount(0);
 expect(posted).toEqual([{orderId:'DELIVERED-12345678',reason:'Bottle arrived damaged'}]);
});

test('courier search and private tracking handoff from account',async({page})=>{
 const trackingId='507f1f77bcf86cd799439011';
 await setup(page,{trackingId});
 const search=page.getByRole('searchbox',{name:'Find an order'});
 await search.fill('in123');
 await expect(page.locator('.sv-account-order')).toHaveCount(1);
 await expect(page.locator('.sv-account-order')).toContainText('Fixture Express');
 await search.fill('');
 await page.getByRole('button',{name:'Track order ending 99439011'}).click();
 await expect(page).toHaveURL(/\/#track-order$/);
 await expect(page.getByLabel('Order reference',{exact:true})).toHaveValue(trackingId);
 await expect(page.getByLabel('Checkout phone number')).toHaveValue('');
});

test('Google-only sign-in handles incomplete, rejected and repeated callbacks',async({page})=>{
 await page.setViewportSize({width:320,height:750});
 await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({
  contentType:'application/javascript',body:`
   let callback;
   window.google={accounts:{id:{
    initialize(options){callback=options.callback},
    renderButton(el,options){
     const button=document.createElement('button');
     button.textContent='Fixture provider';button.style.width=options.width+'px';
     let count=0;
     button.onclick=()=>{
      if(++count===1)return callback({});
      if(count===2)return callback({credential:'fixture-rejected'});
      callback({credential:'fixture-ok'});callback({credential:'fixture-ok'});
     };
     el.append(button);
    }
   }}};
  `
 }));
 const calls=await setup(page,{signedIn:false,googleOnly:true});
 const provider=page.getByRole('button',{name:'Fixture provider'});
 await provider.click();
 await expect(page.getByText(/Google sign-in was incomplete/)).toBeVisible();
 expect(calls).toHaveLength(0);
 await provider.click();
 await expect(page.getByText('Fixture sign-in rejected')).toBeVisible();
 await provider.click();
 await expect(page.getByRole('heading',{name:'Welcome back.'})).toBeVisible();
 expect(calls.filter(c=>c.path==='/api/customer/google')).toHaveLength(2);
});
