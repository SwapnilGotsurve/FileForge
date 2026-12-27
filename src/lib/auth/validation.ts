import { z } from "zod";
import { normalizeEmail } from "./users";

const emailSchema = z
  .string()
  .max(254)
  .transform(normalizeEmail)
  .pipe(z.string().email());

const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters.")
  .max(128, "Password must be 128 characters or fewer.")
  .regex(/[a-z]/, "Include a lowercase letter.")
  .regex(/[A-Z]/, "Include an uppercase letter.")
  .regex(/\d/, "Include a number.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  code: z.preprocess(
    (value) => value === "" ? undefined : value,
    z.string().regex(/^(?:\d{6}|[A-Za-z0-9_-]{12})$/).optional(),
  ),
});

export const mfaCodeSchema = z.object({
  code: z.string().regex(/^(?:\d{6}|[A-Za-z0-9_-]{12})$/),
});

export const mfaSetupSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("begin") }),
  z.object({ action: z.literal("enable"), code: z.string().regex(/^\d{6}$/) }),
  z.object({ action: z.literal("disable"), code: z.string().regex(/^(?:\d{6}|[A-Za-z0-9_-]{12})$/) }),
]);

export const adminUserUpdateSchema = z.object({
  userId: z.string().regex(/^[a-f\d]{24}$/i),
  isDisabled: z.boolean(),
});

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().min(1).max(80).optional(),
  ),
});

export const emailOnlySchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: passwordSchema,
});

export const tokenSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
});
