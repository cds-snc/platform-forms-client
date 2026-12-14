import { cache, Suspense } from "react";
import { getTemplateVersionState } from "@lib/templates/queries/getTemplateVersionState";
import { LeftNavigation } from "./LeftNavigation";

const getVersionState = cache(getTemplateVersionState);

const LeftNavSkeleton = () => (
  <div className="flex flex-col gap-1">
    {Array.from({ length: 5 }, (_, index) => (
      <div key={index} aria-hidden="true" className="size-[60px] animate-pulse bg-slate-200" />
    ))}
  </div>
);

const LeftNavContent = async ({ id }: { id: string }) => {
  const state = await getVersionState(id);

  return (
    <LeftNavigation
      id={id}
      isPublished={state?.isPublished ?? false}
      hasDraft={Boolean(state?.currentDraftVersionId)}
    />
  );
};

export const FormBuilderLeftNav = ({ id }: { id: string }) => (
  <Suspense fallback={<LeftNavSkeleton />}>
    <LeftNavContent id={id} />
  </Suspense>
);
