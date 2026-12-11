import {S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
import {env} from "./environment";
import {awsCredentialsProvider} from "@vercel/oidc-aws-credentials-provider";

let client:S3Client|undefined;
function storageSettings(){
  const e = env();
  const region = e.S3_REGION ?? e.AWS_REGION;
  if (!region || !e.AWS_S3_BUCKET) return null;
  const base = {region, bucket: e.AWS_S3_BUCKET};
  if (e.S3_ACCESS_KEY_ID || e.S3_SECRET_ACCESS_KEY || e.S3_SESSION_TOKEN) {
    if (!e.S3_ACCESS_KEY_ID || !e.S3_SECRET_ACCESS_KEY) return null;
    return {...base, credentials: {
      accessKeyId: e.S3_ACCESS_KEY_ID,
      secretAccessKey: e.S3_SECRET_ACCESS_KEY,
      sessionToken: e.S3_SESSION_TOKEN,
    }};
  }
  if (!process.env.VERCEL) return {...base, credentials: undefined};
  if (!e.AWS_ROLE_ARN) return null;
  return {...base, credentials: awsCredentialsProvider({roleArn: e.AWS_ROLE_ARN})};
}
export function storageConfigured(){
  return Boolean(storageSettings());
}
function target(){
  const settings = storageSettings();
  if (!settings) throw new Error("S3 configuration required.");
  const {region, bucket, credentials} = settings;
  client ??= new S3Client({region, credentials});
  return {client,bucket};
}
export async function putImage(key:string,body:Buffer){
  const {client,bucket}=target();
  await client.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:body,ContentType:"image/webp",ServerSideEncryption:"AES256",CacheControl:"private, no-store"}));
}
export async function getImage(key:string){
  const {client,bucket}=target();
  const result=await client.send(new GetObjectCommand({Bucket:bucket,Key:key}));
  if(!result.Body)throw new Error("Image unavailable");
  return result.Body.transformToWebStream();
}
export async function deleteImage(key:string){
  const {client,bucket}=target();
  await client.send(new DeleteObjectCommand({Bucket:bucket,Key:key}));
}
