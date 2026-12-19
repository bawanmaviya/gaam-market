import { Bookings } from "@/components/Bookings";
import { Deliveries } from "@/components/Deliveries";
import PrivateImages from "@/components/PrivateImages";
import { ShopProducts } from "@/components/ShopProducts";
import { Cart, Orders, Windows } from "@/components/OrderViews";
import { canTestStagingEmail } from "@/server/email";
import { mobileOtpConfigured } from "@/server/mobile-otp";
import {storageConfigured} from "@/server/storage";
import Settings from "@/components/Settings";
import GoogleButton from "@/components/GoogleButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  LayoutDashboard,
  UserRound,
  Bell,
  MapPin,
  ClipboardCheck,
} from "lucide-react";
import { requireRole } from "@/lib/session";
import { database } from "@/lib/db";
import {
  roleNames,
  isPublicRole,
  permissions,
  hasPermission,
  type Role,
} from "@/lib/domain";
import { dictionary } from "@/lib/locale";
import ProfileFields from "@/components/ProfileFields";
import { ActionForm } from "@/components/ActionForm";
import { Verification, Locations } from "@/components/Admin";
export default async function Workspace({
  params,
  searchParams,
}: {
  params: Promise<{ section: string; view: string }>;
  searchParams: Promise<{ saved?: string; emailTest?: string; verification?: string }>;
}) {
  const { section, view } = await params;
  if (!isPublicRole(section) && section !== "admin") notFound();
  const role: Role = section,
    user = await requireRole(role),
    t = await dictionary();
  const nav = [
    { id: "dashboard", title: "Overview", Icon: LayoutDashboard },
    { id: "profile", title: "My profile", Icon: UserRound },
    { id: "notifications", title: "Notices", Icon: Bell },
  ];
  if (role === "admin") {
    if (user.status !== "approved") notFound();
    nav.push(
      { id: "verification", title: "Verification", Icon: ClipboardCheck },
      { id: "locations", title: "Locations", Icon: MapPin },
      { id: "settings", title: "Pilot settings", Icon: ClipboardCheck },
      { id: "windows", title: "Delivery windows", Icon: MapPin },
    );
  }
  if (role === "shop" && user.status === "approved") nav.push({id: "products", title: "Products", Icon: ClipboardCheck});
  if (role === "customer") nav.push({id:"cart",title:"My cart",Icon:ClipboardCheck});
  if (role === "customer" || role === "shop") nav.push({id:"orders",title:"Orders",Icon:ClipboardCheck});
  if ((role === "admin" || role === "rider") && user.status === "approved") nav.push({id:"deliveries",title:"Deliveries",Icon:MapPin});
  if (role==="customer" || role==="provider") nav.push({id:"bookings",title:"Service bookings",Icon:ClipboardCheck});
  const item = nav.find((n) => n.id === view);
  if (!item) notFound();
  const base = "/" + role + "/";
  const saved = (await searchParams).saved;
  return (
    <div className="wrap workspace">
      <aside>
        <p className="eyebrow">{roleNames[role]}</p>
        <h2>My workspace</h2>
        <nav aria-label="Dashboard navigation">
          {nav.map(({ id, title, Icon }) => (
            <Link
              key={id}
              href={base + id}
              aria-current={id === view ? "page" : undefined}
            >
              <Icon size={18} />
              {title}
            </Link>
          ))}
        </nav>
        <ActionForm command="logout" button={t.out} />
      </aside>
      <section className="workspace-body">
        <h1>
          {view === "dashboard" ? roleNames[role] + " dashboard" : item.title}
        </h1>
        {saved && (
          <p role="status" className="notice">
            Changes saved.
          </p>
        )}
        {view === "dashboard" && (
          <>
            <article className="panel">
              <span className="pill">{user.status}</span>
              <h2>Welcome, {user.name}</h2>
              <p>
                {user.status === "approved"
                  ? "Your account is ready."
                  : user.status === "pending"
                    ? "Your profile is awaiting operator review. You can update your details while you wait."
                    : (user.reviews.at(-1)?.reason ??
                      "Contact the operator about your account.")}
              </p>
              <Link href={base + "profile"}>View my profile</Link>
            </article>
            {role === "customer" ? (
              <div className="buttons">
                <Link className="button" href="/shops">
                  {t.shopAction}
                </Link>
                <Link className="button light" href="/services">
                  {t.serviceAction}
                </Link>
              </div>
            ) : role === "admin" ? (
              <AdminCounts />
            ) : (
              <article className="panel">
                <h2>Marketplace access</h2>
                <p>
                  {role === "shop" && user.status === "approved" ? <Link href="/shop/products">Manage products</Link> : hasPermission(role, user.status, permissions[role][0])
                    ? "Verified for " +
                      permissions[role][0].toLowerCase() +
                      " when the marketplace opens."
                    : "Commercial actions require approval."}
                </p>
              </article>
            )}
          </>
        )}
        {view === "products" && role === "shop" && user.status === "approved" && <ShopProducts shopId={user._id} />}
        {view === "bookings" && <Bookings user={user}/>}
        {view === "deliveries" && <Deliveries user={user}/>}
        {view === "cart" && role === "customer" && <Cart user={user}/>}
        {view === "orders" && (role === "customer" || role === "shop") && <Orders user={user}/>}
        {view === "windows" && role === "admin" && <Windows/>}
        {view === "profile" &&
          (isPublicRole(role) ? (
            <ActionForm command="profile" button={t.save} className="panel">
              <p>
                {user.email} · {user.status}
              </p>
              <input type="hidden" name="version" value={user.version} />
              <ProfileFields role={role} user={user} />
            </ActionForm>
          ) : (
            <div className="panel">
              {user.name} · {user.email} · {user.status}
            </div>
          ))}
        {view==="profile" && user.status!=="suspended" && storageConfigured() && <PrivateImages/>}
        {view === "profile" && isPublicRole(role) && user.status !== "suspended" && mobileOtpConfigured() &&
          <section className="panel"><h2>Mobile verification</h2>
            {user.verifiedMobile ? <p>Verified number ending in {user.verifiedMobile.slice(-4)}.</p> : <>
              <ActionForm command="send-mobile-code" button="Send SMS code">
                <label>Indian mobile number<input type="tel" name="number" required autoComplete="tel" /></label>
              </ActionForm>
              {user.mobileChallenge?.ready && user.mobileChallenge.expiresAt > new Date() &&
                <ActionForm command="verify-mobile-code" button="Verify mobile number">
                  <label>Code for number ending in {user.mobileChallenge.number.slice(-4)}
                    <input name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} />
                  </label>
                </ActionForm>}
            </>}
          </section>}
        {view === "profile" && (user.emailVerifiedAt ? <p>Email verified.</p> :
          user.status !== "suspended" && <ActionForm command="resend-verification" button="Resend verification email">
            <p>{(await searchParams).verification === "retry" ? "Your account was created, but the verification email could not be sent." :
              (await searchParams).verification === "sent" ? "Verification email sent. Check your inbox and Spam folder." :
              "Email verification pending. Open the link in your latest verification email."}</p>
          </ActionForm>)}
        {view === "profile" && canTestStagingEmail(user) && (
          <form className="panel" method="post" action="/api/email/staging-test">
            <button type="submit">Send staging test email</button>
            {(await searchParams).emailTest === "accepted" && <p role="status">SES accepted the message. Check your inbox and Spam folder.</p>}
          </form>
        )}
        {view==="profile" && role!=="admin" && !user.googleSubject && <GoogleButton link/>}
        {view === "notifications" && (
          <div className="panel">
            {user.reviews.length ? (
              <ul>
                {user.reviews.toReversed().map((r, i) => (
                  <li key={i}>
                    {r.to} · {r.reason}
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                {user.status === "pending"
                  ? "Your application has been submitted for verification."
                  : "You have no new notices."}
              </p>
            )}
          </div>
        )}
        {view === "settings" && <Settings />}
        {view === "verification" && <Verification />}
        {view === "locations" && <Locations />}
      </section>
    </div>
  );
}
async function AdminCounts() {
  const db = await database();
  const [n, p] = await Promise.all([
    db.users.countDocuments({ status: "pending" }),
    db.locations.countDocuments({ active: true }),
  ]);
  return (
    <div className="grid2">
      <Link className="panel" href="/admin/verification">
        <h2>{n} pending</h2>Review participants
      </Link>
      <Link className="panel" href="/admin/locations">
        <h2>{p} active</h2>Manage locations
      </Link>
    </div>
  );
}
