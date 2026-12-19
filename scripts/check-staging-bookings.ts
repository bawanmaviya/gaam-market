import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { MongoClient,ObjectId } from "mongodb";
import { chromium,expect,type Page } from "@playwright/test";
import { passwordHash } from "../src/lib/password";

async function run() {
  assert.equal(process.env.CONFIRM_TEST_DB,"gaam_market_preview");
  const client=new MongoClient(process.env.MONGODB_URI!);
  const db=client.db("gaam_market_preview");
  const browser=await chromium.launch({channel:"chrome"});
  const origin="https://gaam-market.vercel.app";
  const worker=new ObjectId(), buyer=new ObjectId(), place=new ObjectId();
  const ids=[worker,buyer];
  const password=randomBytes(32).toString("hex");
  const now=new Date(), title="Synthetic repair "+worker.toString().slice(-6);
  async function login(id:ObjectId) {
    const page=await browser.newPage({baseURL:origin,viewport:{width:390,height:844}});
    page.setDefaultTimeout(90000);
    const response=await page.request.post("/api/actions/login",{headers:{origin},data:{email:id+"@example.invalid",password}});
    assert.equal(response.status(),200);
    return page;
  }
  async function click(page:Page,name:string) {
    const navigation=page.waitForEvent("framenavigated",{predicate:frame=>frame===page.mainFrame()});
    await page.getByRole("button",{name,exact:true}).click();
    await navigation;
    await page.waitForLoadState("domcontentloaded");
  }
  try {
    assert.ok(await db.collection("locations").findOne({demo:true,name:"Gadha"}));
    await db.collection("locations").insertOne({_id:place,name:"Synthetic location",key:place.toString(),demo:true,active:true,kind:"Village",state:"Gujarat",district:"QA",taluka:"QA",pin:"383001",createdAt:now,updatedAt:now});
    const hash=await passwordHash(password);
    await db.collection("users").insertMany(ids.map((_id,index)=>({_id,email:_id+"@example.invalid",passwordHash:hash,
      role:index?"customer":"provider",name:index?"Synthetic buyer":"Synthetic worker",status:"approved",location:place.toString(),
      details:index?{address:"Synthetic landmark"}:{skills:"Repair",category:"Labour",experience:"2 years",pricing:"Hourly"},
      createdAt:now,updatedAt:now,version:1,reviews:[]})));
    const provider=await login(worker), customer=await login(buyer);
    await provider.goto("/provider/bookings");
    for(const hour of ["10","11"]) {
      await provider.getByText("Manage availability").click();
      await provider.getByLabel("Service name").fill(title);
      await provider.locator('input[name="date"]').fill(new Date(+now+172800000).toISOString().slice(0,10));
      await provider.getByLabel("Start hour").selectOption(hour);
      await provider.getByLabel("One-hour price").fill("150");
      await click(provider,"Publish appointment");
    }
    const slots=await db.collection("serviceSlots").find({providerId:worker}).sort({start:1}).toArray();
    assert.equal(slots.length,2);
    await customer.goto("/services");
    await customer.locator("summary").filter({hasText:title}).first().click();
    await customer.getByLabel("Describe the work").fill("Synthetic pipe repair");
    await click(customer,"Request booking");
    await expect(customer.getByText(/Synthetic worker · requested/)).toBeVisible();
    const post=(data:Record<string,string>)=>customer.request.post("/api/actions/booking",{headers:{origin},data});
    const competing={step:"request",id:slots[1]._id.toString(),description:"Synthetic collision"};
    const results=await Promise.all([post(competing),post(competing)]);
    assert.deepEqual(results.map(r=>r.status()).sort(),[200,409]);
    const jobs=db.collection("bookings");
    const first=await jobs.findOne({providerId:worker,slotId:slots[0]._id});
    const second=await jobs.findOne({providerId:worker,slotId:slots[1]._id});
    assert.ok(first && second);
    await provider.reload();
    const repair=provider.locator("article").filter({hasText:"Synthetic pipe repair"});
    await repair.getByRole("button",{name:"Accept booking"}).click();
    await repair.getByText("Change time or price").click();
    await repair.getByLabel("Appointment").selectOption(slots[1]._id.toString());
    await repair.getByLabel("Proposed fee").fill("175");
    await click(provider,"Send proposal");
    assert.equal((await post({step:"agree",id:first._id.toString(),version:"3"})).status(),409);
    assert.equal((await jobs.findOne({_id:first._id}))?.price,15000);
    assert.equal((await post({step:"cancel",id:second._id.toString(),version:"1"})).status(),200);
    await customer.reload();
    await click(customer,"Agree to changes");
    const agreed=await jobs.findOne({_id:first._id});
    assert.equal(agreed?.price,17500);
    assert.ok(agreed?.slotId.equals(slots[1]._id));
    console.log("Publishing, request, collision, acceptance, rescheduling and price consent passed.");
    await jobs.updateOne({_id:first._id},{$set:{start:new Date(Date.now()-60000)}});
    await provider.reload();
    await click(provider,"Start work");
    await click(provider,"Mark work finished");
    await customer.reload();
    await click(customer,"Confirm completion");
    await customer.getByLabel("Rating out of 5").fill("5");
    await customer.getByLabel("Review",{exact:true}).fill("Synthetic review");
    await click(customer,"Submit review");
    await expect(customer.getByText("5/5 · Synthetic review")).toBeVisible();
    assert.equal((await post({step:"review",id:first._id.toString(),version:"8",rating:"1",review:"Repeat"})).status(),409);
    await customer.goto("/services");
    await expect(customer.getByText(/5.0 .*1 reviews?/)).toBeVisible();
    assert.ok(await customer.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log("Work, customer completion, single review and mobile directory passed.");
  } finally {
    try {
      await db.collection("bookings").deleteMany({providerId:worker});
      await db.collection("serviceSlots").deleteMany({providerId:worker});
      await db.collection("sessions").deleteMany({userId:{$in:ids}});
      await db.collection("users").deleteMany({_id:{$in:ids}});
      await db.collection("locations").deleteOne({_id:place});
    } finally {await browser.close();await client.close();}
  }
}
run().catch(error=>{console.error(error.message.slice(0,450));process.exitCode=1;});
