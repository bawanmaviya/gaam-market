"use client";

import { useState } from "react";
import Link from "next/link";

export default function VerifyEmail() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  async function verify() {
    setPending(true);
    try {
      const response = await fetch("/api/actions/verify-email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: window.location.hash.slice(1) }),
      });
      const data = await response.json();
      if (response.ok) window.location.replace(data.path);
      else setMessage(data.error);
    } catch {
      setMessage("Connection interrupted. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return <section className="formpage"><h1>Verify your email</h1>
    <p>Use the same Gaam Market account you signed up with.</p>
    <button className="button" disabled={pending} onClick={verify}>Verify email</button>
    {message && <p role="alert">{message}</p>}
    <Link href="/login">Sign in</Link>
  </section>;
}
