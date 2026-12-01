"use client";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div className="formpage" role="alert">
      <h1>Page unavailable</h1>
      <p>
        The service could not load this page. Check your connection or try again
        shortly.
      </p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
