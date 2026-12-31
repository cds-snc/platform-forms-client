const Placeholder = ({ className }: { className: string }) => (
  <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

const FormCardSkeleton = () => (
  <div className="h-72 w-full max-w-[16em] rounded border border-slate-200 bg-white p-4">
    <Placeholder className="mb-6 h-8 w-2/3" />
    <Placeholder className="mb-4 h-10 w-full" />
    <Placeholder className="mb-3 h-4 w-3/4" />
    <Placeholder className="mb-3 h-4 w-1/2" />
    <Placeholder className="mt-8 h-9 w-full" />
  </div>
);

export const FormsCardsSkeleton = ({ loadingText }: { loadingText: string }) => (
  <div role="status" className="h-full min-h-0">
    <span className="sr-only">{loadingText}</span>
    <div
      aria-hidden="true"
      className="grid grid-cols-[repeat(auto-fit,16em)] items-start gap-4 p-0"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <FormCardSkeleton key={index} />
      ))}
    </div>
  </div>
);
