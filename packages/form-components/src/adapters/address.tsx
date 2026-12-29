"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AddressCompleteChoice, AddressElements, Language } from "@gcforms/types";

export type AddressLookupResult = AddressElements | AddressCompleteChoice[];

export interface AddressLookupAdapter {
  find: (
    query: string,
    options: { country?: string; language: Language }
  ) => Promise<AddressCompleteChoice[]>;
  retrieve?: (
    choice: AddressCompleteChoice,
    options: { country?: string; language: Language }
  ) => Promise<AddressLookupResult>;
}

const AddressLookupContext = createContext<AddressLookupAdapter | null>(null);

export function AddressLookupProvider({
  children,
  adapter,
}: {
  children: ReactNode;
  adapter: AddressLookupAdapter;
}) {
  return <AddressLookupContext.Provider value={adapter}>{children}</AddressLookupContext.Provider>;
}

export const useAddressLookup = () => useContext(AddressLookupContext);
