import { NextResponse } from "next/server";
import { allowedOrigin } from "./lib/origin";
import { fallbackLng, languages } from "./i18n/settings";
import type { NextFetchEvent, NextRequest } from "next/server";
import { generateCSP } from "@lib/cspScripts";
import { logMessage } from "@lib/logger";

import { BODY_SIZE_LIMIT } from "@root/constants";
import { getOrigin } from "./lib/origin";

const verboseDebug = false;

const debugLogger = async (message: string) => {
  if (verboseDebug) {
    logMessage.info(message);
  }
};

export const config = {
  /*
     Match all request paths except for the ones starting with:
     - _next/static (static files)
     - _next/image (image optimization files)
     - img (public image files)
     - static (public static files)
     - react_devtools (React DevTools)
     - contain files with extentions
     */
  matcher:
    "/((?!_next/static|_next/image|img|static|react_devtools|unsupported-browser|javascript-disabled|__nextjs_|.*\\.[^/]+?$).*)",
};

// TOMORROW
// Stop files like .map.js from being included in the middleware

export default async function proxy(req: NextRequest, ctx: NextFetchEvent) {
  const pathname = req.nextUrl.pathname;
  const searchParams = req.nextUrl.searchParams.toString();

  // console.log(`Middleware: ${pathname} ${searchParams}`);

  if (req.headers.get("next-action") !== null) {
    const body = await req.text();

    // Check body size
    if (body.length > BODY_SIZE_LIMIT) {
      logMessage.info(
        `Middleware: Request payload size exceeds the limit of ${BODY_SIZE_LIMIT} bytes. Path: ${pathname}`
      );
      return NextResponse.json(
        { error: "Request payload size exceeds the limit." },
        { status: 413 }
      );
    }

    if (body.includes("\0")) {
      logMessage.info("Middleware: Invalid characters or escape sequences in request body.");
      return NextResponse.json(
        { error: "Invalid characters or escape sequences in request body." },
        { status: 400 }
      );
    }

    const origin = await getOrigin();

    if (!allowedOrigin) {
      logMessage.error("Middleware: HOST_URL is not configured.");
      return NextResponse.json({ error: "Server misconfiguration." }, { status: 500 });
    }

    if (!origin || origin !== allowedOrigin) {
      logMessage.info(`Middleware: Request origin ${origin ?? "<missing>"} is not allowed.`);
      return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
    }
  }

  // Layer 0 - Set CORS on API routes

  const layer0 = setCORS(req, pathname);
  if (layer0) return layer0;

  const pathLang = pathname.split("/")[1];
  const cookieLang = req.cookies.get("i18next")?.value;

  const prefetchedRoute = Boolean(req.headers.get("next-url"));

  debugLogger(`Middleware: ${prefetchedRoute ? "PREFECTHED LINK" : ""} path = ${pathname}`);

  // Layer 1 - Redirect to url with locale if lng in path is not present or supported

  const layer1 = addLangToPath(req, pathname, cookieLang, searchParams);
  if (layer1) return layer1;

  return setCSP(req, pathname, cookieLang, pathLang ?? "en");
}

/**
 *************************
 * LAYERS                *
 *************************
 */

/**
 * Set the CORS headers on API routes
 */

const setCORS = (req: NextRequest, pathname: string) => {
  const reqHeaders = new Headers(req.headers);
  // Response
  if (pathname.startsWith("/api") || reqHeaders.get("next-action")) {
    debugLogger(`Middleware: API / Server Action path = ${pathname}`);
    const response = NextResponse.next();
    const host = reqHeaders.get("host");

    // If host header is not set something is seriously wrong.
    if (!host) {
      throw new Error(
        `HOST header is missing from request to ${pathname} from ${req.headers.get(
          "x-forwarded-for"
        )}`
      );
    }

    // Set CORS headers
    response.headers.set("Access-Control-Allow-Origin", host);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Access-Control-Allow-Methods", "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS");
    response.headers.set(
      "Access-Control-Allow-Headers",
      "X-CSRF-Token,X-Requested-With,Accept,Accept-Version,Content-Length,Content-MD5,Content-Type,Date,X-Api-Version"
    );
    response.headers.set("Access-Control-Max-Age", "86400"); // 60 * 60 * 24 = 24 hours;
    response.headers.set("content-security-policy", 'default-src "none"');
    debugLogger(`Middleware Action: Setting CORS on API route: ${pathname}`);

    return response;
  }
};

/**
 * Ensure the the language param is always in the path.
 * Set the language param using the cookie language if param is missing or not supported.
 */
const addLangToPath = (
  req: NextRequest,
  pathname: string,
  cookieLang: string | undefined,
  searchParams: string
) => {
  if (
    pathname === "/" ||
    (!languages.some((loc) => new RegExp(`^/${loc}`)) &&
      !languages.some((loc) => new RegExp(`^/${loc}/.+$`).test(pathname)))
  ) {
    // Check to see if language cookie is present
    if (languages.some((lang) => lang === cookieLang)) {
      // Cookies language is already supported, redirect to that language
      logMessage.debug(
        `Middleware Action: Adding language to path: ${cookieLang}, pathname: ${pathname}`
      );

      return NextResponse.redirect(
        new URL(`/${cookieLang}${pathname}${searchParams && "?" + searchParams}`, req.url)
      );
    } else {
      // Redirect to fallback language
      debugLogger(`Middleware Action: Adding default language to path:  ${pathname}`);
      return NextResponse.redirect(new URL(`/${fallbackLng}${pathname}`, req.url));
    }
  }
};

/**
 * Set the Content Security Policy
 */
const setCSP = (
  req: NextRequest,
  pathname: string,
  cookieLang: string | undefined,
  pathLang: string
) => {
  // Set the Content Security Policy (CSP) header
  const { csp, nonce } = generateCSP();
  const requestHeaders = new Headers(req.headers);

  requestHeaders.set("x-nonce", nonce);
  const cryptoKey = req.cookies.get("crypto-key")?.value;
  if (cryptoKey) {
    requestHeaders.set("x-crypto-key", cryptoKey);
  }
  if (process.env.NODE_ENV !== "development") {
    // Set the CSP header on the request to the server
    requestHeaders.set("content-security-policy", csp);
  }
  // Set path on request headers so we can access it in the app router
  requestHeaders.set("x-path", pathname);

  // Create base Next Response with CSP header and i18n cookie
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Set the CSP header on the response to the browser on the built version of the app only
  if (process.env.NODE_ENV !== "development") response.headers.set("content-security-policy", csp);

  // Set cookie on response back to browser so client can render correct language on client components
  if (pathLang && cookieLang !== pathLang) response.cookies.set("i18next", pathLang);

  // delete the crypto key cookie so that it cannot be reused
  response.cookies.delete("crypto-key");

  return response;
};
