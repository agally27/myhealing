import { z } from "zod";

export const itemIdSchema = z.object({ itemId: z.uuid() });

export const itemStatusSchema = itemIdSchema.extend({
  status: z.enum(["planned", "completed", "skipped"]),
});

/** Days ahead a member may move an activity to. */
export const MAX_RESCHEDULE_DAYS = 14;

export const rescheduleSchema = itemIdSchema.extend({
  days: z.coerce.number().int().min(1).max(MAX_RESCHEDULE_DAYS),
});

export const activityIdSchema = z.object({ activityId: z.uuid() });

export const saveActivitySchema = activityIdSchema.extend({
  saved: z.enum(["true", "false"]).transform((v) => v === "true"),
});
