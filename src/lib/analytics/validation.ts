import { z } from "zod";

export const serviceUsageSchema = z.object({
  service: z.string().trim().min(1).max(80),
});
