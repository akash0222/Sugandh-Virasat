// Audit entries record administrative changes without contact details or secrets.
export function inventoryAudit(product,stock,at=new Date()){
 return {type:"inventory.update",actor:"admin",reference:String(product._id),label:String(product.code||"Product"),
  before:{tracking:product.trackInventory===true,stock:Object.fromEntries((product.sizes||[]).map(size=>[size,product.stock?.[size]??0]))},
  after:{tracking:stock.trackInventory===true,stock:stock.stock},createdAt:at};
}
export function orderStatusAudit(order,next,at=new Date()){
 return {type:"order.status",actor:"admin",reference:String(order._id),label:"Order #"+String(order._id).slice(-8).toUpperCase(),
  before:{status:order.status},after:{status:next},createdAt:at};
}
