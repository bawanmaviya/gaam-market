import GoogleButton from "@/components/GoogleButton";
import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { dictionary } from "@/lib/locale";
export default async function Login({searchParams}:{searchParams:Promise<{google?:string}>}) {
  const {google}=await searchParams;
  const t = await dictionary();
  return (
    <div className="formpage">
      <h1>{t.login}</h1>
      <p>Access your Gaam Market account.</p>
      {google && <p role="status">{google==="link"?"Sign in with your password, then link Google from My profile.":"Google sign-in could not finish. Try again."}</p>}
      <GoogleButton/>
      <ActionForm command="login" button={t.login}>
        <label>
          {t.email}
          <input required type="email" name="email" autoComplete="username" />
        </label>
        <label>
          {t.password}
          <input
            required
            type="password"
            name="password"
            autoComplete="current-password"
          />
        </label>
        <details>
          <summary>Administrator sign-in</summary>
          <label>
            Authenticator code
            <input
              name="code"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
            />
          </label>
        </details>
      </ActionForm>
      <Link href="/signup">Create an account</Link>
    </div>
  );
}
