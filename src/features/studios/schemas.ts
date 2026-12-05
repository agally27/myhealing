import { z } from "zod";

export const studios = ["breathing", "meditation", "yoga", "sleep", "sound"] as const;
export type Studio = (typeof studios)[number];

export const practiceLogSchema = z.object({
  studio: z.enum(studios),
  practice: z.string().trim().min(1).max(80),
  plannedSeconds: z.coerce.number().int().min(1).max(21600).optional(),
  completedSeconds: z.coerce.number().int().min(0).max(21600),
});
export type PracticeLog = z.infer<typeof practiceLogSchema>;
