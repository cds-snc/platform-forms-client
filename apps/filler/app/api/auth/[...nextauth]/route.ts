import { GET as NextGET } from "../../../../lib/auth/nextAuth";
import { NextRequest, NextResponse } from "next/server";
import { logMessage } from "../../../../lib/logger";

// Only allow methods and paths that the application uses for Authjs

const GET = async (req: NextRequest) => {
  if (
    ["/api/auth/error", "/api/auth/session", "/api/auth/csrf"].includes(
      req.nextUrl.pathname,
    )
  ) {
    return NextGET(req as unknown as Parameters<typeof NextGET>[0]);
  }
  logMessage.error(`Attempted GET URL: ${req.nextUrl.pathname}`);
  return NextResponse.json({ error: "Bad Request" }, { status: 400 });
};

export { GET };
