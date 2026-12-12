import crypto from "crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { transactions, users, type User } from "@/db/schema";
import { generateTxReference } from "@/lib/yield";

export const REFERRAL_REWARD_CENTS = 150_000;
export const REFERRAL_CODE_PATTERN = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const REFERRAL_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
type NewUser = Omit<typeof users.$inferInsert, "referralCode">;

export class InvalidReferralCodeError extends Error {
  constructor() {
    super("Referral code is no longer available.");
    this.name = "InvalidReferralCodeError";
  }
}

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
    const result = await db.transaction(async (tx) => {
      let referrerId: string | null = null;
      if (values.referredByUserId) {
        const [referrer] = await tx
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.id, values.referredByUserId),
              inArray(users.role, ["user", "admin"]),
              eq(users.status, "active")
            )
          )
          .for("update");
        if (!referrer) return { kind: "invalid-referral" as const };
        referrerId = referrer.id;
      }

      const now = new Date();
      const [created] = await tx
        .insert(users)
        .values({
          ...values,
          ...(referrerId
            ? {
                availableBalanceCents:
                  (values.availableBalanceCents ?? 0) +
                  REFERRAL_REWARD_CENTS,
                referralRewardedAt: now,
              }
            : {}),
          referralCode: generateReferralCode(),
        })
        .onConflictDoNothing()
        .returning();
      if (!created) return { kind: "conflict" as const };

      if (referrerId) {
        await tx
          .update(users)
          .set({
            availableBalanceCents: sql`${users.availableBalanceCents} + ${REFERRAL_REWARD_CENTS}`,
          })
          .where(eq(users.id, referrerId));

        await tx.insert(transactions).values([
          {
            userId: created.id,
            reference: generateTxReference("REF"),
            type: "referral_bonus",
            direction: "credit",
            amountCents: REFERRAL_REWARD_CENTS,
            status: "completed",
            methodLabel: "Parrainage FluxJour",
            description: "Prime reçue à la création de votre compte",
            metadata: { referrerUserId: referrerId },
            createdAt: now,
          },
          {
            userId: referrerId,
            reference: generateTxReference("REF"),
            type: "referral_bonus",
            direction: "credit",
            amountCents: REFERRAL_REWARD_CENTS,
            status: "completed",
            methodLabel: "Parrainage FluxJour",
            description: "Prime après la création du compte de votre filleul",
            metadata: { referredUserId: created.id },
            createdAt: now,
          },
        ]);
      }

      return { kind: "created" as const, user: created };
    });

    if (result.kind === "created") return result.user;
    if (result.kind === "invalid-referral") {
      throw new InvalidReferralCodeError();
    }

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
        inArray(users.role, ["user", "admin"]),
        eq(users.status, "active")
      )
    )
    .limit(1);

  return referrer ?? null;
}
