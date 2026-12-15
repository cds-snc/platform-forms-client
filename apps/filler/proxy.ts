import { NextRequest, NextResponse } from "next/server";
import { createProxy } from "next-i18next/proxy";
import i18nConfig from "./i18n/config";
import { languages } from "./i18n/settings";

const localeProxy = createProxy(i18nConfig);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const legacyLocale = pathname.match(
    new RegExp(`^/(${languages.join("|")})(?=/|$)`),
  )?.[1];

  if (legacyLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(legacyLocale.length + 1) || "/";
    const response = NextResponse.redirect(url);
    response.cookies.set("i18next", legacyLocale, {
      path: "/",
      sameSite: "lax",
    });
    return response;
  }

  // Crypto Key is used on save and resume to encrypt and decrypt form data
  const cryptoKey = request.cookies.get("crypto-key")?.value;
  const requestHeaders = new Headers(request.headers);
  if (cryptoKey) requestHeaders.set("x-crypto-key", cryptoKey);

  const response = localeProxy(
    cryptoKey ? new NextRequest(request, { headers: requestHeaders }) : request,
  );
  if (cryptoKey) response.cookies.delete("crypto-key");

  return response;
}

export const config = {
  matcher: "/((?!_next|.*\\.[^/]+?$).*)",
};
