// Shared by the contact form and API. A request must have a usable reply address.
export function enquiryContact({phone="",email=""}={}){
 if(typeof phone!=="string"||typeof email!=="string")return {error:"Enter a WhatsApp number or email address."};
 const number=phone.trim().replace(/[ ()-]/g,"");
 const address=email.trim();
 if(!number&&!address)return {error:"Enter a WhatsApp number or email address so we can reply."};
 if(number&&(phone.length>24||!/^\+?[1-9]\d{9,14}$/.test(number)))return {error:"Enter a valid WhatsApp number with 10 to 15 digits."};
 if(address&&(address.length>254||!/^[-a-zA-Z0-9._+%]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/.test(address)||address.includes("..")||/^\.|\.@|@-|-(?:\.|$)|\.-/.test(address))){
  return {error:"Enter a valid email address."};
 }
 return {phone:number,email:address.toLowerCase()};
}

export function whatsappNumber(value){
 const number=String(value||"").replace(/\D/g,"");
 return number.length===10?"91"+number:number;
}
