import { z } from "zod";
import { detoxFelt, detoxKinds, natureActivities, natureFeelings, natureSettings, values } from "./options";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((v) => v || null)
    .optional()
    .transform((v) => v ?? null);

const optionalEnum = <T extends string>(options: [T, ...T[]]) =>
  z
    .union([z.enum(options), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null));

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a day");

export const idSchema = z.object({ id: z.uuid() });
export const joinSchema = z.object({ challengeId: z.uuid() });

export const checkinSchema = z.object({
  enrolmentId: z.uuid(),
  day: z.coerce.number().int().min(1).max(30),
  note: optionalText(500),
});

export const natureLogSchema = z.object({
  occurredOn: dateKey,
  minutes: z.coerce.number().int("Whole minutes").min(1, "At least a minute").max(720, "Up to 12 hours"),
  setting: z.enum(values(natureSettings), "Choose where you were"),
  activity: z.enum(values(natureActivities)).default("walk"),
  noticed: optionalText(500),
  feeling: optionalEnum(values(natureFeelings)),
});

export const detoxLogSchema = z.object({
  occurredOn: dateKey,
  minutes: z.coerce.number().int("Whole minutes").min(5, "At least 5 minutes").max(1440, "Up to 24 hours"),
  kind: z.enum(values(detoxKinds), "Choose what you took a break from"),
  intention: optionalText(200),
  reflection: optionalText(500),
  felt: optionalEnum(values(detoxFelt)),
});

export type NatureLog = z.infer<typeof natureLogSchema>;
export type DetoxLog = z.infer<typeof detoxLogSchema>;
