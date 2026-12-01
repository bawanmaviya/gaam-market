import Link from "next/link";
import { notFound } from "next/navigation";
import { isPublicRole, roleNames } from "@/lib/domain";
import { RoleIcon } from "@/components/Market";
const copy = {
  shop: "Tell us about your shop, what you sell and where you work. After review, your account is ready for marketplace onboarding.",
  rider:
    "Register the route you already travel, your vehicle and the times you are available to deliver.",
  provider:
    "Share your skills, experience, service area and pricing approach so the operator can review your profile.",
};
export default async function Become({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!isPublicRole(role) || role === "customer") notFound();
  return (
    <div className="formpage">
      <RoleIcon role={role} />
      <h1>Become a {roleNames[role].toLowerCase()}</h1>
      <p>{copy[role]}</p>
      <Link className="button" href={"/signup/" + role}>
        Start registration
      </Link>
    </div>
  );
}
