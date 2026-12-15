import {createHmac,timingSafeEqual,randomUUID} from "node:crypto";

export function testConfig(email,env=process.env){
 const {RAZORPAY_TEST_KEY_ID:key,RAZORPAY_TEST_SECRET:secret,PAYMENT_TEST_EMAIL:tester}=env;
 if(!tester||tester!==email||!secret||!/^rzp_test_[a-zA-Z0-9]+$/.test(key||""))return null;
 return {key,secret};
}
const mac=(secret,value)=>createHmac("sha256",secret).update(value).digest("hex");
const equal=(value,expected)=>typeof value==="string"&&/^[0-9a-f]{64}$/i.test(value)&&
 timingSafeEqual(Buffer.from(value,"hex"),Buffer.from(expected,"hex"));
const ticket=(secret,email,id,amount,expires)=>mac(secret,JSON.stringify(["test",email,id,amount,expires]));

export async function startTest(config,email,amount,send=fetch){
 const {key,secret}=config;
 if(!Number.isSafeInteger(amount)||amount<100)throw Error("Invalid test amount");
 const response=await send("https://api.razorpay.com/v1/orders",{
  method:"POST",signal:AbortSignal.timeout(10000),redirect:"error",
  headers:{Authorization:"Basic "+Buffer.from(key+":"+secret).toString("base64"),"Content-Type":"application/json"},
  body:JSON.stringify({amount,currency:"INR",receipt:randomUUID()})
 });
 if(!response.ok)throw Error("Test gateway unavailable");
 const order=await response.json();
 if(!/^order_[a-zA-Z0-9]+$/.test(order.id)||order.amount!==amount||order.currency!=="INR")throw Error("Test order mismatch");
 const expires=Date.now()+900000;
 return {key,amount,id:order.id,expires,ticket:ticket(secret,email,order.id,amount,expires)};
}

export function verifyTest({secret},email,body){
 const {id,amount,expires,razorpay_payment_id:payment}=body||{};
 if(!Number.isSafeInteger(expires)||Date.now()>=expires||typeof id!=="string"||typeof payment!=="string"||
  !/^pay_[a-zA-Z0-9]+$/.test(payment)||!equal(body.ticket,ticket(secret,email,id,amount,expires)))return false;
 return body.razorpay_order_id===id&&equal(body.razorpay_signature,mac(secret,id+"|"+payment));
}
