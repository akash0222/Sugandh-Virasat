import {ALL_SIZES,validVariant} from "./product-variants.js";
// Validate checkout using server-side catalogue prices; never trust client totals.
// Orders are COD requests pending merchant confirmation; no payment is collected here.
export const orderStates=["New","Confirmed","Packed","Shipped","Delivered","Cancelled"];
export const normalizeOrder=(body,products)=>{
 if(!body||typeof body!=="object"||Array.isArray(body))return {error:"Invalid order"};
 const str=(v,max)=>typeof v==="string"?v.trim().slice(0,max):"";
 const name=str(body.name,100),phone=str(body.phone,24).replace(/[\s()-]/g,""),
  address=str(body.address,300),city=str(body.city,100),state=str(body.state,100),
  pin=typeof body.pincode==="string"?body.pincode.trim():"",notes=str(body.notes,500);
 if(name.length<2||!/^\+?[0-9]{10,15}$/.test(phone)||address.length<10||city.length<2||state.length<2||!/^[1-9]\d{5}$/.test(pin))return {error:"Enter a valid name, phone and complete delivery address"};
 const lines=body.items;
 if(!Array.isArray(lines)||!lines.length||lines.length>20)return {error:"Choose 1 to 20 cart items"};
 const catalogue=new Map(products.map(p=>[p.code,p]));
 const items=[];let totalPaise=0,units=0;const seen=new Set();
 for(const line of lines){
  const code=typeof line?.code==="string"?line.code.trim():"",size=typeof line?.size==="string"?line.size.trim():"",qty=line?.quantity;
  if(!code||code.length>40||!ALL_SIZES.includes(size)||!Number.isInteger(qty)||qty<1||qty>10)return {error:"Invalid cart selection or quantity"};
  const key=code+"|"+size;if(seen.has(key))return {error:"Duplicate cart line"};seen.add(key);
  const p=catalogue.get(code);
  if(!p||p.active===false||p.showPrice!==true||!p.sizes?.includes(size)||!validVariant(p.category,size)||p.trackInventory!==true)return {error:"A selected fragrance is not available for checkout"};
  if(!Number.isInteger(p.stock?.[size])||p.stock[size]<qty)return {error:"Insufficient stock for "+p.name+" ("+size+")"};
  const price=p.prices?.[size];
  if(typeof price!=="number"||!Number.isFinite(price)||price<=0||price>9999999)return {error:"Price unavailable for "+code};
  const paise=Math.round(price*100);
  if(Math.abs(paise/100-price)>0.00001)return {error:"Invalid configured price"};
  const linePaise=paise*qty;totalPaise+=linePaise;units+=qty;
  if(units>30||totalPaise>1000000000)return {error:"Cart exceeds checkout limits"};
  items.push({code,name:p.name,size,quantity:qty,unitPrice:paise/100,lineTotal:linePaise/100});
 }
 return {order:{name,phone,address,city,state,pincode:pin,notes,items,total:totalPaise/100,currency:"INR",paymentMethod:"COD",paymentStatus:"Unpaid",status:"New",createdAt:new Date(),updatedAt:new Date()}};
};
