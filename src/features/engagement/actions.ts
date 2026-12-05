"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { fail, type ActionResult } from "@/lib/action-result";
import { addDays, localDateKey } from "@/lib/dates";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { checkinSchema, detoxLogSchema, idSchema, joinSchema, natureLogSchema } from "./schemas";
import {
  addDetox,
  addNature,
  ChallengeRuleError,
  checkIn,
  deleteLog,
  joinChallenge,
  leaveChallenge,
  undoCheckIn,
} from "./server/service";

const problem = (err: unknown, what: string): ActionResult<never> => {
  if (err instanceof ChallengeRuleError) return fail(err.message);
  console.error(`[engagement] ${what} failed`, err);
  return fail("Something went wrong. Please try again.");
};

async function memberToday() {
  const member = await requireMember();
  return { ...member, today: localDateKey(new Date(), member.profile.timezone) };
}

export async function joinChallengeAction(formData: FormData): Promise<ActionResult> {
  const parsed = joinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user, today } = await memberToday();
  try {
    await joinChallenge(await createSupabaseServerClient(), user.id, parsed.data.challengeId, today);
  } catch (err) {
    return problem(err, "join");
  }
  refresh();
  return { ok: true, message: "You’ve joined. Go at your own pace." };
}

export async function leaveChallengeAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    await leaveChallenge(await createSupabaseServerClient(), user.id, parsed.data.id);
  } catch (err) {
    return problem(err, "leave");
  }
  refresh();
  return { ok: true, message: "Paused. Your progress is kept if you come back." };
}

export async function checkInAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = checkinSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the details.", z.flattenError(parsed.error).fieldErrors);
  const { user, today } = await memberToday();
  try {
    await checkIn(await createSupabaseServerClient(), user.id, parsed.data, today);
  } catch (err) {
    return problem(err, "check-in");
  }
  refresh();
  return { ok: true, message: `Day ${parsed.data.day} done.` };
}

export async function undoCheckInAction(formData: FormData): Promise<ActionResult> {
  const parsed = checkinSchema.pick({ enrolmentId: true, day: true }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    await undoCheckIn(await createSupabaseServerClient(), user.id, parsed.data.enrolmentId, parsed.data.day);
  } catch (err) {
    return problem(err, "undo");
  }
  refresh();
  return { ok: true, message: `Day ${parsed.data.day} marked as not done.` };
}

function recentDay(day: string, today: string) {
  return day <= today && day >= addDays(today, -30);
}

export async function logNatureAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = natureLogSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the details.", z.flattenError(parsed.error).fieldErrors);
  const { user, today } = await memberToday();
  if (!recentDay(parsed.data.occurredOn, today)) {
    return fail("Choose a day within the last month.", { occurredOn: ["Choose a recent day"] });
  }
  try {
    await addNature(await createSupabaseServerClient(), user.id, parsed.data);
  } catch (err) {
    return problem(err, "nature log");
  }
  refresh();
  return { ok: true, message: "Time outside logged." };
}

export async function logDetoxAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = detoxLogSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check the details.", z.flattenError(parsed.error).fieldErrors);
  const { user, today } = await memberToday();
  if (!recentDay(parsed.data.occurredOn, today)) {
    return fail("Choose a day within the last month.", { occurredOn: ["Choose a recent day"] });
  }
  try {
    await addDetox(await createSupabaseServerClient(), user.id, parsed.data);
  } catch (err) {
    return problem(err, "detox log");
  }
  refresh();
  return { ok: true, message: "Screen-free time logged." };
}

export async function deleteLogAction(formData: FormData): Promise<ActionResult> {
  const parsed = idSchema.extend({ kind: z.enum(["nature", "detox"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Invalid request.");
  const { user } = await requireMember();
  try {
    await deleteLog(
      await createSupabaseServerClient(),
      user.id,
      parsed.data.kind === "nature" ? "nature_sessions" : "detox_sessions",
      parsed.data.id,
    );
  } catch (err) {
    return problem(err, "delete log");
  }
  refresh();
  return { ok: true, message: "Deleted." };
}
