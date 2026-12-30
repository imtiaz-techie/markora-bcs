"use client";

import { Button } from "@/components/ui/button";

export function ErrorView({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-1 flex-col items-start justify-center gap-4 px-4 py-16">
      <h1 className="text-2xl font-bold">This page could not load</h1>
      <p className="text-muted-foreground">The server had a problem. Your saved answers and results are safe.</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
