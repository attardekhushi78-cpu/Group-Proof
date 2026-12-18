import crypto from "node:crypto";

/**
 * Generates a collision-resistant invite code with a role-specific prefix.
 * Student codes: GP-XXXX, Teacher share codes: TCH-XXXX
 */
export function generateInviteCode(prefix: "GP" | "TCH"): string {
  const digits = crypto.randomInt(1000, 9999);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const suffix =
    chars[crypto.randomInt(0, chars.length)] +
    chars[crypto.randomInt(0, chars.length)];
  // Keep clean 4-digit format or 4-alphanumeric for readability, e.g. GP-4829 or TCH-9012
  return `${prefix}-${digits}${suffix}`.slice(0, prefix.length + 5);
}

export function generateNumericInviteCode(prefix: "GP" | "TCH"): string {
  const num = crypto.randomInt(1000, 10000);
  return `${prefix}-${num}`;
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
