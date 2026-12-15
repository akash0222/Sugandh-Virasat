export const cancellable=["New","Confirmed","Packed"];
export function orderOptions(order,now=Date.now()){
 const cancellation=order.cancellation?.status||null;
 if(order.status!=="Delivered")return {cancellation,canRequestCancellation:!cancellation&&cancellable.includes(order.status)};
 const event=order.statusHistory?.find(e=>e.status==="Delivered");
 const delivered=event?.at?new Date(event.at).getTime():NaN;
 if(!Number.isFinite(delivered)||delivered>now)return {canReturn:false,returnUntil:null};
 const end=delivered+7*86400000;
 return {canReturn:now<=end,returnUntil:new Date(end).toISOString()};
}
