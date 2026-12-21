export const NavInsightsIcon = ({ className, title }: { className?: string; title?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="32"
    height="32"
    viewBox="0 0 32 32"
    className={className}
    focusable="false"
    aria-hidden={title ? false : true}
    role={title ? "img" : "presentation"}
  >
    {title && <title>{title}</title>}
    <path d="M4 26V6H1.6v22.4H30V26H4Zm4.8-3.2h4V16h-4v6.8Zm6.8 0h4V4.8h-4v18Zm6.8 0h4V11.2h-4v11.6Z" />
  </svg>
);
