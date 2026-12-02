"use client";

import { RefsProvider } from "./RefsContext";
import { FeatureFlagsProvider } from "@lib/hooks/useFeatureFlags";
import { Flags } from "@lib/cache/types";
import { Announce } from "@gcforms/announce";
import { AppUpdateProvider } from "@lib/hooks/useAppUpdate";

export const ClientContexts: React.FC<{
  children: React.ReactNode;
  featureFlags: Flags;
}> = ({ children, featureFlags }) => {
  return (
    <AppUpdateProvider>
      <RefsProvider>
        <FeatureFlagsProvider featureFlags={featureFlags}>{children}</FeatureFlagsProvider>
      </RefsProvider>
      <Announce />
    </AppUpdateProvider>
  );
};
