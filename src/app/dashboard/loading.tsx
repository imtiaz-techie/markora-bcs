import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading page">
      <Skeleton className="h-8 w-64" /><Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="rounded-xl border bg-card p-5"><Skeleton className="h-4 w-24" /><Skeleton className="mt-4 h-7 w-16" /></div>)}</div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_20.5rem]">
        <div className="rounded-xl border bg-card p-6"><Skeleton className="h-5 w-40" /><Skeleton className="mt-6 h-64" /></div>
        <div className="grid content-start gap-4 rounded-xl border bg-card p-6">{[0, 1, 2, 3].map((i) => <div key={i} className="flex gap-3"><Skeleton className="size-10 shrink-0" /><div className="flex-1"><Skeleton className="h-4" /><Skeleton className="mt-2 h-3 w-2/3" /></div></div>)}</div>
      </div>
    </div>
  );
}
