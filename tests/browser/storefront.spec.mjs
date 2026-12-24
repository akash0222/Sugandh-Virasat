import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test.beforeEach(async ({page})=>{
 await page.route('**/api/**', async route=>{
  const url=new URL(route.request().url());
  if(route.request().method()!=='GET') return route.fulfill({status:403,json:{error:'Writes disabled in browser smoke tests'}});
  if(url.pathname==='/api/products') return route.fulfill({json:{items:[]}});
  if(url.pathname==='/api/storefront/bestsellers') return route.fulfill({json:{codes:[]}});
  return route.fulfill({status:401,json:{error:'Isolated fixture'}});
 });
});
test('homepage renders and skip control focuses main',async ({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:/Fragrance rooted in heritage/i})).toBeVisible();
 await page.getByRole('button',{name:'Skip to main content'}).focus();
 await page.keyboard.press('Enter');
 await expect(page.locator('#sv-main')).toBeFocused();
});
test('shop route renders without document overflow',async ({page})=>{
 await page.goto('/#shop');
 await expect(page.getByRole('heading',{name:/Discover your signature/i})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
});
test('homepage accessibility scan',async ({page},testInfo)=>{
 await page.goto('/');
 await expect(page.locator('#sv-main')).toBeVisible();
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
 await testInfo.attach('axe-results',{body:JSON.stringify(result.violations,null,2),contentType:'application/json'});
 expect(result.violations.filter(v=>v.impact==='critical').map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))).toEqual([]);
});

test('performance sharing is opt-in and skips private pages',async({page})=>{
 const sent=[];
 await page.route('**/api/field-performance',route=>{
  sent.push(route.request().postDataJSON());
  return route.fulfill({status:204});
 });
 await page.goto('/');
 await expect(page.locator('#sv-navigation-schema')).toHaveCount(1);
 await page.getByRole('button',{name:'Skip to main content'}).press('Enter');
 await page.goto('/#privacy-policy');
 const pref=page.getByRole('checkbox',{name:/Share performance measurements/});
 await expect(pref).not.toBeChecked();
 await pref.check();
 await page.goto('/#cart');
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
 await expect(page.locator('#sv-navigation-schema')).toHaveCount(0);
 await page.reload();
 await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
 await page.getByRole('button',{name:'Skip to main content'}).press('Enter');
 expect(sent).toEqual([]);
 await page.goto('/');
 await page.reload();
 await expect(page.locator('#sv-navigation-schema')).toHaveCount(1);
 await page.waitForLoadState('networkidle');
 await page.getByRole('button',{name:'Skip to main content'}).press('Enter');
 await expect.poll(()=>sent.length).toBeGreaterThan(0);
 for(const reading of sent){
  expect(Object.keys(reading).sort()).toEqual(['band','metric','page']);
  expect(reading.page).toBe('home');
 }
 await page.goto('/#privacy-policy');
 await pref.uncheck();
 await expect(pref).not.toBeChecked();
});

test('public pages fit supported mobile, tablet and desktop widths',async ({page})=>{
 test.setTimeout(120000);
 const widths=[320,375,430,768,1024,1366,1920];
 const routes=['/','/#shop','/#cart','/#account','/#wishlist','/#my-orders','/#track-order','/#contact','/#enquiry','/#gallery','/#about'];
 for(const width of widths){
  await page.setViewportSize({width,height:900});
  for(const route of routes){
   await page.goto(route);
   await expect(page.locator('#sv-main')).toBeVisible();
   await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),{message:route+' at '+width+'px'}).toBeLessThanOrEqual(1);
  }
 }
});

test('public route WCAG accessibility audit',async({page},testInfo)=>{
 test.setTimeout(120000);
 const findings=[];
 for(const route of ['/#shop','/#cart','/#account','/#wishlist','/#my-orders','/#track-order','/#contact','/#enquiry','/#gallery','/#about','/#shipping-policy','/#return-policy','/#privacy-policy']){
  await page.goto(route);
  await expect(page.locator('#sv-main h1').first()).toBeVisible();
  const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  findings.push({route,violations:result.violations});
 }
 await testInfo.attach('public-wcag-audit',{body:JSON.stringify(findings,null,2),contentType:'application/json'});
 expect(findings.flatMap(({route,violations})=>violations.filter(v=>v.impact==='critical').map(v=>({route,id:v.id,nodes:v.nodes.map(n=>n.target)})))).toEqual([]);
});


test('atelier campaign artwork loads and shopping remains accessible',async({page})=>{
 for(const width of [375,1366]){
  await page.setViewportSize({width,height:900});
  await page.goto('/');
  const hero=page.locator('.sv-reference-hero-photo');
  await expect(hero).toBeVisible();
  await expect.poll(()=>hero.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  await expect(page.getByRole('link',{name:/Explore collection/})).toBeVisible();
  await page.getByRole('link',{name:/Explore collection/}).click();
  await expect(page.getByRole('heading',{name:/Discover your signature/i})).toBeVisible();
  await page.goto('/#gallery');
  const collection=page.locator('.sv-atelier-collection-head img');
  await expect(collection).toBeVisible();
  await expect.poll(()=>collection.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
 }
});

test('Phase 52 initial homepage uses smaller CSS and switches safely on navigation',async({page})=>{
 const requests=[];
 page.on('request',req=>{if(new URL(req.url()).pathname.endsWith('.css'))requests.push(new URL(req.url()).pathname)});
 await page.goto('/');
 await expect(page.getByRole('heading',{name:/Fragrance rooted/})).toBeVisible();
 const full=()=>requests.filter(url=>/\/assets\/index-[^/]+\.css$/.test(url));
 expect(requests.filter(url=>/\/assets\/route-home-[^/]+\.css$/.test(url))).toHaveLength(1);
 expect(full()).toHaveLength(0);
 const before=await page.locator('.sv-home-campaign').evaluate(el=>({display:getComputedStyle(el).display,background:getComputedStyle(el).backgroundColor,layout:el.getBoundingClientRect().width}));
 await page.getByRole('link',{name:/Explore collection/}).click();
 await expect(page.locator('.collection-page')).toBeVisible();
 expect(full()).toHaveLength(1);
 await page.goto('/#home');
 await expect(page.getByRole('heading',{name:/Fragrance rooted/})).toBeVisible();
 const after=await page.locator('.sv-home-campaign').evaluate(el=>({display:getComputedStyle(el).display,background:getComputedStyle(el).backgroundColor,layout:el.getBoundingClientRect().width}));
 expect(after).toEqual(before);
});

test('hero preload matches the responsive picture and the heritage image is lower priority',async({page})=>{
 await page.goto('/');
 const hero=page.locator('.sv-reference-hero-photo');
 await expect(hero).toBeVisible();
 await expect(hero).toHaveAttribute('fetchpriority','high');
 const hint=await page.evaluate(()=>({preload:document.querySelector('link[rel="preload"][as="image"][type="image/avif"]')?.imageSrcset,picture:document.querySelector('.sv-home-campaign picture source')?.srcset}));
 expect(hint.preload).toEqual(hint.picture);
 expect(hint.picture).toContain('640w');
 await expect(page.locator('.sv-retail-editorial-art img')).toHaveAttribute('fetchpriority','low');
 await expect(page.locator('.sv-retail-editorial-art img')).toHaveAttribute('srcset',/atelier-heritage-480\.webp 480w/);
});

test('help and missing-page links work on compact and desktop screens',async({page})=>{
 await page.goto('/404.html');
 await expect(page.getByRole('link',{name:'Home',exact:true})).toHaveAttribute('href','/');
 await expect(page.getByRole('link',{name:'Shop',exact:true})).toHaveAttribute('href','/#shop');
 await page.goto('/docs.html');
 await expect(page.getByRole('heading',{name:'Shopping help'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('link',{name:'Track an order'}).click();
 await expect(page.getByLabel('Checkout phone number')).toBeVisible();
});

test('built HTML serves public metadata and a private noindex fallback before JS runs',async({request})=>{
 const origin='https://sugandhvirasat.vercel.app';
 const sitemap=await request.get('/sitemap.xml');
 expect(sitemap.ok()).toBeTruthy();
 const locations=[...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]));
 expect(locations).toHaveLength(8);
 for(const {pathname} of locations){
  const response=await request.get(pathname==='/'?'/':'/pages'+pathname+'.html');
  expect(response.ok()).toBeTruthy();
  const source=await response.text();
  expect(source).toContain('rel="canonical" href="'+origin+pathname+'"');
  expect(source).toContain('property="og:url" content="'+origin+pathname+'"');
  expect(source).toContain('id="sv-intro"');
  if(pathname!=='/')expect(source).toContain('id="sv-navigation-schema"');
 }
 const privatePage=await (await request.get('/pages/private.html')).text();
 expect(privatePage).toContain('name="robots" content="noindex,nofollow"');
 expect(privatePage).not.toContain('rel="canonical"');
 expect(privatePage).not.toContain('property="og:url"');
});
