"use client";
import {useState} from "react";
type Item={id:string,ready:boolean};
export default function PrivateImages(){
 const [items,setItems]=useState<Item[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function refresh(){try{const r=await fetch("/api/files");if(!r.ok)throw Error();const list:Item[]=await r.json();setItems(list);setMessage(list.length?"":"No uploaded images.");}catch{setMessage("Could not load images.");}}
 function upload(file?:File){if(!file)return;if(file.size>3*1024*1024){setMessage("Choose an image under 3 MiB.");return;}setBusy(true);const x=new XMLHttpRequest();x.open("POST","/api/files");x.setRequestHeader("Content-Type",file.type);x.upload.onprogress=e=>{if(e.lengthComputable)setMessage(Math.round(e.loaded/e.total*100)+"% sent");};x.onload=()=>{setBusy(false);if(x.status===201){void refresh();}else setMessage("Upload failed. Check file type and configuration.");};x.onerror=()=>{setBusy(false);setMessage("Connection interrupted.");};x.send(file);}
 async function remove(id:string){try{const r=await fetch("/api/files?id="+id,{method:"DELETE"});if(!r.ok)throw Error();await refresh();}catch{setMessage("Could not delete image.");}}
 return <section className="panel"><h2>My private images</h2><p>JPEG, PNG or WebP, up to 3 MiB. Use ordinary photos only.</p><label>Upload photo<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>upload(e.target.files?.[0])}/></label><button type="button" onClick={refresh}>Show my images</button><p role="status">{message}</p><ul>{items.map(i=><li key={i.id}>{i.ready?<a href={"/api/files?id="+i.id}>Open photo</a>:"Incomplete upload"} · <button onClick={()=>remove(i.id)}>Delete</button></li>)}</ul></section>;
}
