"use client";

import "@estimathon/ui/globals.css";
import { ErrorFallback } from "@/components/shared/error-fallback";

/** Replaces the root layout when it throws, so it renders its own <html>. */
export default function GlobalError(
  props: Readonly<{ error: Error & { digest?: string }; reset: () => void }>
) {
  return (
    <html lang="en" className="light antialiased">
      <body>
        <ErrorFallback {...props} />
      </body>
    </html>
  );
}
