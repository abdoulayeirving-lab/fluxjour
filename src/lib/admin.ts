import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import type { SafeUser } from "@/db/schema";

function getConfiguredOwnerEmail(): string | null {
  const allowedEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  return allowedEmails.length === 1 ? allowedEmails[0] : null;
}

export function isAdminEmail(email: string): boolean {
  const configuredOwnerEmail = getConfiguredOwnerEmail();
  return configuredOwnerEmail !== null && email.trim().toLowerCase() === configuredOwnerEmail;
}

export function isAdminUser(user: Pick<SafeUser, "email">): boolean {
  return isAdminEmail(user.email);
}

export async function getAdminApiUser(): Promise<SafeUser | null> {
  const user = await getCurrentUser();
  return user && isAdminUser(user) ? user : null;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || !isAdminUser(user)) {
    redirect("/login?error=admin_required");
  }
  return user;
}
