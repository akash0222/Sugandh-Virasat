import {createHmac,randomInt,timingSafeEqual} from "node:crypto";
import {createRemoteJWKSet,jwtVerify} from "jose";

// Verified email is the common account identity across Google and email OTP.
// Historical guest COD orders are never linked merely because an email matches.
export function normalizedEmail(value){
 if(typeof value!=="string")return null;
 const email=value.trim().toLowerCase();
 return email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&!/[<>]/.test(email)?email:null;
}
export function customerWishlist(value){
 if(!Array.isArray(value)||value.length>40)return null;
 const codes=value.filter(x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x));
 return codes.length===value.length&&new Set(codes).size===codes.length?codes:null;
}
export function customerOrderSummary(order){
 return {id:String(order._id),status:order.status,createdAt:order.createdAt,total:order.total,
  currency:"INR",items:(order.items||[]).map(x=>({code:x.code,name:x.name,size:x.size,quantity:x.quantity}))};
}
export function emailEnabled(env=process.env){
 return Boolean(env.RESEND_API_KEY&&normalizedEmail(env.RESEND_FROM_EMAIL)&&env.SESSION_SECRET?.length>=32);
}
export function googleEnabled(env=process.env){
 return Boolean(env.GOOGLE_CLIENT_ID&&env.SESSION_SECRET?.length>=32);
}
export function codeDigest(email,code,secret){
 return createHmac("sha256",secret).update("customer-email-v1|"+email+"|"+code).digest("hex");
}
export function otpMatches(email,code,digest,secret){
 if(typeof digest!=="string"||!/^[a-f0-9]{64}$/.test(digest))return false;
 const left=Buffer.from(codeDigest(email,code,secret),"hex"),right=Buffer.from(digest,"hex");
 return timingSafeEqual(left,right);
}
export function generateEmailCode(){return String(randomInt(0,1000000)).padStart(6,"0")}
export async function sendEmailCode(email,code,env=process.env,request=fetch){
 if(!emailEnabled(env))throw Object.assign(new Error("Email verification is not configured"),{status:503});
 const response=await request("https://api.resend.com/emails",{
  method:"POST",headers:{"Authorization":"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},
  body:JSON.stringify({from:env.RESEND_FROM_EMAIL,to:[email],subject:"Sugandh Virasat sign-in code",
   text:"Your Sugandh Virasat sign-in code is "+code+". It expires in 10 minutes. Do not share this code."}),
  signal:AbortSignal.timeout(10000)
 });
 if(!response.ok)throw Object.assign(new Error("Email delivery is unavailable. Try again later."),{status:503});
 return true;
}
const googleJWKS=createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
export async function verifyGoogleIdToken(idToken,env=process.env,verify=jwtVerify){
 if(!googleEnabled(env))throw Object.assign(new Error("Google Sign-In is not configured"),{status:503});
 if(typeof idToken!=="string"||idToken.length>8000)throw Object.assign(new Error("Invalid Google sign-in token"),{status:400});
 const {payload}=await verify(idToken,googleJWKS,{audience:env.GOOGLE_CLIENT_ID,
  issuer:["accounts.google.com","https://accounts.google.com"],clockTolerance:"30s"});
 const email=normalizedEmail(payload.email);
 if(!payload.sub||payload.email_verified!==true||!email)throw Object.assign(new Error("Google email is not verified"),{status:401});
 return email;
}
