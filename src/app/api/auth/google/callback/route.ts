import {NextResponse} from "next/server";
import {database,env} from "@/lib/db";import {currentUser,startSession} from "@/lib/session";
import {exchange,saveTicket,ticket} from "@/lib/google";
export async function GET(req:Request){
 const url=new URL(req.url),back=(path:string)=>NextResponse.redirect(new URL(path,env().APP_ORIGIN),303);
 try{
 const flow=await ticket("login",true),code=url.searchParams.get("code");
 if(!flow?.nonce||!flow.verifier||!code||url.searchParams.get("state")!==flow.state)return back("/login?google=retry");
 const identity=await exchange(code,flow.verifier,flow.nonce);
 const {users}=await database();
 if(flow.linkId){
 const user=await currentUser();
 if(!user||user._id.toString()!==flow.linkId||user.email!==identity.email||user.role==="admin"||user.status==="suspended")return back("/login?google=retry");
 const linked=await users.updateOne({_id:user._id,email:identity.email,status:{$ne:"suspended"},googleSubject:{$exists:false}},{$set:{googleSubject:identity.subject,emailVerifiedAt:new Date(),updatedAt:new Date()},$inc:{version:1}});
 if(!linked.matchedCount)return back("/login?google=retry");
 return back("/"+user.role+"/profile?saved=1");
 }
 const existing=await users.findOne({googleSubject:identity.subject});
 if(existing){
 if(existing.role==="admin"||existing.status==="suspended")return back("/login?google=retry");
 await startSession(existing._id, existing.sessionVersion);return back("/"+existing.role+"/dashboard");
 }
 if(await users.findOne({email:identity.email}))return back("/login?google=link");
 await saveTicket({purpose:"onboarding",...identity,role:flow.role});
 return back(flow.role?"/signup/"+flow.role:"/signup");
 }catch{return back("/login?google=retry")}
}
