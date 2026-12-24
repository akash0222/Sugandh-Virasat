import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {discoverProducts,matchesSearch} from "../src/catalogue-discovery.js";
import {readRoute,productPath,questionLink} from "../src/shop-routing.js";
import {detailSize,sellableSizes} from "../src/quick-add.js";
import {enquiryContact,whatsappNumber} from "../api/enquiry-contact.js";
import {deliveryTiming} from "../src/delivery.js";
import {orderMessage} from "../src/order-references.js";
import {trackingInput} from "../api/order-tracking.js";

const route=path=>readRoute(new URL(path,"https://example.org"));
test("Attar and its common spellings find the same catalogue as the category",()=>{
 const manifest=JSON.parse(readFileSync(new URL("../public/products/gallery-manifest.json",import.meta.url),"utf8"));
 const products=Object.entries(manifest).map(([code,p])=>({...p,code}));
 const attars=discoverProducts(products,{category:"Attar"});
 assert.equal(attars.length,20);
 for(const search of ["Attar","ITTAR","attars","ittars","itra"]){
  assert.deepEqual(discoverProducts(products,{search}),attars);
 }
 assert.deepEqual(discoverProducts(products,{search:"mogra attar"}).map(p=>p.code),["SV-002"]);
 assert.equal(matchesSearch({name:"Gulab Jal",category:"Rose Water"},"attar"),false);
});

test("pack survives product links, direct reloads and the question link without leaking into cart",()=>{
 const code="Rose & Oud",pack="12 ml",path=productPath(code,pack);
 for(const link of [path,"/#"+path.slice(1)])assert.deepEqual(route(link),{page:"product",code,pack});
 assert.deepEqual(route(path+"#cart"),{page:"cart"});
 assert.deepEqual(route(path+questionLink(code,"6 ml")),{page:"contact",productQuestion:true,code,pack:"6 ml"});
 assert.deepEqual(route("/#enquiry"),{page:"contact",productQuestion:true});
 assert.deepEqual(route("/#contact"),{page:"contact"});
});

test("sold-out and removed packs never switch silently to a cheaper bottle",()=>{
 const product={showPrice:true,trackInventory:true,sizes:["3 ml","12 ml"],prices:{"3 ml":150,"12 ml":580},
  availability:{"3 ml":true,"12 ml":false},maxOrderQuantity:{"3 ml":4,"12 ml":0}};
 assert.equal(detailSize(product),"3 ml");
 assert.equal(detailSize(product,"12 ml"),"12 ml");
 assert.deepEqual(sellableSizes(product),["3 ml"]);
 assert.equal(detailSize(product,"6 ml"),"");
 assert.equal(detailSize(null,"6 ml"),"");
});

test("each enquiry needs a valid reply method and WhatsApp uses the country code once",()=>{
 for(const input of [{},{phone:" "},{phone:"123"},{email:"bad@"},{email:"test@example..org"},{phone:[]},{email:"a@b.co\ncc:someone@test.invalid"}]){
  assert.ok(enquiryContact(input).error);
 }
 assert.deepEqual(enquiryContact({email:" Visitor+gift@Example.invalid "}),{phone:"",email:"visitor+gift@example.invalid"});
 const contact=enquiryContact({phone:"+91 (99999) 99999"});
 assert.deepEqual(contact,{phone:"+919999999999",email:""});
 assert.equal(whatsappNumber(contact.phone),"919999999999");
 assert.equal(whatsappNumber("9999999999"),"919999999999");
});

test("only a configured PIN window yields dates and general guidance stays tied to published policy",()=>{
 const policy="- Order processing typically takes 1–2 business days.\n- Estimated delivery is 3–7 business days after dispatch.\n- Other terms.";
 const general=deliveryTiming({available:true},policy);
 assert.match(general,/Order processing typically takes 1–2 business days/);
 assert.match(general,/3–7 business days after dispatch/);
 assert.doesNotMatch(general,/Other terms/);
 assert.match(deliveryTiming({available:true,minDays:1,maxDays:2},policy),/^Estimated delivery \d/);
 assert.match(deliveryTiming({available:true},"Contact us."),/date unavailable/);
 assert.equal(deliveryTiming({available:false},policy),"");
});

test("the order update contains a trackable reference and a clean link",()=>{
 const id="507f1f77bcf86cd799439011",phone="9999999999";
 const message=orderMessage({id,name:"Fixture",status:"Packed",phone});
 const lines=message.split("\n");
 assert.deepEqual(trackingInput({orderId:lines.find(line=>line===id),phone}),{orderId:id,phone});
 assert.ok(lines.includes("https://sugandhvirasat.vercel.app/#track-order"));
 assert.ok(!message.includes(phone));
 assert.equal(orderMessage({id:id.slice(-8)}),null);
});
