import { ClientContexts } from "@clientComponents/globals/ClientContexts";
import { ReactHydrationCheck } from "@clientComponents/globals";
import { checkAll } from "@lib/cache/flags";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const featureFlags = await checkAll();

  return (
    <>
      <ReactHydrationCheck />
      <ClientContexts featureFlags={featureFlags}>{children}</ClientContexts>
    </>
  );
}
