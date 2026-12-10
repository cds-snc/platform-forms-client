import { AppProviders } from "../AppProviders";

// These routes depend on request-scoped authentication and feature flags.
export const instant = false;

export default function FormAdministrationLayout({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
