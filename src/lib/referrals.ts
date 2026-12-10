import crypto from "crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

export const REFERRAL_REWARD_CENTS = 150_000;
export const REFERRAL_CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const REFERRAL_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
type NewUser = Omit<typeof users.$inferInsert, "referralCode">;

export function normalizeReferralCode(value: string | null | undefined) {
  const code = value?.trim().toUpperCase() ?? "";
  return REFERRAL_CODE_PATTERN.test(code) ? code : null;
}

export function generateReferralCode() {
  const bytes = crypto.randomBytes(5);
  let code = "";

  for (let bitOffset = 0; bitOffset < 40; bitOffset += 5) {
    const byteIndex = Math.floor(bitOffset / 8);
    const bitOffsetInByte = bitOffset % 8;
    const pair = ((bytes[byteIndex] ?? 0) << 8) | (bytes[byteIndex + 1] ?? 0);
    const alphabetIndex = (pair >> (11 - bitOffsetInByte)) & 31;
    code += REFERRAL_CODE_ALPHABET[alphabetIndex];
  }

  return code;
}

export async function createUserWithReferralCode(
  values: NewUser
): Promise<User | null> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const [created] = await db
      .insert(users)
      .values({ ...values, referralCode: generateReferralCode() })
      .onConflictDoNothing()
      .returning();

    if (created) return created;

    const [existingEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, values.email))
      .limit(1);
    if (existingEmail) return null;
  }

  throw new Error("Unable to generate a unique referral code.");
}

export async function getActiveReferrerByCode(referralCode: string) {
  const [referrer] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.referralCode, referralCode),
        eq(users.role, "user"),
        eq(users.status, "active")
      )
    )
    .limit(1);

  return referrer ?? null;
}
