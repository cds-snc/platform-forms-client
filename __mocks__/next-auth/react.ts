import type { ReactNode } from "react";
import { vi } from "vitest";

const session = { user: { email: "test@example.com" } };

export const useSession = vi.fn(() => ({
  data: session,
  status: "authenticated",
}));
export const getSession = vi.fn(async () => session);
export const signOut = vi.fn(async () => undefined);
export const signIn = vi.fn(async () => undefined);
export const SessionProvider = ({ children }: { children: ReactNode }) =>
  children;
