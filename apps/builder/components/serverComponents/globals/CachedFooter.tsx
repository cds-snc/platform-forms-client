import { cacheLife } from "next/cache";
import { Footer } from "./Footer";

export const CachedFooter = async ({
  language,
  className,
  displayFormBuilderFooter,
}: {
  language: string;
  className?: string;
  displayFormBuilderFooter?: boolean;
}) => {
  "use cache";
  cacheLife("max");

  return (
    <Footer
      language={language}
      className={className}
      displayFormBuilderFooter={displayFormBuilderFooter}
    />
  );
};
