"use client";

import { createContext, useContext, type ReactNode } from "react";

const VisibilityContext = createContext<ReadonlySet<string> | null>(null);

export function FormVisibilityProvider({
  children,
  visibleElementIds,
}: {
  children: ReactNode;
  visibleElementIds: ReadonlySet<string> | null;
}) {
  return (
    <VisibilityContext.Provider value={visibleElementIds}>{children}</VisibilityContext.Provider>
  );
}

export const useVisibleElementIds = () => useContext(VisibilityContext);
