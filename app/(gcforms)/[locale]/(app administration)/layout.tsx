import { AppProviders } from "../AppProviders";

export const instant = false;

export default function AppAdministrationLayout({ children }: { children: React.ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
