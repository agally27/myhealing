import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time");

export const sleepSchema = z
  .object({
    sleepDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
    bedTime: time,
    wakeTime: time,
    quality: z.coerce.number().int().min(1, "Choose how you slept").max(5),
    notes: z
      .string()
      .trim()
      .max(500, "Keep notes under 500 characters")
      .optional()
      .transform((v) => v || null),
  })
  .refine((v) => v.bedTime !== v.wakeTime, { message: "Bedtime and wake time can't be the same", path: ["wakeTime"] });

export type SleepInput = z.infer<typeof sleepSchema>;
