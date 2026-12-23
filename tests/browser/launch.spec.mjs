import {test,expect} from "@playwright/test";
import {fork} from "node:child_process";
import {once} from "node:events";

for(const simulate of [true,false])test(simulate?"testing mode rejects sales and preserves stock and order history":"live local checkout through fulfilment, shipping and a printable order copy",async({browser,page})=>{
 test.setTimeout(160000);
 const child=fork(new URL("../fixtures/launch-store.mjs",import.meta.url),simulate?["--simulate"]:[],{execArgv:[]});
 const exit=once(child,"exit");
 const admin=await browser.newContext({viewport:page.viewportSize()});
 try{
  const [{origin,password}]=await Promise.race([once(child,"message"),exit.then(()=>{throw Error("Test service stopped before startup")})]);
  const visit=async(p,hash)=>p.goto(origin+"/#"+hash);
  const btn=(p,name)=>p.getByRole("button",{name});
  const link=(p,name)=>p.getByRole("link",{name});
  const fits=async p=>expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await visit(page,"shop");
  await page.getByRole("link",{name:"Fixture Rose",exact:true}).first().click();
  await page.getByRole("group",{name:"Choose pack / bottle size"}).getByRole("button",{name:"3 ml"}).click();
  await btn(page,/Buy now/i).click();
  await page.getByLabel("PIN code").fill("999999");
  await expect(page.getByText(/COD delivery is not available at this PIN/)).toBeVisible();
  await page.getByLabel("PIN code").fill("201307");
  await expect(page.getByLabel("City",{exact:true})).toHaveValue("Noida");
  await expect(page.getByLabel("State",{exact:true})).toHaveValue("Uttar Pradesh");
  await page.getByLabel("City",{exact:true}).fill("Noida Sector 62");
  await page.getByLabel("PIN code").fill("110001");
  await expect(page.getByLabel("City",{exact:true})).toHaveValue("New Delhi");
  await page.getByLabel("Full name").fill("Fixture Buyer");
  await page.getByLabel("Mobile number").fill("9999999999");
  await page.getByLabel("Delivery address").fill("123 Fixture Street");
  await expect(btn(page,simulate?/Simulate checkout/:/Place COD order/)).toBeDisabled();
  if(simulate)await expect(page.locator(".sv-payable")).toContainText("Simulated total");
  await link(page,/Sign in to continue checkout/).click();
  const message=once(child,"message");
  await page.getByLabel("Email address").fill("buyer@example.test");
  await btn(page,"Send email code").click();
  await expect(page.getByLabel("Verification code")).toBeVisible();
  await page.getByLabel("Verification code").fill((await message)[0].code);
  await btn(page,"Verify and sign in").click();
  await expect(page).toHaveURL(origin+"/#cart");
  await expect(page.getByLabel("Delivery address")).toHaveValue("123 Fixture Street");
  await expect(page.locator(".sv-payable strong")).toHaveText("₹195");
  if(simulate){
   await expect(page.getByRole("checkbox",{name:/Email me order/})).toHaveCount(0);
   await expect(btn(page,/Simulate checkout/)).toBeEnabled();
   // Keep the Secure session cookie in Chromium's loopback context.
   const status=await page.evaluate(async()=> (await fetch("/api/orders",{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({orderMode:"live"})
   })).status);
   expect(status).toBe(409);
   await btn(page,/Simulate checkout/).click();
   await expect(page.getByText("Test completed. No order was placed.")).toBeVisible();
   await expect(page.locator("#sv-test-results li strong")).toHaveText("₹195");
   const history=await page.evaluate(async()=> (await fetch("/api/customer/orders")).json());
   expect(history.items).toEqual([]);
   const catalogue=await (await page.request.get(origin+"/api/products")).json();
   expect(catalogue.items.find(p=>p.code==="TEST-ROSE").maxOrderQuantity["3 ml"]).toBe(3);
   await btn(page,"Clear test results").click();
   await expect(page.locator("#sv-test-results li")).toHaveCount(0);
   return;
  }
  await expect(page.getByRole("checkbox",{name:/Email me order/})).not.toBeChecked();
  await btn(page,/Place COD order/).click();
  await expect(page.getByRole("heading",{name:"Order request received"})).toBeVisible();
  const id=await page.locator(".sv-receipt .sv-reference-line strong").innerText();
  expect(id).toMatch(/^[a-f0-9]{24}$/);await fits(page);
  await link(page,/Track order status/).click();
  await expect(page.getByLabel("Order reference",{exact:true})).toHaveValue(id);
  await page.getByLabel("Checkout phone number").fill("9999999999");
  await btn(page,/^Track order/).click();
  await expect(page.locator(".sv-tracking-result")).toContainText("New");
  const staff=await admin.newPage();await visit(staff,"admin");
  await staff.getByLabel("Username").fill("launchowner");await staff.getByLabel("Password").fill(password);
  await btn(staff,/Sign in securely/).click();
  await expect(staff.getByRole("heading",{name:"Business dashboard"})).toBeVisible();
  await btn(staff,"Run checks").click();
  await expect(staff.getByText(/Checkout settings in place/)).toBeVisible();
  // The API adds its standard collections alongside the test product at startup.
  const catalogue=await page.request.get(origin+"/api/products");
  expect(catalogue.ok()).toBe(true);
  const {items}=await catalogue.json();
  const available=items.filter(p=>p.showPrice&&p.sizes.some(size=>p.availability[size]&&p.maxOrderQuantity[size]>0));
  expect(available.some(p=>p.code==="TEST-ROSE")).toBe(true);
  await expect(staff.getByText(available.length+" of "+items.length+" listed products")).toBeVisible();
  await fits(staff);
  const toggle=btn(staff,"Toggle admin navigation");if(await toggle.isVisible())await toggle.click();
  await staff.getByRole("navigation",{name:"Admin sections"}).getByRole("button",{name:"Orders",exact:true}).click();
  const status=staff.getByLabel("Update order status");
  async function advance(value){
   const update=staff.waitForResponse(r=>r.request().method()==="PATCH"&&r.url().endsWith("/api/admin/orders/"+id));
   await status.selectOption(value);expect((await update).status()).toBe(200);
   await expect(status).toHaveValue(value);await expect(status).toBeEnabled();
  }
  await advance("Confirmed");
  await btn(staff,"View order details").click();await btn(staff,"Edit dispatch").click();
  await staff.getByLabel("Courier (optional)").fill("Fixture Express");
  await staff.getByLabel("Tracking number (optional)").fill("TRACK48");
  await btn(staff,"Save dispatch details").click();
  await expect(staff.getByText("Dispatch details updated")).toBeVisible();
  await advance("Packed");await advance("Shipped");
  await visit(page,"account");
  const row=page.locator(".sv-account-order");
  await expect(row).toContainText("Shipped");
  await row.getByText("Order updates",{exact:true}).click();
  await expect(row).toContainText("TRACK48");await fits(page);
  const popup=page.waitForEvent("popup");
  await link(row,/Print order copy/).click();
  const copy=await popup;
  await expect(copy.getByRole("heading",{name:"Order copy"})).toBeVisible();
  await expect(copy.locator("dl .total")).toContainText("₹195.00");
  await expect(copy.getByText(/No GST calculation/)).toBeVisible();await fits(copy);
  await copy.emulateMedia({media:"print"});
  await expect(copy.locator("#print")).toBeHidden();
  await expect(copy.locator("table")).toContainText("Fixture Rose");
  await copy.close();
  await advance("Delivered");
  await page.reload();await expect(row).toContainText("Delivered");
  await expect(page.locator(".sv-account-orders .sv-account-order")).toHaveCount(1);
  await btn(page,/Sign out/).click();
  await expect(page.getByRole("heading",{name:"Customer sign-in"})).toBeVisible();
  expect((await page.request.get(origin+"/api/customer/orders/"+id+"/invoice")).status()).toBe(401);
 }finally{
  await admin.close();
  if(child.connected)child.disconnect();
  await exit;
 }
});
