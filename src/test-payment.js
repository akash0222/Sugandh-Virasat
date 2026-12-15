async function post(path,data){
 const res=await fetch("/api/customer/payment-test/"+path,{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)
 });
 const result=await res.json();
 if(!res.ok)throw Error(result.error||"Payment test failed");
 return result;
}
export async function testPayment(payload){
 const order=await post("start",payload);
 if(!order.ticket)throw Error("No test order received");
 if(!window.Razorpay)await new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://checkout.razorpay.com/v1/checkout.js";
  script.onload=resolve;
  script.onerror=()=>reject(Error("Could not load the test gateway"));
  document.head.append(script);
 });
 const result=await new Promise((resolve,reject)=>{
  const checkout=new window.Razorpay({
   key:order.key,order_id:order.id,amount:order.amount,currency:"INR",
   name:"Sugandh Virasat",description:"Test only · No store order",theme:{color:"#284333"},
   handler:resolve,modal:{ondismiss:()=>reject(Error("Payment test closed"))}
  });
  checkout.open();
 });
 const verified=await post("verify",{...result,...order});
 if(!verified.verified)throw Error("Could not verify test signature");
}
