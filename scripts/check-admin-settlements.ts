import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { MongoClient, ObjectId } from "mongodb";
import { chromium, expect } from "@playwright/test";
import { passwordHash } from "../src/lib/password";
import { newSecret, totp } from "./totp";

async function check() {
  assert.equal(process.env.CONFIRM_TEST_DB,"gaam_market_preview");
  const client = new MongoClient(process.env.MONGODB_URI!);
  const db = client.db("gaam_market_preview");
  const origin = "https://gaam-market.vercel.app";
  const browser = await chromium.launch({channel:"chrome"});
  const admin = new ObjectId(), shop = new ObjectId(), rider = new ObjectId();
  const ids = [new ObjectId(),new ObjectId()];
  const now = new Date();
  const secret = newSecret(), password = randomBytes(32).toString("hex");
  const email = admin+"@example.invalid";
  try {
    assert.ok(await db.collection("locations").findOne({demo:true,name:"Gadha"}));
    await db.collection("users").insertOne({_id:admin,email,passwordHash:await passwordHash(password),
      totpSecret:secret,role:"admin",status:"approved",name:"Synthetic staging operator",details:{},
      location:"",version:1,reviews:[],createdAt:now,updatedAt:now});
    await db.collection("orders").insertMany(ids.map((_id,index)=>({
      _id,shopId:shop,customerId:new ObjectId(),status:"confirmed",version:1,lines:[],createdAt:now,updatedAt:now,
      receipt:{shopName:"Synthetic settlement shop",subtotal:5000,fee:4000,payout:4000,items:[],start:now,end:now,windowId:new ObjectId()},
      payment:{method:"cod",state:"collected",settlement:"reported",dueAt:new Date(+now+(index?86400000:-86400000)),reference:"Synthetic receipt",settlementMethod:"upi"},
      delivery:{state:"delivered",riderId:rider,assignedBy:rider,assignedAt:now,deliveredAt:now}
    })));
    const page=await browser.newPage({baseURL:origin,viewport:{width:390,height:844}});
    page.setDefaultTimeout(90000);
    const login=await page.request.post("/api/actions/login",{headers:{origin},data:{email,password,code:totp(secret)}});
    assert.equal(login.status(),200,"Operator sign-in");
    await page.goto("/admin/deliveries");
    const card=page.locator("article").filter({hasText:ids[0].toString()});
    await expect(card).toContainText("Overdue.",{timeout:60000});
    await expect(page.locator("article").filter({hasText:ids[1].toString()})).not.toContainText("Overdue.");
    console.log("Admin sign-in and overdue classification passed");
    async function submit(label:string,reason:string) {
      const button=card.getByRole("button",{name:label});
      await button.locator("xpath=ancestor::form").getByLabel("Reason or payment reference").fill(reason);
      await button.click();
    }
    await submit("Dispute settlement","Synthetic mismatch");
    await expect(card).toContainText("Settlement: disputed",{timeout:60000});
    await expect(card.getByRole("button",{name:"Dispute settlement"})).toHaveCount(0);
    const repeat=await page.request.post("/api/actions/money",{headers:{origin},data:{
      id:ids[0].toString(),step:"dispute",reason:"Duplicate synthetic dispute"
    }});
    assert.equal(repeat.status(),409);
    await submit("Confirm shop settlement","Synthetic receipt verified");
    await expect(card).toContainText("Settlement: confirmed",{timeout:60000});
    await expect(card).not.toContainText("Overdue.");
    const saved=await db.collection("orders").findOne({_id:ids[0]});
    assert.deepEqual(saved?.moneyEvents.map((e:{action:string})=>e.action),["dispute","confirm"]);
    for(const event of saved?.moneyEvents) assert.ok(event.actor.equals(admin) && event.at instanceof Date && event.reason);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log("Mobile dispute, resolution, audit and overdue clearance passed");
  } finally {
    try {
      await db.collection("sessions").deleteMany({userId:admin});
      await db.collection("users").deleteOne({_id:admin,email});
      await db.collection("orders").deleteMany({_id:{$in:ids},shopId:shop});
    } finally {await client.close();await browser.close();}
  }
}
check().catch(error=>{console.error(error.name,error.message.slice(0,220));process.exitCode=1;});
