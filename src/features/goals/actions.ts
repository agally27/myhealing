"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { routes } from "@/lib/routes";
import { requireUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { createGoalSchema, goalIdSchema, goalStatusSchema } from "./schemas";
import { createGoal, deleteGoal, listGoals, setGoalStatus } from "./server/service";

const MAX_ACTIVE_GOALS = 12;

function refreshGoalViews() {
  refresh();
  revalidatePath(routes.home);
  revalidatePath(routes.profileGoals);
}

export async function createGoalAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = createGoalSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check your goal.", z.flattenError(parsed.error).fieldErrors);

  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  try {
    const active = await listGoals(supabase, user.id);
    if (active.length >= MAX_ACTIVE_GOALS) {
      return fail(`You can hold up to ${MAX_ACTIVE_GOALS} active goals. Complete or archive one first.`);
    }
    await createGoal(supabase, user.id, parsed.data);
  } catch (err) {
    console.error("[goals] create failed", err);
    return fail("We couldn't save your goal. Please try again.");
  }
  refreshGoalViews();
  return { ok: true, message: "Goal added." };
}

export async function setGoalStatusAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  const updated = await setGoalStatus(supabase, user.id, parsed.data.goalId, parsed.data.status);
  if (!updated) return fail("Goal not found.");
  refreshGoalViews();
  return { ok: true };
}

export async function deleteGoalAction(formData: FormData): Promise<ActionResult> {
  const parsed = goalIdSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const user = await requireUser();
  const supabase = await createSupabaseServerClient();
  const deleted = await deleteGoal(supabase, user.id, parsed.data.goalId);
  if (!deleted) return fail("Goal not found.");
  refreshGoalViews();
  return { ok: true };
}
