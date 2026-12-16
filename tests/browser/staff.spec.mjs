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

test('owner recovers review queue and refreshes a conflicting moderation decision',async({page})=>{
 let attempts=0,changed=false;
 await page.route('**/api/**',route=>{
  const url=new URL(route.request().url()),path=url.pathname;
  if(path==='/api/admin/session')return route.fulfill({json:{role:'owner',sections:roleSections.owner}});
  if(path==='/api/admin/reviews/r1'){
   changed=true;
   return route.fulfill({status:409,json:{error:'Already moderated'}});
  }
  if(path==='/api/admin/reviews'){
   if(!attempts++)return route.fulfill({status:503,json:{error:'Review service unavailable'}});
   const older=url.searchParams.get('offset')==='100';
   const pending=url.searchParams.get('status')==='pending';
   return route.fulfill({json:{hasMore:!older&&!pending,items:changed?[]:[{id:'r1',code:older?'OLDER':'TEST',rating:4,status:'pending',text:'Fixture feedback'}]}});
  }
  return route.fulfill({json:{items:[]}});
 });
 await page.goto('/#admin');
 await expect(page.getByRole('heading',{name:'Business dashboard'})).toBeVisible();
 const toggle=page.getByRole('button',{name:'Toggle admin navigation'});
 if(await toggle.isVisible())await toggle.click();
 await page.getByRole('navigation',{name:'Admin sections'}).getByRole('button',{name:'Product Reviews',exact:true}).click();
 const panel=page.locator('.sv-admin-reviews');
 await expect(panel.getByRole('alert')).toContainText('Review service unavailable');
 await expect(panel.getByText('No matching reviews.')).toHaveCount(0);
 await panel.getByRole('button',{name:'Refresh'}).click();
 await panel.getByText('Older reviews').click();
 await expect(panel.getByText('OLDER',{exact:true})).toBeVisible();
 await panel.getByLabel('Review status').selectOption('pending');
 await expect(panel.getByText('TEST',{exact:true})).toBeVisible();
 await panel.getByRole('button',{name:'Approve'}).click();
 await expect(panel.getByText(/Another moderator/)).toBeVisible();
 await expect(panel.getByText('No matching reviews.')).toBeVisible();
});
