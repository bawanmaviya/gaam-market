# Role routing and authority

| Verified session | Route | Commands and visibility |
|---|---|---|
| Customer | /customer | Own cart, orders, address, PIN, booking, agreed price, completion, reviews and support. Free. |
| Shop Owner | /shop | Own catalogue, accept/ready, release to assigned rider, confirm actual UPI/COD receipt and access own sales, unpaid orders and renewal. |
| Delivery Partner | /delivery | Eligible route list, claim or decline, assigned stops, pickup/drop proof, report remittance and own earnings/exposure. Free. |
| Service Provider | /provider | Own profile, availability, listing, accept/reschedule/start jobs, propose agreed fee and renew. |
| Super Admin | /admin | MFA, role approval, commercial settings, routes, COD exception review, subscription receipts, promotion/coupon management, audit. |

One user may hold independently verified memberships. Four public signup cards exclude admin. Pending or rejected applicants land on application status; eligible returning users enter their last permitted dashboard. Switching roles revalidates server membership. Keep admin sessions separate. Expired commercial access blocks acquisition only: history, renewal, settlement and completion remain accessible. Suspensions for safety go through operator-led resolution. Default deny unknown commands and cross-owner reads.
