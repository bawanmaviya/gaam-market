import {randomUUID,randomBytes} from "node:crypto";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {setTimeout as wait} from "node:timers/promises";
import assert from "node:assert/strict";
import {MongoClient,ObjectId} from "mongodb";

const origin="http://127.0.0.1:3187";
const {MONGODB_URI:uri,MONGODB_DB:name}=process.env;
if(!uri?.startsWith("mongodb+srv://") || name!=="gaam_market_dev") throw Error("Dedicated Atlas development database required.");
const client=new MongoClient(uri,{maxPoolSize:2,serverSelectionTimeoutMS:8000});
const run=randomUUID(), locationId=new ObjectId(),email=run+"@example.invalid",password=randomBytes(32).toString("hex");
let child,userId;
async function stop(){
 if(child && child.exitCode===null && child.signalCode===null){const exit=once(child,"exit");child.kill();await exit;}
 child=undefined;
}
async function start(){
 child=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3187"],{stdio:"ignore",windowsHide:true,env:{...process.env,APP_ORIGIN:origin}});
 for(let n=0;n<80;n++){
 await wait(250);
 if(child.exitCode!==null)throw Error("Probe server exited.");
 if(await fetch(origin+"/login").then(r=>r.ok,()=>false))return;
 }
 throw Error("Probe server unavailable.");
}
const db=client.db(name);
try {
 await client.connect();
 await db.collection("locations").insertOne({_id:locationId,key:run,name:"Temporary persistence probe",kind:"Village",active:true,demo:true,createdAt:new Date(),updatedAt:new Date()});
 await db.collection("settings").insertOne({key:run,probe:true});
 await start();
 const response=await fetch(origin+"/api/actions/register",{method:"POST",headers:{"content-type":"application/json",origin},body:JSON.stringify({role:"shop",email,password,name:"Temporary persistence probe",location:locationId.toString(),shopName:"Temporary probe",category:"Verification",description:"Removed after check"})});
 assert.equal(response.status,200);
 const cookie=response.headers.get("set-cookie")?.split(";")[0];assert.ok(cookie);
 const user=await db.collection("users").findOne({email});assert.ok(user);userId=user._id;
 assert.equal(user.status,"pending");
 await db.collection("users").updateOne({_id:userId},{$push:{reviews:{at:new Date(),actor:userId,reason:run,from:"pending",to:"pending"}}});
 await stop();await start();
 const page=await fetch(origin+"/shop/profile",{headers:{cookie},redirect:"manual"});
 assert.equal(page.status,200);assert.ok((await page.text()).includes("Temporary persistence probe"));
 assert.ok(await db.collection("users").findOne({_id:userId,"reviews.reason":run}));
 assert.ok(await db.collection("settings").findOne({key:run}));assert.ok(await db.collection("locations").findOne({_id:locationId}));
 console.log("Atlas registration, pending profile, revocable session, review record, location and settings survived application restart.");
}catch{console.error("Atlas persistence check failed; credentials suppressed.");process.exitCode=1;}
finally{
 await stop();
 try{
 userId??=(await db.collection("users").findOne({email}))?._id;
 if(userId){await db.collection("sessions").deleteMany({userId});await db.collection("users").deleteOne({_id:userId,email});}
 await db.collection("locations").deleteOne({_id:locationId,key:run});await db.collection("settings").deleteOne({key:run});
 console.log("Run-specific probe records cleaned up.");
 }catch{console.error("Probe cleanup requires review.");process.exitCode=1;}
 await client.close();
}
