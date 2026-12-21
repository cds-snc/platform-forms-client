export async function getOrigin(): Promise<string> {
  if (process.env.APP_ENV === "test") return "http://localhost:3001";

  const { headers } = await import("next/headers");
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";

  return new URL(`${protocol}://${host}`).toString().replace(/\/$/, "");
}
