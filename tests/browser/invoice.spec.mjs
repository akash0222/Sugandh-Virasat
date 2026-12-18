import {test,expect} from "@playwright/test";
import {invoiceHtml} from "../../api/order-invoice.js";

test("invoice fits small screens, prints line items and hides controls in print",async({page})=>{
 const order={_id:"507f1f77bcf86cd799439011",createdAt:"2026-01-01T10:00:00Z",status:"Confirmed",
  name:"Fixture Buyer",address:"Test address",city:"Kannauj",state:"Uttar Pradesh",pincode:"209725",
  invoiceProfile:{invoicePrefix:"SHOP",displayName:"Fixture Store"},subtotal:400,discount:50,shipping:60,total:410,
  items:[{name:"Fixture Rose",size:"3 ml",code:"TEST-ROSE",quantity:2,unitPrice:200,lineTotal:400}]};
 await page.route("**/api/customer/orders/*/invoice",route=>route.fulfill({contentType:"text/html",body:invoiceHtml(order,"fixture"),
  headers:{"Content-Security-Policy":"default-src 'none'; style-src 'nonce-fixture'; script-src 'nonce-fixture'"}}));
 await page.addInitScript(()=>{window.print=()=>document.documentElement.dataset.printed="yes"});
 await page.goto("/api/customer/orders/"+order._id+"/invoice");
 await expect(page.getByRole("heading",{name:"Order copy"})).toBeVisible();
 await expect(page.getByText(/No GST calculation/)).toBeVisible();
 await expect(page.getByText("₹410.00",{exact:true})).toBeVisible();
 await expect(page.getByText("−₹50.00",{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const print=page.getByRole("button",{name:"Print / Save PDF"});
 await print.click();
 await expect(page.locator("html")).toHaveAttribute("data-printed","yes");
 await page.emulateMedia({media:"print"});
 await expect(print).toBeHidden();
 await expect(page.getByRole("table")).toContainText("Fixture Rose");
});
