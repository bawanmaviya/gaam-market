import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { MongoClient, ObjectId } from "mongodb";
import { chromium, expect } from "@playwright/test";
import { passwordHash } from "../src/lib/password";

const origin = "https://gaam-market.vercel.app";
async function run() {
  assert.equal(process.env.CONFIRM_TEST_DB, "gaam_market_preview");
  const client = new MongoClient(process.env.MONGODB_URI!);
  const db = client.db("gaam_market_preview");
  const browser = await chromium.launch({channel:"chrome"});
  const shop = new ObjectId(), customer = new ObjectId(), rider = new ObjectId();
  const from = new ObjectId(), to = new ObjectId(), window = new ObjectId();
  const now = new Date(), password = randomBytes(32).toString("hex");
  const shopName = "Synthetic checkout shop " + shop.toHexString().slice(-6);
  const email = (id:ObjectId) => id + "@example.invalid";
  const account = async (id:ObjectId) => {
    const context = await browser.newContext({baseURL:origin,viewport:{width:390,height:844}});
    const response = await context.request.post("/api/actions/login",{headers:{origin},data:{email:email(id),password}});
    assert.equal(response.status(),200,"Staging fixture sign-in");
    context.setDefaultTimeout(90000); context.setDefaultNavigationTimeout(90000); return context.newPage();
  };
  try {
    assert.ok(await db.collection("locations").findOne({demo:true,name:"Gadha"}));
    await db.collection("locations").insertMany([from,to].map((_id,index)=>({
      _id,key:"qa-"+_id,name:"Synthetic stop "+_id,state:"Gujarat",district:"QA",taluka:"QA",
      kind:index?"Village":"City",pin:"383001",active:true,demo:true,createdAt:now,updatedAt:now
    })));
    const hash = await passwordHash(password);
    await db.collection("users").insertMany([shop,customer,rider].map((_id,index)=>({
      _id,email:email(_id),passwordHash:hash,emailVerifiedAt:now,role:["shop","customer","rider"][index],
      status:"approved",name:"Synthetic checkout participant",location:(index?to:from).toString(),
      details:{address:"Synthetic staging landmark",shopName,route:"Synthetic route"},
      version:1,reviews:[],createdAt:now,updatedAt:now
    })));
    await db.collection("deliveryWindows").insertOne({_id:window,origin:from.toString(),destination:to.toString(),
      cutoff:new Date(+now+180000),start:new Date(+now+181000),end:new Date(+now+10800000),
      capacity:1,remaining:1,fee:4000,payout:4000,fixture:true});
    const seller = await account(shop);
    await seller.goto("/shop/products");
    await seller.getByLabel("Product name").fill("Synthetic test pack");
    await seller.getByLabel("Unit or pack size").fill("1 pack");
    await seller.getByLabel("Price").fill("25");
    await seller.getByRole("button",{name:"Add product"}).click();
    await expect(seller.getByText(/Synthetic test pack/).first()).toBeVisible({timeout:90000});
    console.log("Seller product published on staging.");
    const buyer = await account(customer);
    await buyer.goto("/shops/"+shop);
    await buyer.getByLabel("Quantity").fill("2");
    await buyer.getByRole("button",{name:"Add to cart"}).click();
    await buyer.waitForURL("**/customer/cart",{waitUntil:"commit"});
    await expect(buyer.getByText(/Total:/)).toContainText("90");
    await buyer.getByRole("button",{name:"Place order request"}).click();
    await buyer.waitForURL("**/customer/orders",{waitUntil:"commit"});
    await expect(buyer.getByText(/Order .*requested/)).toBeVisible();
    await seller.goto("/shop/orders");
    await seller.getByLabel("Availability").selectOption("confirmed");
    await seller.getByRole("button",{name:"Save decision"}).click();
    await expect(seller.getByText(/Order .*confirmed/)).toBeVisible({timeout:90000});
    await buyer.reload();
    await expect(buyer.getByText(/Order .*confirmed/)).toBeVisible();
    assert.equal((await db.collection("deliveryWindows").findOne({_id:window}))?.remaining,0);
    console.log("Customer checkout and shop confirmation passed.");
    const courier = await account(rider);
    await courier.goto("/rider/deliveries");
    await courier.getByLabel("Pickup location").selectOption(from.toString());
    await courier.getByRole("button",{name:"Save pickup location"}).click();
    const offer=courier.locator("article").filter({hasText:shopName});
    await expect(offer).not.toContainText("Synthetic staging landmark");
    await offer.getByRole("button",{name:"Claim delivery"}).click();
    await expect(courier.getByText("Deliver to Synthetic staging landmark")).toBeVisible({timeout:90000});
    await seller.reload();
    await seller.getByRole("button",{name:"Confirm shop handover"}).click();
    await expect(seller.getByText("Delivery: released by shop")).toBeVisible({timeout:90000});
    await courier.reload();
    await courier.getByRole("button",{name:"Confirm pickup"}).click();
    await expect(courier.getByLabel("Customer handover code")).toBeVisible({timeout:90000});
    console.log("Shop handover and pickup passed. Waiting for scheduled drop window.");
    const opening=+now+181000;
    while(Date.now()<opening) await new Promise(resolve=>setTimeout(resolve,Math.min(10000,opening-Date.now())));
    await buyer.reload();
    await buyer.getByRole("button",{name:"Get handover code"}).click();
    const message=buyer.getByRole("status").filter({hasText:"Your handover code"});
    await message.waitFor();
    const code=(await message.textContent())?.match(/\b\d{6}\b/)?.[0];
    assert.ok(code,"Customer received a handover code");
    await courier.getByLabel("Customer handover code").fill(code);
    await courier.getByLabel(/Collected/).check();
    await courier.getByRole("button",{name:"Confirm delivery"}).click();
    await expect(courier.getByText(/Order .*delivered/)).toBeVisible({timeout:90000});
    await buyer.reload();
    await expect(buyer.getByText("Delivery: delivered")).toBeVisible();
    const report=courier.locator("form").filter({has:courier.getByRole("button",{name:"Report shop payment"})});
    await report.getByLabel("Payment method").selectOption("upi");
    await report.getByLabel("Reason or payment reference").fill("Synthetic UPI receipt");
    await report.getByRole("button",{name:"Report shop payment"}).click();
    await expect(courier.getByText(/Settlement: reported/)).toBeVisible({timeout:90000});
    await seller.reload();
    const confirm=seller.locator("form").filter({has:seller.getByRole("button",{name:"Confirm shop settlement"})});
    await confirm.getByLabel("Reason or payment reference").fill("Synthetic shop bank receipt checked");
    await confirm.getByRole("button",{name:"Confirm shop settlement"}).click();
    await expect(seller.getByText(/Settlement: confirmed/)).toBeVisible({timeout:90000});
    const completed=await db.collection("orders").findOne({shopId:shop,customerId:customer});
    assert.equal(completed?.payment.settlement,"confirmed");
    assert.equal(completed?.payment.riderEarnings,4000);
    const failedId=new ObjectId(), nextWindow=new ObjectId();
    await db.collection("orders").insertOne({...completed,_id:failedId,payment:{method:"cod",state:"unpaid"},
      delivery:{riderId:rider,state:"picked up",assignedAt:new Date(),assignedBy:rider}});
    await db.collection("deliveryWindows").insertOne({_id:nextWindow,origin:from.toString(),destination:to.toString(),
      cutoff:new Date(Date.now()+3600000),start:new Date(Date.now()+7200000),end:new Date(Date.now()+10800000),
      capacity:1,remaining:1,fee:4000,payout:4000,fixture:true});
    await courier.reload();
    const fail=courier.locator("form").filter({has:courier.getByRole("button",{name:"Report failed delivery"})});
    await fail.getByLabel("Reason or payment reference").fill("Synthetic unavailable customer");
    await fail.getByRole("button",{name:"Report failed delivery"}).click();
    await expect(courier.getByText(/Order .*failed/)).toBeVisible({timeout:90000});
    await seller.reload();
    const returned=seller.locator("form").filter({has:seller.getByRole("button",{name:"Confirm parcel returned"})});
    await returned.getByLabel("Reason or payment reference").fill("Synthetic parcel returned intact");
    await returned.getByRole("button",{name:"Confirm parcel returned"}).click();
    await expect(seller.getByText("Delivery: returned")).toBeVisible({timeout:90000});
    await buyer.reload();
    await buyer.getByRole("button",{name:"Request another delivery"}).click();
    await expect(buyer.getByText(/Order .*requested/)).toBeVisible({timeout:90000});
    assert.equal((await db.collection("orders").findOne({_id:failedId}))?.status,"requested");
    console.log("Hosted COD collection, UPI settlement confirmation, failed delivery, shop return and customer rebooking passed.");
    console.log("Hosted route claim, shop handover, rider pickup and customer-code delivery passed.");
    console.log("Hosted product creation, two-unit checkout, 90 rupee total, capacity reservation and seller confirmation passed.");
  } finally {
    await browser.close();
    try {
      await db.collection("orders").deleteMany({shopId:shop,customerId:customer});
      await db.collection("products").deleteMany({shopId:shop});
      await db.collection("sessions").deleteMany({userId:{$in:[shop,customer,rider]}});
      await db.collection("users").deleteMany({_id:{$in:[shop,customer,rider]}});
      await db.collection("deliveryWindows").deleteMany({origin:from.toString(),fixture:true});
      await db.collection("locations").deleteMany({_id:{$in:[from,to]}});
    } finally {await client.close();}
  }
}
run().catch(error=>{console.error(error.message);process.exitCode=1;});
