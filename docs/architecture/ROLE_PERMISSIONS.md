# Membership and ownership policy

Every protected action requires a verified session, an eligible active membership, a permitted command, a scoped resource and a valid state. Commercial approvals are independent. Public signup accepts only four role codes. Private admin accounts use separate privileged sessions and MFA. Default deny.

| Resource | Customer | Shop owner | Delivery partner | Service provider | Super Admin |
|---|---|---|---|---|---|
| Profile/application | Own identity/address | Own shop application | Own vehicle/route application | Own service application | Review minimum necessary evidence and audit decisions |
| Catalogue | Browse eligible | Manage own shop/SKUs | Package manifest only | Manage own listings | Categories, moderation, zones |
| Order | Create/read/cancel own | Accept/prepare own suborder | Assigned parcel only | — | Monitor and resolve cases |
| Trip and custody | Own delivery status/proof | Own pickup proof | Accept offer, assigned stops and proof submission | — | Configure trip, dispatch, recover |
| Booking | Request/confirm/review own | — | — | Own listing jobs and availability | Resolve audited exception |
| Money | Own receipts | Own sales balances | Own cash balance | Own acknowledged earnings | Reconcile, correct with audit |
| Notifications/cases | Own | Own | Own | Own | Assigned operations cases and aggregate counts |

Auth-to-destination map: customer → /customer, shop → /shop, delivery → /delivery, provider → /provider, admin → /admin. Unknown destination resolves from server membership. Pending, rejected or suspended membership → /application/status. A switch revalidates membership and clears prior dashboard data. Addresses are limited to active fulfilment, and public provider cards expose service area only.
