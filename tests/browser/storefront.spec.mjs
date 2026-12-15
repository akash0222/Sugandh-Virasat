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
 await expect(page.getByRole('heading',{name:/Find your next signature scent/i})).toBeVisible();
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
