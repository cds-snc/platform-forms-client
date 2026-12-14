export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="mr-2.5 flex flex-col gap-4">
      <div className="h-12 w-full animate-pulse rounded bg-slate-200" />
      <div className="h-40 w-full animate-pulse rounded bg-slate-200" />
      <div className="h-40 w-full animate-pulse rounded bg-slate-200" />
    </div>
  );
}
