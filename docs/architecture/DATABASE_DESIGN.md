# Proposed relational design

Use UUID keys, UTC instants, Asia/Kolkata for local trip calendars, integer paise, positive quantities and immutable address, item, charge and policy snapshots. Foreign keys restrict deletion of referenced business history. Archive listings and participants. P0 tables below can share one schema.

```mermaid
erDiagram
 USER ||--o{ MEMBERSHIP : holds
 MEMBERSHIP ||--o{ VERIFICATION : submits
 USER ||--o{ CUSTOMER_ORDER : places
 CUSTOMER_ORDER ||--|{ SHOP_ORDER : groups
 SHOP ||--o{ SHOP_ORDER : fulfils
 SHOP_ORDER ||--|{ ORDER_ITEM : contains
 SKU ||--o{ ORDER_ITEM : snapshots
 ROUTE ||--o{ TRIP : schedules
 TRIP ||--o{ PARCEL : carries
 SHOP_ORDER ||--o{ PARCEL : packs
 TRIP ||--o{ ASSIGNMENT : offers
 PROVIDER ||--o{ LISTING : offers
 LISTING ||--o{ BOOKING : receives
 USER ||--o{ BOOKING : requests
 PAYMENT ||--|{ LEDGER_LINE : posts
```

| Aggregate and ownership | Keys, columns and constraints |
|---|---|
| Identity | user(id=auth subject, locale, active_membership_id), role(code), membership(user_id, role, status) unique per pair. Active role must belong to user. Keep permission map versioned in code. verification(membership_id, private_object_key, reviewer_id, outcome, reason, timestamps). Separate public and private fields. |
| Location | place(id,parent_id,type,name,pin), zone(id,place_id,enabled), coverage(zone_id,shop_id or provider_id), address(user_id,zone_id,landmark,lines,optional coordinates). Seed country/state/district/taluka/settlement hierarchy. Multiple PINs via mapping when needed. |
| Catalogue | shop(owner_membership_id,slug unique,category,hours,status), category(parent_id,kind,enabled,regulated), product(shop_id,category_id,archived,name,description,image), sku(product_id,shop_id,code,unit,package,price_paise,mrp_paise,tax,weight,volume,mode). Unique(shop_id,code). Optional inventory(sku_id,on_hand,reserved,version) checks 0 ≤ reserved ≤ on_hand. |
| Shopping | cart(customer_id,shop_id), cart_item(cart_id,sku_id,qty), order(customer_id,idempotency_key,request_hash,total,address_snapshot), shop_order(order_id,shop_id,status,version), order_item(shop_order_id,sku_id,price/tax/discount snapshots,qty). Unique(customer_id,key). P0 enforces one shop. History rows record old/new state, actor, reason and event time. |
| Dispatch | partner(membership_id,home,work), vehicle(partner_id,limits), schedule(route_id,weekday,local_times), route(origin,destination,zone), trip(route_id,date,cutoff,prep_deadline,window,weight_limit,volume_limit), parcel(shop_order_id,trip_id,dimensions,status), assignment(trip_id,partner_id,status), confirmation(parcel_id,kind,proof_digest,used_at). One active assignment per trip and one successful pickup/drop of each type per parcel. |
| Services | provider(membership_id,skills,languages,experience), listing(provider_id,category_id,duration,price,scope), availability(provider_id,range), booking(customer_id,provider_id,listing_id,start,end,price_snapshot,state,version), booking_history. Use half-open ranges and PostgreSQL exclusion on provider and overlapping accepted/active interval. Validate availability including travel buffer. |
| Finance | payment(id,order_id or booking_id exactly one,amount,method,state,external_ref), journal(event_key unique,policy_snapshot), ledger_line(journal_id,account,side,paise), cod_receipt(parcel_id unique,partner_id,amount), cash_handover(partner_id,admin_id,receipt_key unique,amount). Reversal references original journal. Never edit a posted amount. |
| Operations | notification(user_id,membership_id,event_key,kind,read_at) unique recipient/event, review(booking_id unique,author,rating,moderation), case(subject,reporter,owner,state,resolution), audit(actor,action,target,reason,time). Public reviews exclude addresses and contact details. |
| Later extensions | Variant attributes, carts spanning shops, delivery groups, versioned quote + lines, refund(provider_reference unique), commission_rule(effective interval), settlement + allocations, teams, review links for other completed transaction types and permissions tables where customization becomes necessary. |

Index catalogue by shop/category/archive, coverage by zone, orders by shop/status/time and customer/time, trips by route/date, bookings by provider/start and customer/start, inbox by recipient/unread/time. Verify plans against pilot-sized fixtures. Forbid overlapping policy versions.

**Atomic boundaries.** Lock checkout/cart, validate price, coverage and cutoff, persist order/lines/key/history/notification together. Same key and payload returns original response, changed payload conflicts. Counted stock uses conditional reservation and releases once on cancellation. Confirmation-mode seller commits all lines or declines. Lock trip before checking sum of active parcel weights, volume and count, reserve and insert in one transaction. Claim assignment with conditional update and uniqueness. Lock booking on acceptance, enforce time exclusion in DB. Post delivery proof, COD receipt, balanced journal, history and notification together. Failed commit consumes neither code nor cash receipt. Enforce balanced debits/credits before finalizing each journal.
