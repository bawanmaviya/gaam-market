import Link from "next/link";
import type { WithId } from "mongodb";
import { currentUser } from "@/lib/session";
import { displayPrice } from "@/lib/product";
import { database,type User } from "@/server/mongo";
import { showWindow } from "@/server/orders";
import { ActionForm } from "./ActionForm";

export async function Services() {
  const db=await database();
  const user=await currentUser();
  const customer=user?.role==="customer";
  const locations=await db.locations.find({active:true}).toArray();
  const names=new Map(locations.map(l=>[l._id.toString(),l.name]));
  const workers=await db.users.find({role:"provider",status:"approved",location:customer?user.location:{$in:[...names.keys()]}},
    {projection:{name:1,location:1,details:1}}).toArray();
  const ids=workers.map(w=>w._id);
  const slots=await db.slots.find({providerId:{$in:ids},start:{$gt:new Date()}}).sort({start:1}).toArray();
  const jobs=await db.bookings.find({providerId:{$in:ids},status:{$ne:"cancelled"}},{projection:{slotId:1,rating:1,providerId:1}}).toArray();
  const busy=new Set(jobs.map(j=>j.slotId.toString()));
  return <div className="stack">
    {!workers.length && <p>No approved workers in this area yet.</p>}
    {workers.map(worker=>{
      const available=slots.filter(s=>s.providerId.equals(worker._id) && s.location===worker.location && !busy.has(s._id.toString()));
      const reviews=jobs.filter(j=>j.providerId.equals(worker._id) && j.rating);
      return <article className="panel" key={worker._id.toString()}>
        <h2>{worker.name}</h2><p>{worker.details.category} · {names.get(worker.location)}</p>
        <p>{worker.details.skills} · Experience: {worker.details.experience}</p>
        {reviews.length>0 && <p>{(reviews.reduce((sum,j)=>sum+j.rating!,0)/reviews.length).toFixed(1)} / 5 ({reviews.length} {reviews.length===1?"review":"reviews"})</p>}
        {!available.length && <p>No open appointments.</p>}
        {available.map(slot=><details key={slot._id.toString()}>
          <summary>{slot.title} · {showWindow(slot.start)} IST · {displayPrice(slot.price)}</summary>
          {customer ? <ActionForm command="booking" button="Request booking">
            <input type="hidden" name="step" value="request"/><input type="hidden" name="id" value={slot._id.toString()}/>
            <p>One hour at {user.details.address}. Pay the worker directly. Your address is shared after acceptance.</p>
            <label>Describe the work<textarea name="description" required minLength={2} maxLength={180}/></label>
          </ActionForm> : <Link href="/login">Sign in as a customer to book</Link>}
        </details>)}
      </article>;
    })}
  </div>;
}

export async function Bookings({user}:{user:WithId<User>}) {
  const db=await database();
  const provider=user.role==="provider";
  const jobs=await db.bookings.find(provider?{providerId:user._id}:{customerId:user._id}).sort({updatedAt:-1}).toArray();
  const slots=provider?await db.slots.find({providerId:user._id,start:{$gt:new Date()}}).sort({start:1}).toArray():[];
  const people=await db.users.find({_id:{$in:jobs.map(j=>provider?j.customerId:j.providerId)}},{projection:{name:1}}).toArray();
  if(user.status!=="approved") return <p>Account approval is required for bookings.</p>;
  return <div className="stack">
    {provider ? <details className="panel"><summary>Manage availability</summary>
      <ActionForm command="booking" button="Publish appointment">
        <input type="hidden" name="step" value="publish"/>
        <label>Service name<input name="title" required minLength={2} maxLength={180}/></label>
        <label>Date<input type="date" name="date" required/></label>
        <label>Start hour (IST)<select name="hour">{Array.from({length:24},(_,i)=><option value={String(i).padStart(2,"0")} key={i}>{i}:00</option>)}</select></label>
        <label>One-hour price (₹)<input type="number" name="price" min="0.01" step="0.01" required/></label>
      </ActionForm>
      {slots.map(s=><p key={s._id.toString()}>{s.title} · {showWindow(s.start)} IST · {displayPrice(s.price)}</p>)}
    </details>:<Link href="/services">Find local workers</Link>}
    {!jobs.length && <p>No bookings yet.</p>}
    {jobs.map(job=>{
      const action=(step:string,button:string,fields?:React.ReactNode)=><ActionForm command="booking" button={button}>
        <input type="hidden" name="step" value={step}/><input type="hidden" name="id" value={job._id.toString()}/>
        <input type="hidden" name="version" value={job.version}/>{fields}
      </ActionForm>;
      const options=slots.filter(s=>s.title===job.title && s.location===job.location);
      return <article key={job._id.toString()} className="panel">
        <h2>{job.title}</h2><p>{people.find(p=>p._id.equals(provider?job.customerId:job.providerId))?.name} · {job.status}</p>
        <p>{showWindow(job.start)} IST · {displayPrice(job.price)} · Pay worker directly</p>
        <p>{job.description}</p>
        {provider && ["accepted","working","finished"].includes(job.status) && <p>Visit {job.address}</p>}
        {provider && job.status==="requested" && action("accept","Accept booking")}
        {["requested","accepted"].includes(job.status) && action("cancel",provider?"Decline booking":"Cancel booking")}
        {job.proposal && <><p>Proposed: {showWindow(job.proposal.start)} IST · {displayPrice(job.proposal.price)}</p>
          {!provider && <>{action("agree","Agree to changes")}{action("decline","Keep original booking")}</>}</>}
        {provider && job.status==="accepted" && <>
          {options.length>0 && <details><summary>Change time or price</summary>{action("propose","Send proposal",<>
            <label>Appointment<select name="slot" defaultValue={job.slotId.toString()}>{options.map(s=><option key={s._id.toString()} value={s._id.toString()}>{showWindow(s.start)} IST</option>)}</select></label>
            <label>Proposed fee (₹)<input type="number" name="price" defaultValue={job.price/100} min="0.01" step="0.01" required/></label></>)}</details>}
          {!job.proposal && (job.start<=new Date()?action("start","Start work"):<p>Refresh at the appointment time to start work.</p>)}
        </>}
        {provider && job.status==="working" && action("finish","Mark work finished")}
        {!provider && job.status==="finished" && action("complete","Confirm completion")}
        {!provider && job.status==="completed" && !job.rating && action("review","Submit review",<>
          <label>Rating out of 5<input name="rating" type="number" min="1" max="5" required/></label>
          <label>Review<textarea name="review" required minLength={2} maxLength={180}/></label></>)}
        {job.rating && <p>{job.rating}/5 · {job.review}</p>}
      </article>;
    })}
  </div>;
}
