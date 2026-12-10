export const GOOGLE_STATE_COOKIE = "fluxjour_google_state";
export const GOOGLE_NEXT_COOKIE = "fluxjour_google_next";
export const GOOGLE_REFERRAL_COOKIE = "fluxjour_google_referral";
export const GOOGLE_CALLBACK_PATH = "/api/auth/google/callback";

export function getGoogleOAuthConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (
    !clientId ||
    !clientSecret ||
    clientId === "your-google-client-id.apps.googleusercontent.com" ||
    clientSecret === "your-google-client-secret"
  ) {
    return null;
  }

  return { clientId, clientSecret };
}

export function getGoogleCallbackUrl(request: Request): string {
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    new URL(GOOGLE_CALLBACK_PATH, request.url).toString()
  );
}

export function getSafeReturnPath(value: string | null | undefined): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/dashboard";
  }
  return value;
}
