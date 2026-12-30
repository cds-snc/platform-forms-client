import { CachedFooter } from "@serverComponents/globals/CachedFooter";
import Link from "next/link";
import { SiteLogo } from "@serverComponents/icons";
import { SkipLink } from "@serverComponents/globals/SkipLink";

const Placeholder = ({ className }: { className: string }) => (
  <div aria-hidden="true" className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

export const FormBuilderShellSkeleton = ({
  loadingText,
  logoTitle,
  locale,
}: {
  loadingText: string;
  logoTitle: string;
  locale: string;
}) => (
  <div className="h-full">
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <header className="bg-gray-soft relative px-2 py-2">
        <div className="flex w-full items-center justify-between gap-4">
          <div className="flex min-w-0 items-center rounded-xl bg-white py-2 pr-4 pl-1">
            <Link
              href={`/${locale}/forms`}
              prefetch={false}
              id="logo"
              className="mr-7 text-3xl font-semibold text-black! no-underline focus:bg-white"
            >
              <div className="inline-block h-[45px] w-[46px] p-2">
                <SiteLogo title={logoTitle} />
              </div>
            </Link>
            <Placeholder className="h-6 w-64" />
          </div>
          <div className="ml-auto flex items-center gap-4 rounded-xl bg-white px-4 py-4">
            <Placeholder className="h-6 w-16" />
            <Placeholder className="h-6 w-20" />
          </div>
        </div>
      </header>
      <div className="bg-gray-soft flex shrink-0 grow basis-auto flex-col">
        <div className="flex grow flex-row gap-7">
          <div id="left-nav" className="z-10 flex flex-col gap-1">
            {Array.from({ length: 5 }, (_, index) => (
              <Placeholder key={index} className="size-[60px] rounded-none" />
            ))}
          </div>
          <main
            role="status"
            id="content"
            className="form-builder my-7 min-h-[calc(100vh-300px)] w-full"
          >
            <span className="sr-only">{loadingText}</span>
            <div aria-hidden="true" className="mr-2.5 flex flex-col gap-4">
              <Placeholder className="h-12 w-full" />
              <Placeholder className="h-40 w-full" />
              <Placeholder className="h-40 w-full" />
            </div>
          </main>
        </div>
      </div>
      <CachedFooter language={locale} displayFormBuilderFooter className="mt-0 lg:mt-0" />
    </div>
  </div>
);
