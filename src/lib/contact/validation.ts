import { z } from "zod";
import { normalizeEmail } from "@/lib/auth/users";
import { contactTopics } from "./constants";

export { contactTopics } from "./constants";

const contactEmailSchema = z
  .string()
  .max(254)
  .transform(normalizeEmail)
  .pipe(z.string().email());

export const contactFormSchema = z.object({
  name: z.preprocess(
    (value) => typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(80).optional(),
  ),
  email: contactEmailSchema,
  topic: z.enum(contactTopics),
  message: z
    .string()
    .trim()
    .min(10, "Please enter at least 10 characters.")
    .max(5000, "Your message must be 5,000 characters or fewer.")
    .refine(
      (value) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value),
      "Remove unsupported control characters from your message.",
    ),
});

export const adminContactMessageActionSchema = z.object({
    messageId: z.string().regex(/^[a-f\d]{24}$/i),
    action: z.enum(["resolve", "reopen", "delete"]),
});
