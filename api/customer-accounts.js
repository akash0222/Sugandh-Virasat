// Phone ownership is proven only by a configured real SMS Verify provider.
// Indian mobile numbers are normalized to a single E.164 identity.
export function customerPhone(value){
 if(typeof value!=="string")return null;
 const digits=value.replace(/[\s()-]/g,"");
 if(!/^(?:\+91|91)?[6-9][0-9]{9}$/.test(digits))return null;
 return "+91"+digits.slice(-10);
}
export function phoneVariants(phone){
 const canonical=customerPhone(phone);
 if(!canonical)return [];
 const local=canonical.slice(3);
 return [canonical,local,"91"+local];
}
export function customerWishlist(value){
 if(!Array.isArray(value)||value.length>40)return null;
 const codes=value.filter(x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x));
 return codes.length===value.length&&new Set(codes).size===codes.length?codes:null;
}
export function customerOrderSummary(order){
 return {id:String(order._id),status:order.status,createdAt:order.createdAt,
  total:order.total,currency:"INR",items:(order.items||[]).map(x=>({code:x.code,name:x.name,size:x.size,quantity:x.quantity}))};
}
export function otpConfigured(env=process.env){
 return Boolean(env.TWILIO_ACCOUNT_SID?.startsWith("AC")&&env.TWILIO_AUTH_TOKEN&&env.TWILIO_VERIFY_SERVICE_SID?.startsWith("VA")&&env.SESSION_SECRET?.length>=32);
}
export async function twilioVerify(action,phone,code,env=process.env,request=fetch){
 if(!otpConfigured(env))throw Object.assign(new Error("Customer OTP login is not configured"),{status:503});
 const endpoint="https://verify.twilio.com/v2/Services/"+encodeURIComponent(env.TWILIO_VERIFY_SERVICE_SID)+"/"+(action==="send"?"Verifications":"VerificationCheck");
 const values=new URLSearchParams({To:phone,...(action==="send"?{Channel:"sms"}:{Code:code})});
 const auth=Buffer.from(env.TWILIO_ACCOUNT_SID+":"+env.TWILIO_AUTH_TOKEN).toString("base64");
 const response=await request(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded",Authorization:"Basic "+auth},body:values.toString(),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Object.assign(new Error(response.status===429?"Too many verification requests":"SMS verification is temporarily unavailable"),{status:response.status===429?429:503});
 const result=await response.json();
 return action==="send"?result.status==="pending":result.status==="approved";
}
