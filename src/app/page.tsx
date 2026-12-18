import { getCurrentSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { ensureDemoSeeded } from "@/lib/db/seed";
import { LoginClient } from "@/components/LoginClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  ensureDemoSeeded();
  const currentUser = await getCurrentSessionUser();
  const demoUsers = repository.listUsers();

  return <LoginClient currentUser={currentUser} demoUsers={demoUsers} />;
}
