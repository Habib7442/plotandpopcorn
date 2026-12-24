"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <meta name="robots" content="noindex" />
      <h1 className="text-3xl font-bold">Something went wrong loading this page.</h1>
      <p className="mt-3 text-muted">Please try again in a moment.</p>
      <button type="button" onClick={reset} className="mt-8 h-12 rounded-full bg-accent px-6 font-semibold text-accent-fg">
        Try again
      </button>
    </div>
  );
}
