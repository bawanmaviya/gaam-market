import {NextResponse} from "next/server";
import {env} from "@/lib/db";import {currentUser,allowed} from "@/lib/session";
import {isPublicRole} from "@/lib/domain";
import {random,saveTicket,googleConfig,authorizationUrl} from "@/lib/google";
export async function POST(req:Request){
 if(req.headers.get("origin")!==env().APP_ORIGIN)return new Response("Invalid origin",{status:403});
 const cfg=googleConfig();if(!cfg)return new Response("Google sign-in needs operator configuration.",{status:503});
 const data=await req.formData(),role=String(data.get("role")??""),link=data.get("intent")==="link";
 const user=await currentUser();
 if(link&&(!user||user.role==="admin"||user.status==="suspended"))return new Response("Link unavailable",{status:403});
 if(!await allowed("google:start",500))return new Response("Try again later",{status:429});
 const state=random(),nonce=random(),verifier=random();
 await saveTicket({purpose:"login",state,nonce,verifier,...(link?{linkId:user!._id.toString()}:{}),...(isPublicRole(role)?{role}:{})});
 return NextResponse.redirect(authorizationUrl(cfg.id,cfg.callback,state,nonce,verifier),303);
}
