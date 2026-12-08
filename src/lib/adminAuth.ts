import { NextResponse } from "next/server";
import { auth } from "@/auth";

/**
 * Verifies the current request has an authenticated ADMIN session.
 * Returns either the session or a pre-built 401/403 NextResponse.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      ),
    };
  }

  const role = (session.user as { role?: string }).role;
  if (role !== "ADMIN") {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Admin access required" },
        { status: 403 },
      ),
    };
  }

  return { session, errorResponse: null };
}

