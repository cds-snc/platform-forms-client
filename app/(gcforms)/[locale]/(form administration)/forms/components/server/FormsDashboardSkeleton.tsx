const Placeholder = ({ className }: { className: string }) => (
  <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

export const FormsDashboardSkeleton = ({ loadingText }: { loadingText: string }) => (
  <div role="status" className="m-4">
    <span className="sr-only">{loadingText}</span>
    <div aria-hidden="true" className="grid min-h-screen grid-cols-[20em_1fr] gap-8">
      <div>
        <div className="rounded border border-slate-200 bg-white p-4">
          <div className="mb-6 flex items-center gap-3">
            <Placeholder className="size-12 rounded-full" />
            <div className="flex-1 space-y-2">
              <Placeholder className="h-4 w-3/4" />
              <Placeholder className="h-3 w-1/2" />
            </div>
          </div>
          <div className="space-y-2">
            <Placeholder className="h-11 w-full" />
            <Placeholder className="h-11 w-full" />
            <Placeholder className="h-11 w-full" />
            <Placeholder className="h-11 w-full" />
            <Placeholder className="h-11 w-full" />
          </div>
        </div>
        <div className="mt-6 ml-2 space-y-3">
          <Placeholder className="h-5 w-3/4" />
          <Placeholder className="h-4 w-1/2" />
          <Placeholder className="mt-6 h-5 w-2/3" />
        </div>
      </div>
      <div className="flex h-full min-h-0 flex-col gap-4">
        <Placeholder className="h-12 w-full" />
        <div className="grid grid-cols-[repeat(auto-fit,16em)] items-start gap-4 p-0">
          <div className="h-72 w-full max-w-[16em] rounded border border-slate-200 bg-white p-4">
            <Placeholder className="mb-6 h-8 w-2/3" />
            <Placeholder className="mb-4 h-10 w-full" />
            <Placeholder className="mb-3 h-4 w-3/4" />
            <Placeholder className="mb-3 h-4 w-1/2" />
            <Placeholder className="mt-8 h-9 w-full" />
          </div>
          <div className="h-72 w-full max-w-[16em] rounded border border-slate-200 bg-white p-4">
            <Placeholder className="mb-6 h-5 w-1/2" />
            <Placeholder className="mb-4 h-10 w-full" />
            <Placeholder className="mb-3 h-4 w-3/4" />
            <Placeholder className="mb-3 h-4 w-1/2" />
            <Placeholder className="mt-8 h-9 w-full" />
          </div>
          <div className="h-72 w-full max-w-[16em] rounded border border-slate-200 bg-white p-4">
            <Placeholder className="mb-6 h-5 w-2/3" />
            <Placeholder className="mb-4 h-10 w-full" />
            <Placeholder className="mb-3 h-4 w-3/4" />
            <Placeholder className="mb-3 h-4 w-1/2" />
            <Placeholder className="mt-8 h-9 w-full" />
          </div>
        </div>
      </div>
    </div>
  </div>
);
