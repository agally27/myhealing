import { z } from "zod";
import { goalCategories } from "@/features/preferences/options";

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, "Give your goal a name").max(120, "Keep it under 120 characters"),
  category: z.enum(goalCategories).default("other"),
});

export const goalStatusSchema = z.object({
  goalId: z.uuid(),
  status: z.enum(["active", "completed", "archived"]),
});

export const goalIdSchema = z.object({ goalId: z.uuid() });
