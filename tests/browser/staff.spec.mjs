import {test,expect} from '@playwright/test';
import {roleSections} from '../../api/staff-access.js';
const labels={overview:'Overview',products:'Products',commerce:'Inventory & Delivery',orders:'Orders',enquiries:'Enquiries',customers:'Customers',sales:'Sales Insights',staff:'Staff & Permissions',coupons:'Coupons & Discounts',returns:'Returns & Refunds',business:'Business Profile',storefront:'Homepage Content',activity:'Activity Logs',categories:'Categories',reviews:'Product Reviews'};
for(const role of ['catalog','fulfillment','support','analyst']){
 test(role+' sees only assigned navigation',async({page})=>{
  const requested=[];
  await page.route('**/api/**',async route=>{
   const path=new URL(route.request().url()).pathname;requested.push(path);
   if(path==='/api/admin/session')return route.fulfill({json:{role,sections:roleSections[role]}});
   if(['/api/admin/products','/api/admin/orders','/api/admin/enquiries'].includes(path))return route.fulfill({json:{items:[]}});
   return route.fulfill({status:403,json:{error:'Fixture blocked'}});
  });
  await page.goto('/#admin');
  await expect(page.getByRole('heading',{name:'Business dashboard'})).toBeVisible();
  if(!roleSections[role].includes("products")){await expect(page.getByRole("button",{name:/Add new fragrance/i})).toHaveCount(0);await expect(page.getByRole("heading",{name:"Product snapshot"})).toHaveCount(0);}
  if(!roleSections[role].includes("enquiries"))await expect(page.getByRole("heading",{name:"Customer activity",exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)).toBeLessThanOrEqual(1);
  const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
  if(await toggle.isVisible())await toggle.click();
  const nav=page.getByRole('navigation',{name:'Admin sections'});
  for(const [id,label] of Object.entries(labels)){
   const button=nav.getByRole('button',{name:label,exact:true});
   if(roleSections[role].includes(id))await expect(button).toBeVisible();
   else await expect(button).toHaveCount(0);
  }
  for(const id of ['products','orders','enquiries'])if(!roleSections[role].includes(id))expect(requested).not.toContain('/api/admin/'+id);
 });
}
