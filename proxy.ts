import { NextResponse } from "next/server";
import { allowedOrigin } from "./lib/origin";
import { fallbackLng, languages } from "./i18n/settings";
import type { NextFetchEvent, NextMiddleware, NextRequest } from "next/server";
import { generateCSP } from "@lib/cspScripts";
import { logMessage } from "@lib/logger";
import CredentialsProvider from "next-auth/providers/credentials";
import NextAuth, { Session } from "next-auth";
import type { NextAuthRequest } from "next-auth";
import { JWT } from "next-auth/jwt";
import { BODY_SIZE_LIMIT } from "@root/constants";
import { getOrigin } from "./lib/origin";

const verboseDebug = false;

const debugLogger = async (message: string) => {
  if (verboseDebug) {
    logMessage.info(message);
  }
};

/**
 * We need to instantiate the NextAuth middleware to decrypt the token on the header.
 * The normal @lib/auth `auth` function can not be used because it invokes Prisma which is not Edge runtime compatible.
 */
const { auth } = NextAuth({
  providers: [
    CredentialsProvider({
      id: "middleware",
      name: "Middleware",
      credentials: {},
      async authorize() {
        return null;
      },
    }),
  ],
  // When building the app use a random UUID as the token secret
  secret: process.env.TOKEN_SECRET ?? crypto.randomUUID(),
  debug: process.env.NODE_ENV !== "production",
  // Elastic Load Balancer safely sets the host header and ignores the incoming request headers
  trustHost: true,
  session: {
    strategy: "jwt",
    // Seconds - How long until an idle session expires and is no longer valid.
    updateAge: 30 * 60, // 30 minutes
    maxAge: 2 * 60 * 60, // 2 hours
  },
  callbacks: {
    async session(params) {
      const { session, token } = params as { session: Session; token: JWT };

      // Copy token contents into session for middleware
      session.user = {
        id: token.userId ?? "",
        lastLoginTime: token.lastLoginTime,
        acceptableUse: token.acceptableUse ?? false,
        name: token.name ?? null,
        email: token.email,
        privileges: [],
        ...(token.provider !== "gcForms" &&
          token.newlyRegistered && { newlyRegistered: token.newlyRegistered }),
        ...(token.deactivated && { deactivated: token.deactivated }),
        hasSecurityQuestions:
          token.provider === "gcForms" ? true : (token.hasSecurityQuestions ?? false),
      };
      return session;
    },
  },
});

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

  // Layer 1 - Redirect to language selector if app path is not provided

  const layer1 = languageSelectorRedirect(req, pathname, pathLang);
  if (layer1) return layer1;

  // Layer 2 - Redirect to url with locale if lng in path is not present or supported

  const layer2 = addLangToPath(req, pathname, cookieLang, searchParams);
  if (layer2) return layer2;

  // Add Session Data to the req for the remaining levels

  const authCallback: (
    reqWithAuth: NextAuthRequest,
    event: NextFetchEvent
  ) => ReturnType<NextMiddleware> = (reqWithAuth, _event) => {
    // Layer 3 - Pages with Required Auth
    const layer3 = pageRequiresAuth(reqWithAuth, pathname, pathLang);
    if (layer3) return layer3;

    // Layer 4 - Auth Users Redirect
    // Skip auth flow redirects for prefetched routes to prevent navigation issues
    if (!prefetchedRoute) {
      const layer4 = authFlowRedirect(reqWithAuth, pathname, pathLang, cookieLang);
      if (layer4) return layer4;
    }

    // Final Layer - Set Content Security Policy
    return setCSP(reqWithAuth, pathname, cookieLang, pathLang);
  };

  const authMiddleware = auth(authCallback);

  return authMiddleware(req, ctx);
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
 * Redirect to the language selection page if `/en` or /fr` is the page path
 */
const languageSelectorRedirect = (req: NextRequest, pathname: string, pathLang: string) => {
  if (languages.some((lang) => new RegExp(`^/${lang}/?$`).test(pathname))) {
    const redirect = NextResponse.redirect(new URL("/", req.url));
    // Set cookie on response back to browser so client can render correct language on client components
    redirect.cookies.set("i18next", pathLang);
    debugLogger(
      `Middleware Action: Redirecting to language selector: ${pathname} pathlang: ${pathLang} `
    );
    return redirect;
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
  if (pathname !== "/" && !languages.some((loc) => new RegExp(`^/${loc}/.+$`).test(pathname))) {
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
  const pathSegments = pathname.split("/").filter(Boolean);
  const isIframePreview =
    pathSegments[0] === pathLang &&
    pathSegments.length === 4 &&
    pathSegments[1] === "form-builder" &&
    pathSegments[3] === "preview-full";
  const isResponsiveEmbeddedForm =
    pathSegments[0] === pathLang &&
    pathSegments[1] === "id" &&
    pathSegments.length === 3 &&
    req.nextUrl.searchParams.get("frameSizing") === "content-height";
  const isDraftPreviewForm =
    pathSegments[0] === pathLang &&
    pathSegments[1] === "id" &&
    pathSegments.length === 3 &&
    req.nextUrl.searchParams.get("draftPreview") === "true";
  const { csp, nonce } = generateCSP({
    frameSourceSelf: isIframePreview,
    frameAncestorsSelf: isResponsiveEmbeddedForm,
  });
  const requestHeaders = new Headers(req.headers);
  requestHeaders.delete("x-responsive-embedded-sizing");

  requestHeaders.set("x-nonce", nonce);
  if (isResponsiveEmbeddedForm) {
    requestHeaders.set("x-responsive-embedded-sizing", "true");
  }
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
  if (isDraftPreviewForm) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
  }

  // Set cookie on response back to browser so client can render correct language on client components
  if (pathLang && cookieLang !== pathLang) response.cookies.set("i18next", pathLang);

  // delete the crypto key cookie so that it cannot be reused
  response.cookies.delete("crypto-key");

  return response;
};

/**
 * Handles the redirection of users in the authentication flow
 */
const authFlowRedirect = (
  req: NextAuthRequest,
  pathname: string,
  pathLang: string | undefined,
  cookieLang: string | undefined
) => {
  const path = pathname.replace(`/${pathLang}/`, "/");

  const lang = pathLang || cookieLang || fallbackLng;

  const onAuthFlow = path.startsWith("/auth/mfa") || path.startsWith("/auth/restricted-access");

  const onSupport =
    path.startsWith("/support") || path.startsWith("/sla") || path.startsWith("/terms-of-use");

  const session = req.auth;

  const origin = req.nextUrl.origin;

  // Ignore if user is in the auth flow of MfA
  if (session?.user && !onAuthFlow) {
    if (
      !session.user.hasSecurityQuestions &&
      !path.startsWith("/auth/setup-security-questions") &&
      // Let them access support related pages if having issues with Security Questions
      !onSupport
    ) {
      logMessage.debug(
        `Middleware Action: User has not setup security questions, redirecting from ${path} to setup-security-questions`
      );
      // check if user has setup security questions setup

      const securityQuestionsPage = new URL(`/${lang}/auth/setup-security-questions`, origin);
      debugLogger(`Middleware: Redirecting to ${securityQuestionsPage}`);
      return NextResponse.redirect(securityQuestionsPage);
    }
    // Redirect to policy page only if users aren't on the policy, support, or security questions page
    if (
      session.user.hasSecurityQuestions &&
      !session.user.acceptableUse &&
      !onSupport &&
      !path.startsWith("/auth/policy") &&
      !path.startsWith("/auth/setup-security-questions") &&
      // If they don't want to accept let them log out
      !path.startsWith("/auth/logout")
    ) {
      debugLogger(
        "Middleware Action: User has not accepted the Acceptable Use Policy, redirecting to policy"
      );
      // If they haven't agreed to Acceptable Use redirect to policy page for acceptance
      // Also check that the path is local and not an external URL

      const acceptableUsePage = new URL(`/${lang}/auth/policy`, origin);
      return NextResponse.redirect(acceptableUsePage);
    }
  }
};

/**
 * Ensures that a user visiting a page that requires authentication
 * is redirected to the login page if they are not authenticated
 */
const pageRequiresAuth = (req: NextAuthRequest, pathname: string, pathLang: string) => {
  const path = pathname.replace(`/${pathLang}/`, "/");
  const session = req.auth;

  const pathsRequiringAuth = [
    "/admin",
    "/forms",
    "/unlock-publishing",
    "/profile",
    "/auth/setup-security-questions",
    "/auth/policy",
    "/auth/account-created",
  ];

  const onProtectedPath = pathsRequiringAuth.find((protectedPath) => {
    // If the path is the same as the protected path or it starts with the protected path
    if (path === protectedPath) return true;
    return path.startsWith(protectedPath);
  });

  if (!session && onProtectedPath) {
    debugLogger(`Middleware Action: Redirecting unauthenticated user to login page from ${path}`);
    const login = new URL(`/${pathLang}/auth/login`, req.nextUrl.origin);
    return NextResponse.redirect(login);
  }
};
