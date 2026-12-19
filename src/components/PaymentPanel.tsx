import type { WithId } from "mongodb";
import { database,type User } from "@/server/mongo";
import type { Order } from "@/server/orders";
import { showWindow } from "@/server/orders";
import { displayPrice } from "@/lib/product";
import { ActionForm } from "./ActionForm";

export async function PaymentPanel({order,user}:{order:WithId<Order>;user:WithId<User>}) {
  const p=order.payment;
  const d=order.delivery;
  const seller=user.role==="shop",admin=user.role==="admin",rider=user.role==="rider";
  const steps:string[]=[];
  if(!p && !d && user.role==="customer")steps.push("choose");
  if(seller && p?.method==="shop" && p.state==="unpaid" && !d)steps.push("paid");
  if(rider && p?.state==="collected" && p.settlement!=="confirmed")steps.push("report");
  if((seller||admin) && p?.state==="collected" && p.settlement!=="confirmed" && (admin||p.settlement==="reported")){
    steps.push("confirm");
    if(p.settlement !== "disputed") steps.push("dispute");
  }
  if(rider && d?.state==="picked up")steps.push("failed");
  if(seller && d?.state==="failed")steps.push("returned");
  const labels:Record<string,string>={choose:"Choose payment method",paid:"Confirm product payment received",report:"Report shop payment",confirm:"Confirm shop settlement",dispute:"Dispute settlement",failed:"Report failed delivery",returned:"Confirm parcel returned"};
  const db=await database();
  const old= d?.state==="returned" ? await db.windows.findOne({_id:order.receipt?.windowId}) : null;
  const slots=old && user.role==="customer" ? await db.windows.find({origin:old.origin,destination:old.destination,fee:order.receipt?.fee,payout:order.receipt?.payout,remaining:{$gt:0},cutoff:{$gt:new Date()}}).toArray():[];
  return <section>
    {p && <p>Product payment: {p.method==="cod"?"Cash on delivery":"Direct to shop"} · {p.state}. Settlement: {p.settlement??"pending"}.</p>}
    {p?.dueAt && p.state==="collected" && p.settlement!=="confirmed" && <p>{p.dueAt<new Date()?"Overdue. ":""}Settle {displayPrice(order.receipt!.subtotal)} by {showWindow(p.dueAt)} IST.</p>}
    {user.role !== "customer" && p?.reference && <p>Payment report: {p.settlementMethod} · {p.reference}</p>}
    {p?.riderEarnings!==undefined && <p>Delivery fee collected: {displayPrice(p.deliveryFeeCollected??0)}. Rider earnings: {displayPrice(p.riderEarnings)}.</p>}
    {steps.map(step=><ActionForm command="money" button={labels[step]} key={step}>
      <input type="hidden" name="id" value={order._id.toString()}/><input type="hidden" name="step" value={step}/>
      {step==="choose" && <label>Product payment<select name="method"><option value="cod">Cash on delivery</option><option value="shop">Pay shop directly</option></select></label>}
      {step==="report" && <label>Payment method<select name="method"><option value="upi">Direct UPI to shop</option><option value="cash">Cash handover</option></select></label>}
      <label>Reason or payment reference<input name="reason" required maxLength={180}/></label>
    </ActionForm>)}
    {slots.length>0 && <ActionForm command="money" button="Request another delivery">
      <input type="hidden" name="id" value={order._id.toString()}/><input type="hidden" name="step" value="retry"/>
      <input type="hidden" name="reason" value="Customer requested rebooking"/>
      <label>Same-price delivery window<select name="window" required>{slots.map(s=><option key={s._id.toString()} value={s._id.toString()}>{showWindow(s.start)}</option>)}</select></label>
    </ActionForm>}
    {user.role !== "customer" && order.moneyEvents?.map((e,i)=><p key={i}>{e.action} · {showWindow(e.at)} · {e.reason}</p>)}
  </section>;
}
