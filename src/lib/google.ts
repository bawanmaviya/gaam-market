import "server-only";
import { cookies } from "next/headers";
import { createHash,randomBytes } from "node:crypto";
import {createRemoteJWKSet,jwtVerify} from "jose";
import {database,env} from "./db";
import {digest} from "./session";
import type {PublicRole} from "./domain";

type Ticket={key:string,purpose:"login"|"onboarding",expiresAt:Date,state?:string,nonce?:string,verifier?:string,linkId?:string,role?:PublicRole,email?:string,subject?:string};
const keys=createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const cookieName="gaam_google_flow";
export const random=()=>randomBytes(32).toString("base64url");
async function collection(){
 const c=(await database()).db.collection<Ticket>("googleFlows");
 await c.createIndex({key:1},{unique:true});await c.createIndex({expiresAt:1},{expireAfterSeconds:0});return c;
}
export async function saveTicket(fields:Omit<Ticket,"key"|"expiresAt">){
 const token=random(),expiresAt=new Date(Date.now()+600000);
 await (await collection()).insertOne({...fields,key:digest(token),expiresAt});
 (await cookies()).set(cookieName,token,{httpOnly:true,sameSite:"lax",secure:env().APP_ORIGIN.startsWith("https:"),path:"/",expires:expiresAt});
}
export async function ticket(purpose:Ticket["purpose"],consume=false){
 const token=(await cookies()).get(cookieName)?.value;if(!token)return null;
 const query={key:digest(token),purpose,expiresAt:{$gt:new Date()}};
 const c=await collection();return consume?c.findOneAndDelete(query):c.findOne(query);
}
export function googleConfig(){
 const {APP_ORIGIN,AUTH_GOOGLE_ID:id,AUTH_GOOGLE_SECRET:secret}=env();
 if(!id||!secret)return null;
 return {id,secret,callback:APP_ORIGIN+"/api/auth/google/callback"};
}
export function authorizationUrl(id:string,callback:string,state:string,nonce:string,verifier:string){
 const u=new URL("https://accounts.google.com/o/oauth2/v2/auth");
 u.search=new URLSearchParams({client_id:id,redirect_uri:callback,response_type:"code",scope:"openid email",state,nonce,code_challenge:createHash("sha256").update(verifier).digest("base64url"),code_challenge_method:"S256"}).toString();return u;
}
export async function exchange(code:string,verifier:string,nonce:string){
 const cfg=googleConfig();if(!cfg)throw Error("Google unavailable");
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",cache:"no-store",body:new URLSearchParams({grant_type:"authorization_code",client_id:cfg.id,client_secret:cfg.secret,redirect_uri:cfg.callback,code,code_verifier:verifier})});
 if(!r.ok)throw Error("Exchange failed");
 const {id_token}=await r.json();const {payload}=await jwtVerify(id_token,keys,{algorithms:["RS256"],issuer:["https://accounts.google.com","accounts.google.com"],audience:cfg.id,requiredClaims:["exp","iat","sub","nonce","email"]});
 if(payload.nonce!==nonce||payload.email_verified!==true||typeof payload.email!=="string"||!payload.sub||(payload.azp!==undefined&&payload.azp!==cfg.id))throw Error("Invalid identity");
 return {subject:payload.sub,email:payload.email.toLowerCase()};
}
