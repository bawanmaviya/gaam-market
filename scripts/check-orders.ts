import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { database, type User } from "../src/server/mongo";
import { env } from "../src/server/environment";
import { moneyAction, settlementDeadline } from "../src/server/payments";
import { deliveryAction } from "../src/server/deliveries";
import { checkout, createWindow, decideOrder, quote, setQuantity } from "../src/server/orders";

async function check() {
  if (env().MONGODB_DB !== "gaam_market_dev") throw Error("Development Atlas required.");
  const db = await database(), now = new Date();
  const ids = [new ObjectId(),new ObjectId()];
  const actor = (role: User["role"], loc: ObjectId) => {
    const _id=new ObjectId();
    return {_id, role, email:_id+"@example.invalid",status:"approved" as const,name:"Synthetic test",
      location:loc.toString(), details:{address:"Test address",shopName:"QA shop"},createdAt:now,updatedAt:now,version:1,reviews:[]};
  };
  const shop=actor("shop",ids[0]), buyer=actor("customer",ids[1]), other=actor("customer",ids[1]);
  const riders=[actor("rider",ids[1]),actor("rider",ids[1])];
  const owners=[shop._id,buyer._id,other._id,...riders.map(r=>r._id)], p=new ObjectId();
  try {
    await db.locations.insertMany(ids.map(_id=>({_id,key:_id.toString(),name:"QA",state:"QA",district:"QA",taluka:"QA",
      kind:"Village" as const,pin:"000000",active:true,demo:true,createdAt:now,updatedAt:now})));
    await db.users.insertMany([shop,buyer,other,...riders]);
    await db.products.insertOne({_id:p,shopId:shop._id,name:"QA item",unit:"pack",pricePaise:1500,availability:"available",version:1,createdAt:now,updatedAt:now});
    const base={productId:p.toString(),shopId:shop._id.toString(),cartId:"",version:"0",quantity:"2"};
    await setQuantity(buyer,base);
    await setQuantity(other,base);
    await assert.rejects(setQuantity(buyer,{...base,shopId:new ObjectId().toString(),version:"1"}));
    const cart=await db.orders.findOne({customerId:buyer._id}), second=await db.orders.findOne({customerId:other._id});
    assert.ok(cart && second);
    await assert.rejects(setQuantity(buyer,{...base,cartId:new ObjectId().toString(),version:"1"}), /cart changed/);
    const original=await quote(cart);
    const date=(ms:number)=>new Date(Date.now()+ms+19800000).toISOString().slice(0,16);
    await createWindow(actor("admin",ids[0]),{origin:ids[0].toString(),destination:ids[1].toString(),capacity:"1",fee:"40",payout:"40",
      cutoff:date(3600000),start:date(7200000),end:date(10800000)});
    const slot=await db.windows.findOne({origin:ids[0].toString()});
    assert.ok(slot);
    const form={id:cart._id.toString(),window:slot._id.toString(),quote:original.signature};
    await db.products.updateOne({_id:p},{$set:{pricePaise:1700}});
    await assert.rejects(checkout(buyer,form));
    form.quote=(await quote(cart)).signature;
    await Promise.all([checkout(buyer,form),checkout(buyer,form)]);
    assert.equal((await db.orders.findOne({_id:cart._id}))?.receipt?.subtotal,3400);
    const another={...form,id:second._id.toString()};
    await assert.rejects(checkout(other,another));
    await assert.rejects(decideOrder({...shop,_id:new ObjectId()},{id:form.id,decision:"confirmed"}));
    await decideOrder(shop,{id:form.id,decision:"declined"});
    await assert.rejects(decideOrder(shop,{id:form.id,decision:"declined"}));
    await checkout(other,another);
    await decideOrder(shop,{id:another.id,decision:"confirmed"});
    assert.equal((await db.windows.findOne({_id:slot._id}))?.remaining,0);
    const id=another.id;
    const admin=actor("admin",ids[0]);
    const action=(user:typeof shop,step:string,extra:Record<string,string>={})=>deliveryAction(user,{id,step,...extra});
    await assert.rejects(action(riders[0],"assign"));
    for(const rider of riders) await action(rider,"route",{origin:ids[0].toString()});
    await db.users.updateOne({_id:riders[0]._id},{$set:{deliveryOrigin:new ObjectId().toString()}});
    await assert.rejects(action(riders[0],"assign"), /outside this rider/);
    await action(riders[0],"route",{origin:ids[0].toString()});
    const claims=await Promise.allSettled(riders.map(r=>action(r,"assign")));
    assert.equal(claims.filter(result=>result.status==="fulfilled").length,1);
    const winner=riders[claims.findIndex(result=>result.status==="fulfilled")];
    const replacement=riders.find(r=>!r._id.equals(winner._id))!;
    await assert.rejects(action(winner,"pickup"));
    await action(winner,"release");
    await action(admin,"assign",{riderId:replacement._id.toString()});
    await assert.rejects(action(shop,"handover",{riderId:winner._id.toString()}));
    await action(shop,"handover",{riderId:replacement._id.toString()});
    await assert.rejects(action(replacement,"release"));
    await assert.rejects(action(winner,"pickup"));
    await action(replacement,"pickup");
    await assert.rejects(action(buyer,"pin"));
    const pin=await action(other,"pin");
    assert.ok(pin);
    await assert.rejects(action(replacement,"deliver",{pin}));
    await db.orders.updateOne({_id:second._id},{$set:{"receipt.start":now}});
    const wrong=pin==="100000"?"100001":"100000";
    for(let i=0;i<5;i++) await assert.rejects(action(replacement,"deliver",{pin:wrong}));
    await assert.rejects(action(replacement,"deliver",{pin}));
    await db.orders.updateOne({_id:second._id},{$set:{"delivery.pinIssuedAt":new Date(+now-61000)}});
    const fresh=await action(other,"pin");
    assert.ok(fresh);
    await action(replacement,"deliver",{pin:fresh,collected:"yes"});
    await assert.rejects(action(replacement,"deliver",{pin:fresh}));
    assert.equal((await db.orders.findOne({_id:second._id}))?.delivery?.state,"delivered");
    const money=(actor:typeof shop,step:string,extra:Record<string,string>={})=>moneyAction(actor,{id,step,reason:"Synthetic check",...extra});
    assert.equal(settlementDeadline(new Date("2026-12-18T20:00:00Z"),1).toISOString(),"2026-12-20T18:29:59.999Z");
    await assert.rejects(money(replacement,"confirm"));
    await money(replacement,"report",{method:"upi"});
    await money(shop,"dispute");
    await money(replacement,"report",{method:"cash"});
    await money(shop,"confirm");
    await assert.rejects(money(shop,"confirm"));
    const originalOrder=await db.orders.findOne({_id:second._id});
    assert.ok(originalOrder?.receipt);
    const fixtures=[new ObjectId(),new ObjectId(),new ObjectId()];
    const baseOrder={...originalOrder,payment:{method:"cod" as const,state:"unpaid" as const},delivery:undefined};
    for(const _id of fixtures) {
      const {delivery,...copy}=baseOrder;
      void delivery;
      await db.orders.insertOne({...copy,_id,receipt:{...originalOrder.receipt,subtotal:120000}});
    }
    const attempts=await Promise.allSettled(fixtures.slice(0,2).map(_id=>deliveryAction(replacement,{id:_id.toString(),step:"assign"})));
    assert.equal(attempts.filter(a=>a.status==="fulfilled").length,1);
    await db.orders.updateOne({_id:fixtures[2]},{$set:{payment:{method:"shop",state:"shop confirmed"}}});
    await deliveryAction(replacement,{id:fixtures[2].toString(),step:"assign"});
    const failedId=fixtures[attempts.findIndex(a=>a.status==="fulfilled")].toString();
    await deliveryAction(shop,{id:failedId,step:"handover",riderId:replacement._id.toString()});
    await deliveryAction(replacement,{id:failedId,step:"pickup"});
    await moneyAction(replacement,{id:failedId,step:"failed",reason:"Customer unavailable"});
    await assert.rejects(moneyAction(replacement,{id:failedId,step:"returned",reason:"Wrong actor"}));
    await moneyAction(shop,{id:failedId,step:"returned",reason:"Parcel received intact"});
    await db.windows.updateOne({_id:slot._id},{$inc:{remaining:1,capacity:1}});
    await moneyAction(other,{id:failedId,step:"retry",reason:"Retry requested",window:slot._id.toString()});
    assert.equal((await db.orders.findOne({_id:new ObjectId(failedId)}))?.status,"requested");
    await db.orders.deleteMany({_id:{$in:fixtures}});
    assert.equal(await db.orders.countDocuments({shopId:shop._id,status:"confirmed"}),1);
  } finally {
    await db.orders.deleteMany({shopId:shop._id});
    await db.windows.deleteMany({origin:ids[0].toString()});
    await db.users.deleteMany({_id:{$in:owners}});
    await db.products.deleteOne({_id:p});
    await db.locations.deleteMany({_id:{$in:ids}});
  }
}
check().then(()=>{console.log("Atlas order checks passed; fixtures removed.");process.exit(0);})
  .catch(error=>{console.error("Order check failed:",error.name,error.code ?? "");process.exit(1);});
