import { SignJWT, jwtVerify } from "jose";

// Edge-safe: this module only uses `jose`, so it can be imported from
// middleware (which runs on the edge runtime). Keep password hashing
// (bcryptjs, Node-only) in `auth.ts`.

export const SESSION_COOKIE = "wave_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type SessionPayload = {
  userId: string;
  organizationId: string;
  role: string;
  email: string;
  name: string;
};

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set. Add it to your .env file.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

export async function verifySession(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    const { userId, organizationId, role, email, name } = payload as Record<
      string,
      unknown
    >;
    if (
      typeof userId === "string" &&
      typeof organizationId === "string" &&
      typeof role === "string" &&
      typeof email === "string" &&
      typeof name === "string"
    ) {
      return { userId, organizationId, role, email, name };
    }
    return null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE_SECONDS,
};
