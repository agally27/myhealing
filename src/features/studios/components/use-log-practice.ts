"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { logPracticeAction } from "../actions";
import type { PracticeLog } from "../schemas";
import { MIN_LOGGED_SECONDS } from "../timer";

/** Save a session (if it lasted a minute or more) and tell the member. */
export function useLogPractice() {
  return useCallback(async (log: PracticeLog) => {
    const completedSeconds = Math.round(log.completedSeconds);
    if (completedSeconds < MIN_LOGGED_SECONDS) return;
    const res = await logPracticeAction({ ...log, completedSeconds });
    if (!res.ok) toast.error(res.error);
    else if (res.message) toast.success(res.message);
  }, []);
}
