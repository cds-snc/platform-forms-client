import { AppProviders } from "../AppProviders";
import { io } from "next/cache";

// These routes depend on request-scoped authentication and feature flags.
export const instant = false;

export default async function FormAdministrationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await io();
  return <AppProviders>{children}</AppProviders>;
}
