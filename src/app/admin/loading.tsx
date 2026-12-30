import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Loading page">
      <Skeleton className="h-8 w-52" /><Skeleton className="mt-6 h-11 max-w-xl" />
      <div className="mt-5 overflow-hidden rounded-xl border bg-card"><Skeleton className="h-10 rounded-none" />{Array.from({ length: 9 }, (_, i) => <div key={i} className="flex gap-6 border-t px-4 py-4"><Skeleton className="h-4 flex-[2]" /><Skeleton className="h-4 flex-1" /><Skeleton className="h-4 flex-1" /></div>)}</div>
    </div>
  );
}
