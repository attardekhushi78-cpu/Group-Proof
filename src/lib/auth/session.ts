import { cookies } from "next/headers";
import type { User, UserRole } from "@/types/domain";
import { repository } from "@/lib/db/repository";
import { ensureDemoSeeded } from "@/lib/db/seed";

export const SESSION_COOKIE_NAME = "groupproof_session_uid";

/**
 * Cleanly isolated session helper.
 * Currently uses a local HTTP-only cookie containing the user ID.
 * To plug in real authentication (NextAuth, Supabase Auth, OAuth/JWT),
 * replace `getCurrentSessionUser()` and `/api/auth/session` while keeping
 * all downstream API route guards (`requireSessionUser`) unchanged.
 */
export async function getCurrentSessionUser(): Promise<User | null> {
  ensureDemoSeeded();
  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!userId) return null;
  return repository.getUserById(userId);
}

export async function requireSessionUser(expectedRole?: UserRole): Promise<
  | { user: User; error: null }
  | { user: null; error: { status: number; message: string } }
> {
  const user = await getCurrentSessionUser();
  if (!user) {
    return {
      user: null,
      error: { status: 401, message: "Authentication required. Please sign in." },
    };
  }
  if (expectedRole && user.role !== expectedRole) {
    return {
      user: null,
      error: {
        status: 403,
        message: `Forbidden: ${expectedRole} role required for this endpoint.`,
      },
    };
  }
  return { user, error: null };
}
