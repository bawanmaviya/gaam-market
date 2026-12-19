import { MongoServerError, ObjectId, type WithId } from "mongodb";
import { z } from "zod";
import { productFields } from "../lib/product";
import { database, type User } from "./mongo";

export type Slot = {providerId:ObjectId; start:Date; price:number; location:string; title:string};
type Terms = {slotId:ObjectId; start:Date; price:number};
export type Booking = Terms & {
  providerId:ObjectId;
  customerId:ObjectId;
  location:string;
  address:string;
  title:string;
  description:string;
  status:"requested"|"accepted"|"working"|"finished"|"completed"|"cancelled";
  version:number;
  proposal?:Terms;
  history:Terms[];
  rating?:number;
  review?:string;
  createdAt:Date;
  updatedAt:Date;
};
export class BookingError extends Error {}
const reference=z.string().regex(/^[a-f0-9]{24}$/).transform(value=>new ObjectId(value));
const text=z.string().trim().min(2).max(180);
export async function bookingAction(user:WithId<User>,data:Record<string,string>) {
  if(user.status!=="approved" || !["provider","customer"].includes(user.role))
    throw new BookingError("An approved provider or customer account is required.");
  const db=await database();
  const now=new Date();
  const provider=user.role==="provider";
  try {
    if(data.step==="publish" && provider) {
      const date=z.iso.date().parse(data.date);
      const hour=z.string().regex(/^([01][0-9]|2[0-3])$/).parse(data.hour);
      const start=new Date(date+"T"+hour+":00:00+05:30");
      if(start<=now) throw new BookingError("Choose a future appointment.");
      await db.slots.insertOne({providerId:user._id,start,location:user.location,title:text.parse(data.title),price:productFields.shape.price.parse(data.price)});
      return;
    }
    const id=reference.parse(data.id);
    if(data.step==="request" && !provider) {
      const slot=await db.slots.findOne({_id:id,start:{$gt:now},location:user.location});
      if(!slot || !user.details.address || !await db.users.findOne({_id:slot.providerId,role:"provider",status:"approved",location:user.location}))
        throw new BookingError("Check the provider, location and your address.");
      const {_id,...details}=slot;
      await db.bookings.insertOne({...details,slotId:_id,customerId:user._id,address:user.details.address,
        description:text.parse(data.description),status:"requested",history:[],version:1,createdAt:now,updatedAt:now});
      return;
    }
    const key={_id:id,version:Number(data.version),...(provider?{providerId:user._id}:{customerId:user._id})};
    const job=await db.bookings.findOne(key);
    if(!job) throw new BookingError("Booking unavailable or changed. Refresh your bookings.");
    const changes:Partial<Booking>={updatedAt:now};
    let clearProposal=false;
    if(data.step==="cancel" && ["requested","accepted"].includes(job.status)) {
      changes.status="cancelled";
      clearProposal=true;
    } else if(provider && data.step==="accept" && job.status==="requested" && job.start>now) {
      changes.status="accepted";
    } else if(provider && data.step==="propose" && job.status==="accepted") {
      const slot=await db.slots.findOne({_id:reference.parse(data.slot),providerId:user._id,location:job.location,title:job.title,start:{$gt:now}});
      if(!slot) throw new BookingError("Choose a future slot for this service.");
      changes.proposal={slotId:slot._id,start:slot.start,price:productFields.shape.price.parse(data.price)};
    } else if(!provider && job.proposal && job.status==="accepted" && ["agree","decline"].includes(data.step)) {
      if(data.step==="agree") {
        if(job.proposal.start<=now) throw new BookingError("The proposed time has passed.");
        Object.assign(changes,job.proposal);
        changes.history=[...job.history,{slotId:job.slotId,start:job.start,price:job.price}];
      }
      clearProposal=true;
    } else if(provider && data.step==="start" && job.status==="accepted" && !job.proposal && job.start<=now) {
      changes.status="working";
    } else if(provider && data.step==="finish" && job.status==="working") {
      changes.status="finished";
    } else if(!provider && data.step==="complete" && job.status==="finished") {
      changes.status="completed";
    } else if(!provider && data.step==="review" && job.status==="completed" && !job.rating) {
      changes.rating=z.coerce.number().int().min(1).max(5).parse(data.rating);
      changes.review=text.parse(data.review);
    } else throw new BookingError("Check your role, appointment time and booking status.");
    const result=await db.bookings.updateOne(key,{$set:changes,$inc:{version:1},...(clearProposal?{$unset:{proposal:"" as const}}:{})});
    if(!result.modifiedCount) throw new BookingError("Booking changed. Refresh and try again.");
  } catch(error) {
    if(error instanceof MongoServerError && error.code===11000) throw new BookingError("This appointment is already reserved. Choose another time.");
    throw error;
  }
}
