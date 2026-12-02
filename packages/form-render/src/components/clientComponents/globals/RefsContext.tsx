"use client";
import React, { createContext, useContext, useRef, RefObject } from "react";

interface RefsContextType {
  refs?: RefObject<HTMLTextAreaElement[] | null> | undefined;
}

const RefsContext = createContext<RefsContextType>({});

export function RefsProvider({ children }: { children: React.ReactNode }) {
  const refs = useRef<HTMLTextAreaElement[]>([]);

  return <RefsContext.Provider value={{ refs }}>{children}</RefsContext.Provider>;
}

const useRefsContext = () => useContext(RefsContext);
