import {ObjectId} from "mongodb";
import {currentUser,allowed} from "@/lib/session";
import {database,env} from "@/lib/db";
import {InvalidImage,readImage} from "@/server/image-upload";
import {putImage,getImage,deleteImage,storageConfigured} from "@/server/storage";

type Asset={_id:ObjectId,owner:ObjectId,key:string,createdAt:Date,ready:boolean};
const failure=(error:string,status:number)=>Response.json({error},{status});
async function handle(req:Request){
  try{
    if(req.method!=="GET" && req.headers.get("origin")!==env().APP_ORIGIN)return failure("Invalid origin.",403);
    const user=await currentUser();
    if(!user||user.status==="suspended")return failure("An active account is required.",403);
    if(!storageConfigured())return failure("Storage is awaiting configuration.",503);
    const assets=(await database()).db.collection<Asset>("assets");
    if(req.method==="POST"){
      if(!await allowed("upload:"+user._id,12))return failure("Upload limit reached. Try later.",429);
      const body=await readImage(req);
      const id=new ObjectId(),key="gaam-dev/media/"+user._id+"/"+id+".webp";
      await assets.insertOne({_id:id,owner:user._id,key,createdAt:new Date(),ready:false});
      await putImage(key,body);
      const marked=await assets.updateOne({_id:id},{$set:{ready:true}});
      if(!marked.matchedCount){await deleteImage(key);return failure("Upload cancelled.",409);}
      return Response.json({id:id.toString()},{status:201});
    }
    const id=new URL(req.url).searchParams.get("id");
    if(!id && req.method==="GET"){
      const items=await assets.find({owner:user._id},{projection:{_id:1,ready:1}}).sort({_id:-1}).limit(50).toArray();
      return Response.json(items.map(a=>({id:a._id.toString(),ready:a.ready})),{headers:{"Cache-Control":"private, no-store"}});
    }
    if(!id||!ObjectId.isValid(id))return failure("Invalid file reference.",400);
    const asset=await assets.findOne({_id:new ObjectId(id),owner:user._id});
    if(!asset)return failure("File unavailable.",404);
    if(req.method==="DELETE"){
      await deleteImage(asset.key);
      await assets.deleteOne({_id:asset._id,owner:user._id});
      return new Response(null,{status:204});
    }
    if(!asset.ready)return failure("Upload incomplete.",409);
    return new Response(await getImage(asset.key),{headers:{"Content-Type":"image/webp","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
  }catch(e){return e instanceof InvalidImage?failure(e.message,422):failure("Storage temporarily unavailable.",503);}
}
export {handle as GET,handle as POST,handle as DELETE};
