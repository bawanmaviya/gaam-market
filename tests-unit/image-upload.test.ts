import test from "node:test";import assert from "node:assert/strict";import sharp from "sharp";
import {readImage} from "../src/server/image-upload";
function request(data:Uint8Array,type:string){return new Request("http://localhost",{method:"POST",headers:{"content-type":type},body:new Blob([Uint8Array.from(data)])});}
test("decode and optimize an actual PNG",async()=>{const source=await sharp({create:{width:8,height:8,channels:3,background:"#fff"}}).png().toBuffer();assert.equal((await sharp(await readImage(request(source,"image/png"))).metadata()).format,"webp");});
test("reject false image and unsupported format",async()=>{for(const t of ["image/png","text/html"])await assert.rejects(readImage(request(new Uint8Array([0]),t)));});
test("bound image bytes before decoding",async()=>{await assert.rejects(readImage(request(new Uint8Array(3*1024*1024+1),"image/png")),/under 3 MiB/);});
