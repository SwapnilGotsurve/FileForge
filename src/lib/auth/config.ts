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

export function isLocalEmailPreviewEnabled() {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.AUTH_EMAIL_DELIVERY === "console" &&
    Boolean(process.env.APP_URL?.trim())
  );
}

export function isEmailDeliveryConfigured() {
  return Boolean(
    isLocalEmailPreviewEnabled() ||
      (process.env.RESEND_API_KEY?.trim() &&
        process.env.AUTH_EMAIL_FROM?.trim() &&
        process.env.APP_URL?.trim()),
  );
}

export function isContactFormConfigured() {
  return Boolean(
    process.env.MONGODB_URI?.trim() &&
      isEmailDeliveryConfigured() &&
      (process.env.CONTACT_EMAIL?.trim() || isLocalEmailPreviewEnabled()),
  );
}

export function getAppUrl() {
  const appUrl = new URL(requiredEnv("APP_URL"));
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
