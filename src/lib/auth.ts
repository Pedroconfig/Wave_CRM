import bcrypt from "bcryptjs";

// Node-only (bcryptjs). Do NOT import this from middleware/edge code.
// JWT + cookie helpers live in `session-token.ts` (edge-safe).

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
