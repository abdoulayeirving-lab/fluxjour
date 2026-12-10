import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, isSecureRequest } from "@/lib/auth";
import {
  GOOGLE_REFERRAL_COOKIE,
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  getGoogleCallbackUrl,
  getGoogleOAuthConfig,
  getSafeReturnPath,
} from "@/lib/google-oauth";
import {
  createUserWithReferralCode,
  getActiveReferrerByCode,
  InvalidReferralCodeError,
  normalizeReferralCode,
} from "@/lib/referrals";

type GoogleTokenResponse = { access_token?: string };
type GoogleProfile = {
  email?: string;
  email_verified?: boolean;
  name?: string;
};

function loginError(request: Request, code: string) {
  return NextResponse.redirect(new URL(`/login?error=${code}`, request.url));
}

function referralError(request: Request) {
  const response = NextResponse.redirect(
    new URL("/register?error=referral_invalid", request.url)
  );
  response.cookies.delete(GOOGLE_STATE_COOKIE);
  response.cookies.delete(GOOGLE_NEXT_COOKIE);
  response.cookies.delete(GOOGLE_REFERRAL_COOKIE);
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const cookieStore = await cookies();
  const savedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  const next = getSafeReturnPath(cookieStore.get(GOOGLE_NEXT_COOKIE)?.value);
  const rawReferralCode = cookieStore.get(GOOGLE_REFERRAL_COOKIE)?.value;
  const referralCode = normalizeReferralCode(rawReferralCode);

  if (!code || !returnedState || !savedState || returnedState !== savedState) {
    return loginError(request, "google_state");
  }

  const config = getGoogleOAuthConfig();
  if (!config) return loginError(request, "google_config");

  try {
    const redirectUri = getGoogleCallbackUrl(request);
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });
    const token = (await tokenResponse.json()) as GoogleTokenResponse;
    if (!tokenResponse.ok || !token.access_token) return loginError(request, "google_token");

    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${token.access_token}` },
    });
    const profile = (await profileResponse.json()) as GoogleProfile;
    if (!profileResponse.ok || !profile.email || profile.email_verified !== true) {
      return loginError(request, "google_profile");
    }

    const email = profile.email.trim().toLowerCase();
    let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      if (rawReferralCode && !referralCode) return referralError(request);
      const referrer = referralCode
        ? await getActiveReferrerByCode(referralCode)
        : null;
      if (referralCode && !referrer) return referralError(request);

      const created = await createUserWithReferralCode({
          fullName: profile.name?.trim() || email.split("@")[0],
          email,
          passwordHash: hashPassword(crypto.randomBytes(32).toString("hex")),
          role: "user",
          availableBalanceCents: 0,
          dailyWithdrawalLimitCents: 5_000_000_000,
          defaultPayoutType: "mobile_money",
          defaultPayoutLabel: "Mobile Money principal",
          defaultPayoutValue: "Non renseigné",
          ...(referrer ? { referredByUserId: referrer.id } : {}),
        });

      if (created) {
        user = created;
      } else {
        [user] = await db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (!user) {
          throw new Error("Google account could not be created.");
        }
      }
    }

    if (user.status === "suspended") {
      return loginError(request, "account_suspended");
    }

    const { rawToken, expiresAt } = await createSession(user.id);
    const response = NextResponse.redirect(new URL(next, request.url));
    response.cookies.set("fluxjour_session", rawToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isSecureRequest(request),
      path: "/",
      expires: expiresAt,
    });
    response.cookies.delete("fluxjour_google_state");
    response.cookies.delete("fluxjour_google_next");
    response.cookies.delete(GOOGLE_REFERRAL_COOKIE);
    return response;
  } catch (error) {
    if (error instanceof InvalidReferralCodeError) {
      return referralError(request);
    }
    console.error("Google OAuth error:", error);
    return loginError(request, "google_unavailable");
  }
}
