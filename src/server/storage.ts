import {S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
import {env} from "./environment";
import {awsCredentialsProvider} from "@vercel/oidc-aws-credentials-provider";

let client:S3Client|undefined;
export function storageConfigured(){
  const e = env();
  return Boolean(e.AWS_REGION && e.AWS_S3_BUCKET && (!process.env.VERCEL || e.AWS_ROLE_ARN));
}
function target(){
  const {AWS_REGION:region,AWS_S3_BUCKET:bucket,AWS_ROLE_ARN:roleArn}=env();
  if(!region||!bucket)throw new Error("S3 configuration required.");
  if (process.env.VERCEL && !roleArn) throw new Error("Hosted S3 requires an IAM role.");
  client ??= new S3Client({
    region,
    credentials: process.env.VERCEL && roleArn ? awsCredentialsProvider({roleArn}) : undefined,
  });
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
