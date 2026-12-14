"use client";
import { useState, type FormEvent, type ReactNode } from "react";
export function ActionForm({
  command,
  children,
  button,
  className = "",
  includeFragmentToken = false,
}: {
  command: string;
  children?: ReactNode;
  button: string;
  className?: string;
  includeFragmentToken?: boolean;
}) {
  const [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (includeFragmentToken) body.token = window.location.hash.slice(1);
    try {
      const response = await fetch("/api/actions/" + command, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        setPending(false);
        return;
      }
      window.location.assign(data.path);
    } catch {
      setError("Connection interrupted. Please try again.");
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit} className={className}>
      {children}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <button type="submit" className="button" disabled={pending}>
        {pending ? "Please wait…" : button}
      </button>
    </form>
  );
}
