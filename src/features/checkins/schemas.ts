import { z } from "zod";

const score = z.coerce.number().int().min(1, "Choose an option").max(5);

export const checkinSchema = z.object({
  mood: score,
  energy: score,
  stress: score,
  sleepQuality: z.preprocess((v) => (v === "" || v == null ? null : v), score.nullable()),
  note: z
    .string()
    .trim()
    .max(500, "Keep notes under 500 characters")
    .optional()
    .transform((v) => (v ? v : null)),
});

export type CheckinInput = z.infer<typeof checkinSchema>;
