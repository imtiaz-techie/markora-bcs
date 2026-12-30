/** Three answer bubbles filling in turn, shown while a report or explanation is being written. */
export function Thinking({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center gap-3 text-sm text-muted-foreground">
      <span aria-hidden="true" className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="size-3 animate-pulse rounded-full border-[1.5px] border-primary bg-primary/60" style={{ animationDelay: `${i * 220}ms` }} />)}</span>{label}
    </p>
  );
}
