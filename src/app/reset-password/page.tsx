import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";

export default function ResetPassword() {
  return <section className="formpage"><h1>Choose a new password</h1>
      <ActionForm command="reset-password" button="Save new password" includeFragmentToken>
        <label>New password<input type="password" name="password" required minLength={12} maxLength={128} autoComplete="new-password" /></label>
        <small>Use at least 12 characters.</small>
      </ActionForm>
    <Link href="/forgot-password">Request a new link</Link>
  </section>;
}
