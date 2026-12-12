"use client";

import { ErrorFallback } from "@/components/shared/error-fallback";

export default function ErrorPage(
  props: Readonly<{ error: Error & { digest?: string }; reset: () => void }>
) {
  return <ErrorFallback {...props} />;
}
