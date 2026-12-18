"use client";
import { useState } from "react";

export function DeliveryCode({id}:{id:string}) {
  const [message,setMessage] = useState("");
  const [pending,setPending] = useState(false);
  async function issue() {
    setPending(true);
    try {
      const response = await fetch("/api/actions/delivery",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({step:"pin",id})});
      const data = await response.json();
      setMessage(response.ok ? "Your handover code is "+data.pin+". Share it only when you receive the parcel. Valid for 15 minutes." : data.error);
    } catch { setMessage("Unable to request a code. Try again."); }
    finally {setPending(false);}
  }
  return <><button type="button" className="button" onClick={issue} disabled={pending}>Get handover code</button><p role="status">{message}</p></>;
}
