"use client";

import { Flags } from "@lib/cache/types";
import { createContext, useContext, useMemo } from "react";

const FeatureFlagsContext = createContext({
  flags: {} as Flags,
});

export const FeatureFlagsProvider = ({
  children,
  featureFlags,
}: {
  children: React.ReactNode;
  featureFlags: Flags;
}) => {
  // Merge user and global flags using useMemo

  return (
    <FeatureFlagsContext.Provider value={{ flags: featureFlags }}>
      {children}
    </FeatureFlagsContext.Provider>
  );
};

export const useFeatureFlags = () => {
  const { flags } = useContext(FeatureFlagsContext);
  return {
    getFlag: (key: string) => {
      return flags[key as keyof typeof flags];
    },
  };
};
