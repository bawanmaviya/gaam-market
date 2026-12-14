import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";

export default async function ForgotPassword({searchParams}: {searchParams: Promise<{sent?: string}>}) {
  const {sent} = await searchParams;
  return <section className="formpage"><h1>Forgot password?</h1>
    {sent ? <p role="status">If this email is eligible for password recovery, check your inbox and Spam folder for a reset link.</p> :
      <ActionForm command="forgot-password" button="Send reset link">
        <label>Email address<input type="email" name="email" required autoComplete="email" /></label>
      </ActionForm>}
    <Link href="/login">Back to sign in</Link>
  </section>;
}
