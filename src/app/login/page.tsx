import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { dictionary } from "@/lib/locale";
export default async function Login() {
  const t = await dictionary();
  return (
    <div className="formpage">
      <h1>{t.login}</h1>
      <p>Access your Gaam Market account.</p>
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
