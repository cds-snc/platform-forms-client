import type { SVGProps } from "react";

export function CancelIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path d="m6.7 5.3 12 12-1.4 1.4-12-12 1.4-1.4Zm12 0 1.4 1.4-12 12-1.4-1.4 12-12Z" />
    </svg>
  );
}

export function ResetIcon(props: SVGProps<SVGSVGElement>) {
  return <CancelIcon {...props} />;
}

export function StarRatingIcon({
  active,
  title,
  ...props
}: SVGProps<SVGSVGElement> & { active: boolean; title: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill={active ? "currentColor" : "none"} {...props}>
      <title>{title}</title>
      <path
        d="m12 2.5 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9L12 2.5Z"
        stroke="currentColor"
      />
    </svg>
  );
}
