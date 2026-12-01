# Participant journeys

**Customer.** Choose Buy products or book services, verify phone, select locality/landmark. Login opens customer home. Choose a shop, review item total, fixed fee, payment method and next eligible window. Orders after cutoff move to the next open window. Until shop and rider confirm, show availability pending. Follow notices and give delivery PIN only at receipt. History provides review or support. Customers may place separate orders from several shops.

**Shop.** Choose selling, verify phone, complete shop/identity and applicable licensing, wait for admin approval, then enter the shop dashboard. Publish products under eligible commercial access, receive order notification, confirm availability, accept or decline. A combined accept-and-ready command records both events. Use ordinary packaging marked by order reference if helpful. Confirm handover in the shop's authenticated view against assigned rider and reference. A rider cannot self-attest shop release. Confirm actual payments in the shop payment view.

**Rider.** Choose delivery, verify route/vehicle and availability. Login opens open orders for route/date with package sizes. Claim one or more or receive admin assignment. Only assigned riders see precise addresses. Confirm collection with shop, start trip, deliver with a rate-limited single-use customer PIN distinct from login, report cash and shop payments. Unavailable before pickup releases a claim. After pickup record custody, return or supervised transfer before reassignment. Oversize/failed drops go to support and customer-agreed rebooking.

```mermaid
stateDiagram-v2
 [*] --> Placed
 Placed --> Accepted: shop
 Placed --> Cancelled: reject or withdraw
 Accepted --> Ready: shop
 Ready --> PickedUp: assigned rider and shop acknowledgement
 PickedUp --> OutForDelivery: rider
 OutForDelivery --> Delivered: valid customer PIN
 Accepted --> Cancelled: authorized cancellation
 Ready --> Cancelled: release reservation
```

**Cash and direct UPI.** Customer can pay product price to the shop's authenticated UPI destination. Shop checks its own bank receipt and confirms manually before pickup. Customer pays the rider the shown delivery fee at drop. UPI QR changes require owner reauthentication, admin review and audit. Customer screenshots or references are supporting evidence only. With COD, ₹500 products + ₹40 fee yields ₹540 collected, ₹40 rider earnings and ₹500 owed to the shop under the proposed equal-fee pilot rule. Payment source and confirmation actor appear on each receipt.

COD flow: payment pending → cash collected at confirmed delivery → settlement pending → rider reports cash or UPI transfer → shop confirms receipt. Show overdue from configured dueAt until confirmed, including a previously reported payment. Keep disputed status and event history; exclude disputed orders from confirmed totals. Order record stores shop, rider, reference, principal, fee, payout, collected amount, amount owed, due date, status, method, transfer reference, shop confirmation actor and timestamp. Prefer one UPI transfer per order; next-day cash with shop acknowledgement is an alternative. Later a single grouped transfer must allocate exact amounts to explicit outstanding orders of the same shop/rider. Underpayment stays outstanding and opens a case. Notify shop on report, rider on confirmation. Block additional COD when the configurable exposure limit or overdue policy triggers. Prepaid orders remain eligible. Admin investigates discrepancies; confirmation belongs to the receiving shop.

**Provider.** Choose offering services, verify phone/identity, enter skills, location, language, photos and availability. Approved provider login opens jobs. List fixed, hourly, daily, visiting, starting or on-request pricing. Customer sends description, location, preferred time and optional photo. Provider accepts/rejects, customer confirms final terms or price change, and the agreed amount is versioned. Requested → accepted → in progress → completed by customer confirmation. Rejection/withdrawal → cancelled. Agree reschedules atomically; no confirmed overlap. Customer pays provider directly and may review once. Disputes open support cases. No platform deduction.

**Super Admin.** Private provisioning, MFA, operations dashboard. Verify commercial roles, manage locations/categories and routes, reassign eligible orders, inspect overdue COD and support cases. Manage prices, role access, campaigns, coupons and manual renewal receipts with audit. Each other role sees only its own notices, profile and authorized business history.
