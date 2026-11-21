"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Error logged for development review
  }, [error]);

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="h-20 w-20 rounded-full bg-rose-500/10 text-rose-600 flex items-center justify-center mb-6">
        <AlertTriangle className="h-10 w-10" />
      </div>

      <span className="text-sm font-semibold uppercase tracking-wider text-rose-600">
        Application Error
      </span>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-2 mb-3">
        Something went wrong
      </h1>
      <p className="text-muted-foreground text-sm max-w-md mx-auto mb-2">
        An unexpected error occurred while rendering this page.
      </p>
      {error?.message && (
        <p className="text-xs text-rose-500 bg-rose-500/10 py-1.5 px-3 rounded-md font-mono max-w-md mx-auto mb-8 break-words">
          {error.message}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => reset()} className="gap-2">
          <RotateCcw className="h-4 w-4" />
          Retry
        </Button>
        <Link href="/">
          <Button variant="outline" className="gap-2">
            <Home className="h-4 w-4" />
            Go to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
