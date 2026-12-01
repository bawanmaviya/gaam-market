import Link from "next/link";
import {
  Store,
  Bike,
  Hammer,
  ShoppingBasket,
  MapPin,
  Clock3,
  ChevronRight,
} from "lucide-react";
import type { PublicRole } from "@/lib/domain";
export const icons = {
  customer: ShoppingBasket,
  shop: Store,
  rider: Bike,
  provider: Hammer,
};
export function RoleIcon({ role }: { role: PublicRole }) {
  const Icon = icons[role];
  return (
    <span className="iconbox">
      <Icon size={24} aria-hidden />
    </span>
  );
}
export function Brand() {
  return (
    <Link href="/" className="brand">
      <span className="brandmark">
        <Store size={28} />
      </span>
      Gaam Market
    </Link>
  );
}
export function RouteStrip() {
  return (
    <div className="route-strip">
      <MapPin size={18} /> Himatnagar <span className="route-line" /> Gadha{" "}
      <span className="route-time">
        <Clock3 size={16} /> Evening route
      </span>
    </div>
  );
}
export function Entry({
  href,
  role,
  title,
  description,
}: {
  href: string;
  role: PublicRole;
  title: string;
  description: string;
}) {
  return (
    <Link className={"entry " + role} href={href}>
      <RoleIcon role={role} />
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
      <ChevronRight className="entryArrow" size={20} />
    </Link>
  );
}
