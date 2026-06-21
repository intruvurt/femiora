import type { Request } from "express";
import jwt from "jsonwebtoken"; // If you use JWTs
// import { getSession } from "../lib/session"; // If you use server-side sessions

const AUTH_COOKIE_NAME = "auth_token";
const JWT_SECRET = process.env.JWT_SECRET || "your-secret"; // Set in env for production

/**
 * Extracts and validates the authenticated user's ID from a secure cookie.
 * Only trusts cookies that are signed and validated.
 */
export async function getUserId(req: Request): Promise<string> {
  // 1. Get the auth cookie
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) throw new Error("User not authenticated");

  // 2. Validate the token (JWT example)
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    if (!payload.userId) throw new Error("Invalid token payload");
    return payload.userId;
  } catch (err) {
    throw new Error("Invalid or expired authentication token");
  }

  // 3. If you use server-side sessions instead, do:
  // const session = await getSession(token);
  // if (!session || !session.userId) throw new Error("Invalid session");
  // return session.userId;
}