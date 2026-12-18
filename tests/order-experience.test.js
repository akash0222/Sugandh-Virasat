import test from "node:test";
import assert from "node:assert/strict";
import {invoiceHtml,invoiceAvailable,invoiceProfile} from "../api/order-invoice.js";
import {noticeMessage,pendingNotice} from "../api/order-notices.js";
import {publicDispatch} from "../api/order-detail.js";
import {trackingResponse} from "../api/order-tracking.js";
import {prepareTracking,takeTrackingReference} from "../src/order-references.js";

const order={_id:"507f1f77bcf86cd799439011",customerEmail:"a@example.test",phone:"9999999999",name:"Test & Co",status:"Shipped",total:210,discount:50,shipping:60,subtotal:200,items:[{name:"<Rose>",size:"3 ml",quantity:1,lineTotal:200,unitPrice:200}]};
test("invoice uses the stored merchant identity and escapes free text",()=>{
 const profile=invoiceProfile({displayName:"A & B",invoicePrefix:"SHOP",gstin:"SELLER_TAX_ID",privateNote:"Private"});
 assert.equal(profile.privateNote,undefined);
 const html=invoiceHtml({...order,invoiceProfile:profile},"nonce");
 assert.ok(html.includes("SHOP-"+order._id.toUpperCase()));
 assert.ok(html.includes("<h1>Order copy</h1>"));
 assert.ok(html.includes("No GST calculation"));
 assert.ok(!html.includes("SELLER_TAX_ID"));
 assert.ok(!html.includes("GSTIN"));
 assert.ok(html.includes("A &amp; B"));
 assert.ok(html.includes("&lt;Rose&gt;"));
 assert.ok(html.includes("−₹50.00"));
 assert.ok(html.includes("₹210.00"));
 assert.ok(!html.includes(order.customerEmail));
 assert.ok(!html.includes(order.phone));
 assert.ok(invoiceAvailable(order));
 for(const status of ["New","Cancelled","Unknown"])assert.equal(invoiceAvailable({status}),false);
});
test("tracking omits cancelled shipments and rejects invalid historic links",()=>{
 assert.deepEqual(publicDispatch({courier:"Courier",trackingUrl:"http://example.test/"}),{courier:"Courier"});
 assert.equal(trackingResponse(order,order.phone).discount,50);
 assert.equal(trackingResponse({...order,status:"Cancelled",dispatch:{courier:"Courier"}},order.phone).dispatch,null);
});
test("notification recipient comes from the verified order, without address or tracking URL",()=>{
 const updated={...order,emailNotice:pendingNotice("Shipped"),dispatch:{trackingUrl:"https://courier.example.test/123"}};
 assert.equal(noticeMessage(updated),null);
 const mail=noticeMessage({...updated,emailUpdates:true});
 assert.deepEqual(mail.to,[order.customerEmail]);
 assert.ok(mail.text.includes("shipped"));
 assert.ok(!mail.text.includes(order.phone));
 assert.ok(!mail.text.includes("courier.example.test"));
 assert.equal(noticeMessage({...updated,emailUpdates:true,customerEmail:null}),null);
});
test("receipt reference is carried only once",()=>{
 prepareTracking(order._id);
 assert.equal(takeTrackingReference(),order._id);
 assert.equal(takeTrackingReference(),"");
 prepareTracking("wrong");
 assert.equal(takeTrackingReference(),"");
});
