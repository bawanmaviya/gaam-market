# Village marketplace requirements

The owner's 39-section revision governs this plan. Gadha residents select a location, choose **Shop Products** or **Find Local Services**, and use Gujarati, Hindi or English on an ordinary phone. Same-evening delivery depends on shop acceptance and available rider capacity.

| Participant | Required experience |
|---|---|
| Customer | Free phone signup, address and landmark, eligible shops/categories, public storefront, product search, one-shop cart, itemized quote, payment choice, delivery window, order history, booking requests, reviews and support. |
| Shop owner | Mobile/identity verification, category, hours, photo and coverage. Manage prices, optional quantity/variants and availability, archive listings, accept/reject or accept-and-mark-ready. Confirm direct payments and rider remittances. View product sales, amounts actually received, outstanding and overdue by rider. Manage subscription. |
| Rider | Free verified membership, vehicle/size limits, regular route and availability. See eligible open orders, claim several, collect with ordinary packaging, identify by order reference, deliver with PIN, record cash and report shop payments. |
| Service provider | Individual, team or business profile with skills, language, coverage, availability, photo, portfolio, prices and ratings. Require only relevant identity/licence evidence. Receive and accept requests, agree price, do work, receive direct payment. Manage subscription. |
| Super Admin | Private provisioning, second factor, role verification, locations, categories, route settings, fees/payouts, exceptions, COD ageing, shop confirmations, plans, promotions, coupons, renewal history, complaints and audit. Use database-derived counts. |

Four public role cards lead to separate dashboards after login. Additional verified memberships can share an identity. Every server command checks role, ownership, verification, action-specific subscription eligibility and current state. Restricted goods stay disabled. Ordinary shop owners own their inventory. Platform income is fixed subscription fees from shops and service providers.

See [workflows](../architecture/USER_FLOWS.md), [subscription rules](SUBSCRIPTIONS.md), [scope](MVP_SCOPE.md) and [release checks](ACCEPTANCE_CRITERIA.md).
