import {randomBytes} from "node:crypto";

const escapeText=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=value=>Number.isFinite(value)?new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(value):"—";
export const invoiceAvailable=order=>["Confirmed","Packed","Shipped","Delivered"].includes(order?.status);
export function invoiceProfile(profile={}){
 return Object.fromEntries(["displayName","businessAddress","supportEmail","supportPhone","gstin","invoicePrefix"]
  .map(key=>[key,typeof profile?.[key]==="string"?profile[key]:""]));
}
export function invoiceHtml(order,nonce){
 const seller=order.invoiceProfile||{};
 const reference=(seller.invoicePrefix||"SV")+"-"+String(order._id).toUpperCase();
 const date=order.createdAt?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"long"}).format(new Date(order.createdAt)):"Unavailable";
 const lines=(order.items||[]).map(line=>`<tr><td>${escapeText(line.name)}<small>${escapeText(line.code)} · ${escapeText(line.size)}</small></td><td>${escapeText(line.quantity)}</td><td>${money(line.unitPrice)}</td><td>${money(line.lineTotal)}</td></tr>`).join("");
 const sellerLines=[seller.businessAddress,seller.supportEmail,seller.supportPhone].filter(Boolean);
 const destination=[order.name,order.address,[order.city,order.state,order.pincode].filter(Boolean).join(", ")].filter(Boolean);
 const subtotal=order.subtotal??(Number.isFinite(order.total)?order.total-(order.shipping||0)+(order.discount||0):null);
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Order copy · ${escapeText(reference)}</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#f5f3ec;color:#17392c;font:15px/1.5 system-ui,sans-serif}main{max-width:820px;margin:3vw auto;padding:clamp(16px,5vw,52px);background:white;border:1px solid #ded9ce}header,.parties,footer{display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:20px}header{padding-bottom:24px;border-bottom:2px solid #ba9859}h1{font:normal 34px Georgia,serif;margin:0 0 8px}h2{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#536656}small{display:block;color:#526157}button{background:#183e30;color:white;border:0;border-radius:5px;padding:13px 20px;cursor:pointer;font:inherit}section{flex:1 1 200px;overflow-wrap:anywhere}.parties{margin:12px 0 30px}table{width:100%;border-collapse:collapse;table-layout:fixed;font-variant-numeric:tabular-nums}td,th{text-align:right;vertical-align:top;padding:12px 4px;border-bottom:1px solid #d9ded8;overflow-wrap:anywhere}td:first-child,th:first-child{text-align:left;width:42%}th:nth-child(2){width:10%}thead{background:#f6f4ef}dl{margin:20px 0 32px auto;max-width:360px}dl div{display:flex;justify-content:space-between;margin:5px 0;gap:8px}dd{margin:0}.total{border-top:1px solid #ba9859;font-weight:700;padding-top:10px;font-size:18px}p{margin:6px 0;overflow-wrap:anywhere}footer{border-top:1px solid #d9ded8;padding-top:12px;font-size:13px;color:#526157}tr,dl{break-inside:avoid}@media screen and (max-width:500px){table{font-size:12px}td,th{padding:9px 2px}td:first-child,th:first-child{width:33%}}.kind{color:#465f52;font-size:14px;font-weight:600}header>div{min-width:0;max-width:100%}header p{overflow-wrap:anywhere}thead{display:table-header-group}footer{break-inside:avoid}@media print{@page{size:A4;margin:15mm}body{background:white}main{border:0;margin:0;padding:0;max-width:none}button{display:none}}
</style></head><body><main>
<header><div><h1>Order copy</h1><p class="kind">Cash on delivery · No GST calculation</p><p>${escapeText(reference)}</p><small>Ordered ${escapeText(date)} · ${escapeText(order.status)}</small></div><button type="button" id="print">Print / Save PDF</button></header>
<div class="parties"><section><h2>Seller</h2><strong>${escapeText(seller.displayName||"Sugandh Virasat")}</strong>${sellerLines.map(v=>"<p>"+escapeText(v)+"</p>").join("")}</section>
<section><h2>Deliver to</h2>${destination.map(v=>"<p>"+escapeText(v)+"</p>").join("")}</section></div>
<table aria-label="Ordered items"><thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${lines}</tbody></table>
<dl><div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>${order.discount>0?"<div><dt>Coupon discount</dt><dd>−"+money(order.discount)+"</dd></div>":""}<div><dt>Shipping</dt><dd>${money(order.shipping??0)}</dd></div><div class="total"><dt>Order total</dt><dd>${money(order.total)}</dd></div></dl>
<footer>This copy shows the order amounts recorded at checkout. It is neither a GST tax invoice nor proof of payment.</footer>
</main><script nonce="${nonce}">document.getElementById("print").addEventListener("click",()=>window.print())</script></body></html>`;
}
export function installInvoices(app,{auth,customerAuth,requireId,database}){
 function handler(customer){
  return async(req,res,next)=>{
   try{
    const id=requireId(req,res);if(!id)return;
    const db=await database();
    const order=await db.collection("orders").findOne({_id:id,...(customer?{customerEmail:req.customerEmail}:{})});
    if(!order)return res.status(404).send("Order unavailable.");
    if(!invoiceAvailable(order))return res.status(409).send("Order copies are available once the store confirms your order.");
    const nonce=randomBytes(18).toString("base64");
    res.set("Content-Security-Policy","default-src 'none'; style-src 'nonce-"+nonce+"'; script-src 'nonce-"+nonce+"'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
    res.set("Referrer-Policy","no-referrer").type("html").send(invoiceHtml(order,nonce));
   }catch(e){next(e)}
  };
 }
 app.get("/api/customer/orders/:id/invoice",customerAuth,handler(true));
 app.get("/api/admin/orders/:id/invoice",auth,handler(false));
}
