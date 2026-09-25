"use client";

import { AccessControlProvider } from "@lib/hooks/useAccessControl";
import { RefsProvider } from "@formBuilder/[id]/edit/components/RefsContext";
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
      <AccessControlProvider>
        <RefsProvider>
          <FeatureFlagsProvider featureFlags={featureFlags}>{children}</FeatureFlagsProvider>
        </RefsProvider>
      </AccessControlProvider>

      <Announce />
    </AppUpdateProvider>
  );
};
