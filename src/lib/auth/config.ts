export class AuthConfigurationError extends Error {
  constructor(variable: string) {
    super(`Missing required environment variable: ${variable}`);
    this.name = "AuthConfigurationError";
  }
}

export function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new AuthConfigurationError(name);
  return value;
}

export function isAuthConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim() && process.env.AUTH_SECRET?.trim());
}

export function isGoogleConfigured() {
  return Boolean(process.env.AUTH_GOOGLE_ID?.trim() && process.env.AUTH_GOOGLE_SECRET?.trim());
}

function appUrlValue() {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured;
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  return vercelUrl ? `https://${vercelUrl.replace(/^https?:\/\//, "")}` : "";
}

function hasAppUrl() {
  try {
    const url = new URL(appUrlValue());
    return process.env.NODE_ENV !== "production" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isTrustedAppOrigin(origin: string) {
  const candidates = [
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ];
  const allowedOrigins = candidates.flatMap((candidate) => {
    const value = candidate?.trim();
    if (!value) return [];
    try {
      const url = new URL(value.includes("://") ? value : `https://${value}`);
      if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return [];
      return [url.origin];
    } catch {
      return [];
    }
  });
  return allowedOrigins.includes(origin);
}

export function isLocalEmailPreviewEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.AUTH_EMAIL_DELIVERY === "console" &&
    hasAppUrl()
  );
}

export function isEmailDeliveryConfigured() {
  return Boolean(
    isLocalEmailPreviewEnabled() ||
      (process.env.RESEND_API_KEY?.trim() &&
        process.env.AUTH_EMAIL_FROM?.trim() &&
        hasAppUrl()),
  );
}

export function isContactFormConfigured() {
  return Boolean(process.env.MONGODB_URI?.trim() && hasAppUrl());
}

export function getAppUrl() {
  const value = appUrlValue();
  if (!value) throw new AuthConfigurationError("APP_URL");
  const appUrl = new URL(value);
  if (process.env.NODE_ENV === "production" && appUrl.protocol !== "https:") {
    throw new Error("APP_URL must use HTTPS in production.");
  }
  return appUrl.origin;
}

export function isAdminEmail(email: string) {
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().normalize("NFKC").toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.normalize("NFKC").trim().toLowerCase());
}
