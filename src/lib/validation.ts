import { z } from "zod";

export const workloadInputSchema = z.object({
  name: z.string().trim().max(80, "Name must be 80 characters or fewer.").optional(),
  description: z.string().trim().max(280, "Description must be 280 characters or fewer.").optional(),
  templateKey: z.string().trim().max(40).optional(),
  users: z.coerce
    .number()
    .finite("Users must be a valid number.")
    .int("Users must be a whole number.")
    .min(1, "At least 1 user is required.")
    .max(100_000, "Users must be 100,000 or fewer."),
  trafficCurve: z
    .array(
      z.coerce
        .number()
        .finite("Traffic values must be finite numbers.")
        .min(0, "Traffic req/s cannot be negative.")
        .max(20_000, "Traffic req/s cannot exceed 20,000 per hour.")
    )
    .length(24, "Traffic curve must contain exactly 24 hourly values (00 to 23)."),
  storageGb: z.coerce
    .number()
    .finite("Storage must be a valid number.")
    .min(0, "Storage cannot be negative.")
    .max(500_000, "Storage cannot exceed 500,000 GB."),
  transferOutGb: z.coerce
    .number()
    .finite("Data transfer must be a valid number.")
    .min(0, "Data transfer cannot be negative.")
    .max(500_000, "Data transfer cannot exceed 500,000 GB."),
  needsOsControl: z.boolean().default(false),
  dataMustStayOnCampus: z.boolean().default(false),
  communityMode: z.boolean().default(false),
  preferredVmSize: z.enum(["auto", "small", "medium", "large"]).default("auto"),
  applyRatesToSaas: z.boolean().default(false),
});

export const saveScenarioSchema = workloadInputSchema.extend({
  name: z
    .string()
    .trim()
    .min(2, "Give your scenario a name (at least 2 characters).")
    .max(80, "Scenario name must be 80 characters or fewer."),
  description: z.string().trim().max(280).optional().default(""),
});

export function formatZodErrors(error: z.ZodError): {
  message: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "payload";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const first = error.issues[0]?.message ?? "Invalid workload input.";
  return { message: first, fieldErrors };
}
