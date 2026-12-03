import Link from "next/link";
import { NavEditIcon } from "@serverComponents/icons";

export const PreviewEditLink = ({
  formId,
  locale,
  label,
}: {
  formId: string;
  locale: string;
  label: string;
}) => (
  <Link
    href={`/${locale}/form-builder/${formId}/edit`}
    className="flex items-center gap-2 rounded-xl border border-indigo-700 bg-indigo-700 px-5 py-2 font-medium text-white no-underline transition-colors hover:border-indigo-500 hover:bg-indigo-500 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 [&_svg]:fill-white"
  >
    <NavEditIcon className="size-5" />
    {label}
  </Link>
);
