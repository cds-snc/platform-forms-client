import { headers } from "next/headers";

const FALLBACK_CLIENT_IP_ADDRESS = "0.0.0.0";

export async function getClientIp(): Promise<string> {
  const forwardedFor = (await headers()).get("x-forwarded-for");
  return forwardedFor?.split(",").at(-1)?.trim() ?? FALLBACK_CLIENT_IP_ADDRESS;
}
