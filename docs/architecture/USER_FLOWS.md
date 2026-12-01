# Journeys and lifecycle transitions

1. **Customer.** Choose buying/booking, verify phone, choose language, village and landmark. Login opens customer home. Search by shop/product or provider. Confirm one shop basket, price and window, track acceptance and share the drop code at receipt. For services choose a fixed-price listing and time, confirm completed work and cash, then review. If a price changes, a shop declines or a worker misses the visit, the customer can revise, cancel or open a case.
2. **Shop owner.** Choose selling, verify phone, provide name, shop/category, address, photos, hours and coverage. Capture applicable licence/GST verification privately and defer bank details until needed. Pending login shows application status. Approval opens Orders. Review new basket against shelf, accept or reject with reason, pack and mark ready. Give assigned rider pickup proof at physical handover. Missed preparation deadline opens a rebooking decision.
3. **Delivery partner.** Choose delivery, verify phone, enter home/work locations, regular route and times, vehicle, capacity and applicable identity/licence verification. Approval opens Trips. Accept or decline offer, inspect stops, confirm each package and complete each drop using recipient proof. Record cash at handover and compare shift balance with admin receipt. Report absence, refusal or damage with custody retained until documented return. Decline before custody permits backup assignment.
4. **Service provider.** Choose offering services, verify phone, give identity, service area, skills, languages, experience, pricing and availability. After approval, login opens Jobs. Publish fixed-scope listings, accept/reject slot, record arrival/start/completion, then wait for customer confirmation and cash acknowledgement. On scope change stop and request agreement. On overlap offer another slot through a new request.
5. **Super Admin.** Provision privately, enroll second factor and log in to Operations. Review commercial applications and restrict approvals to each role, maintain categories/zone/trips, monitor open work, assign backup, acknowledge cash handover and resolve cases. State corrections require documented evidence and compensating entries. Failed verification leaves a reason visible to applicant and allows resubmission.

Commercial membership lifecycle is incomplete → pending → approved or rejected. Rejected applicants may edit and resubmit. Admin can suspend approved membership and review reinstatement. Losing one role cannot elevate or suspend another automatically.

### Shop order

```mermaid
stateDiagram-v2
 [*] --> Requested
 Requested --> Rejected: shop declines
 Requested --> Cancelled: customer cancels or cutoff expires
 Requested --> Accepted: shop confirms basket
 Accepted --> Preparing: shop starts
 Preparing --> Ready: shop seals parcel
 Ready --> Fulfilled: delivery proof recorded
 Ready --> Exception: failed or returned parcel
 Exception --> Ready: admin and customer reschedule
 Exception --> Cancelled: return confirmed
```

The parent order reflects its suborders. For P0 one fulfilled suborder completes it. After acceptance, cancellation is a case for the shop/admin to reconcile physical custody and inventory.

### Parcel

```mermaid
stateDiagram-v2
 [*] --> Queued
 Queued --> Assigned: dispatcher and rider confirm trip
 Assigned --> Queued: pre-pickup reassignment
 Assigned --> Collected: rider presents shop proof
 Collected --> InTransit: rider departs
 InTransit --> Delivered: customer code and COD receipt
 InTransit --> Failed: rider records reason
 Failed --> Returned: shop acknowledges return
```

Codes are separate from login OTPs, purpose-bound to parcel, recipient and attempt, hashed with short expiry, attempt-limited and single-use. On lost connectivity retain pending status and refetch. Failed proof triggers controlled support review. Rebooking creates a new attempt after custody is resolved.

### Service booking

```mermaid
stateDiagram-v2
 [*] --> Requested
 Requested --> Confirmed: provider accepts available slot
 Requested --> Rejected: provider declines
 Requested --> Cancelled: customer withdraws
 Confirmed --> Cancelled: authorized cancellation
 Confirmed --> Arrived: provider arrives
 Arrived --> Active: provider starts
 Active --> AwaitingCustomer: provider completes
 AwaitingCustomer --> ConfirmedWork: customer confirms
 ConfirmedWork --> Closed: cash acknowledged
 Confirmed --> Disputed: no-show
 AwaitingCustomer --> Disputed: customer contests
 Disputed --> Cancelled: admin resolves
 Disputed --> ConfirmedWork: agreed resolution
```

Rescheduling releases the prior slot only after the replacement is accepted atomically. P0 may cancel and explicitly rebook instead. The customer can review a closed booking once.
