import GoogleButton from "@/components/GoogleButton";
import {ticket} from "@/lib/google";
import { notFound } from "next/navigation";
import Link from "next/link";
import { isPublicRole, roleNames } from "@/lib/domain";
import { dictionary } from "@/lib/locale";
import { ActionForm } from "@/components/ActionForm";
import ProfileFields from "@/components/ProfileFields";
export default async function Register({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!isPublicRole(role)) notFound();
  const t = await dictionary();
  const google=await ticket("onboarding");
  return (
    <div className="formpage">
      <Link href="/signup">Choose another role</Link>
      <h1>{roleNames[role]} registration</h1>
      <p>
        {role === "customer"
          ? "Create your account to enter the village market."
          : "Submit your profile for operator review."}
      </p>
      {!google && <GoogleButton role={role}/>}
      <ActionForm command={google?"google-register":"register"} button={t.next}>
        <input type="hidden" name="role" value={role} />
        <ProfileFields role={role} />
        {google?<p>Continuing as {google.email}</p>:<><label>
          {t.email}
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          {t.password}
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
          />
          <small>Use at least 12 characters.</small>
        </label>
      </>}
      </ActionForm>
    </div>
  );
}
