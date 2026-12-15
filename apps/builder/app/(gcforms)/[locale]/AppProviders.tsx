import { auth } from "@lib/auth/nextAuth";
import { ClientContexts } from "@clientComponents/globals/ClientContexts";
import { checkAll } from "@lib/cache/flags";
import { FeatureFlags, Flags } from "@lib/cache/types";
import { FeatureFlagsContext } from "@lib/hooks/useFeatureFlags";

export async function AppProviders({ children }: { children: React.ReactNode }) {
  const [session, featureFlags] = await Promise.all([auth(), checkAll()]);
  const userFeatureFlags = session?.user?.featureFlags ?? [];
  const mergedFeatureFlags = userFeatureFlags.reduce<Flags>(
    (flags, flag) => {
      if (flag in FeatureFlags) flags[flag as keyof Flags] = true;
      return flags;
    },
    { ...featureFlags }
  );

  return (
    <FeatureFlagsContext value={{ flags: mergedFeatureFlags }}>
      <ClientContexts session={session}>{children}</ClientContexts>
    </FeatureFlagsContext>
  );
}
