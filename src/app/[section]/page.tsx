import Link from "next/link";
import { notFound } from "next/navigation";
import { Entry, RouteStrip } from "@/components/Market";
import { dictionary } from "@/lib/locale";
export default async function PublicPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params,
    t = await dictionary();
  if (section === "services") {
    return <div className="wrap section">
      <h1>{t.serviceAction}</h1><p className="lead">Find workers and professionals in your area.</p>
      <div className="panel"><h2>Service listings open soon</h2>
        <p>Participant registration is open. Bookable services will appear in a later release.</p>
        <Link className="button" href="/become/provider">Offer your services</Link>
      </div>
    </div>;
  }
  if (section !== "how-it-works") notFound();
  return (
    <div className="wrap section">
      <h1>{t.how}</h1>
      <RouteStrip />
      <p className="lead">
        Shops prepare your items for a commuter’s scheduled evening journey.
        Delivery depends on shop confirmation, the route cutoff and available
        capacity.
      </p>
      <div className="stack">
        <Entry
          href="/become/shop"
          role="shop"
          title="Become a shop owner"
          description="Register your shop and request verification."
        />
        <Entry
          href="/become/rider"
          role="rider"
          title="Become a delivery partner"
          description="Share your route, vehicle and availability."
        />
        <Entry
          href="/become/provider"
          role="provider"
          title="Become a service provider"
          description="Introduce your skills and service area."
        />
      </div>
    </div>
  );
}
