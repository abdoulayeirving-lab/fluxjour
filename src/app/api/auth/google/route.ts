import crypto from "crypto";
import { NextResponse } from "next/server";
import { isSecureRequest } from "@/lib/auth";
import {
  GOOGLE_REFERRAL_COOKIE,
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  getGoogleCallbackUrl,
  getGoogleOAuthConfig,
  getSafeReturnPath,
} from "@/lib/google-oauth";
import { normalizeReferralCode } from "@/lib/referrals";

export async function GET(request: Request) {
  const config = getGoogleOAuthConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/login?error=google_config", request.url));
  }

  const url = new URL(request.url);
  const next = getSafeReturnPath(url.searchParams.get("next"));
  const rawReferralCode = url.searchParams.get("ref");
  const referralCode = normalizeReferralCode(rawReferralCode);
  if (rawReferralCode && !referralCode) {
    return NextResponse.redirect(
      new URL("/register?error=referral_invalid", request.url)
    );
  }
  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = getGoogleCallbackUrl(request);

  const googleUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleUrl.searchParams.set("client_id", config.clientId);
  googleUrl.searchParams.set("redirect_uri", redirectUri);
  googleUrl.searchParams.set("response_type", "code");
  googleUrl.searchParams.set("scope", "openid email profile");
  googleUrl.searchParams.set("state", state);
  googleUrl.searchParams.set("access_type", "offline");

  const response = NextResponse.redirect(googleUrl);
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecureRequest(request),
    path: "/",
    maxAge: 10 * 60,
  };
  response.cookies.set(GOOGLE_STATE_COOKIE, state, cookieOptions);
  response.cookies.set(GOOGLE_NEXT_COOKIE, next, cookieOptions);
  if (referralCode) {
    response.cookies.set(GOOGLE_REFERRAL_COOKIE, referralCode, cookieOptions);
  } else {
    response.cookies.delete(GOOGLE_REFERRAL_COOKIE);
  }
  return response;
}
