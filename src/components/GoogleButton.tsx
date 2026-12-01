import {googleConfig} from "@/lib/google";
export default function GoogleButton({role,link=false}:{role?:string,link?:boolean}){
 if(!googleConfig())return null;
 return <form method="post" action="/api/auth/google/start">{role&&<input type="hidden" name="role" value={role}/>}<input type="hidden" name="intent" value={link?"link":"signin"}/><button type="submit" className="button light">{link?"Link my Google account":"Continue with Google"}</button></form>;
}
