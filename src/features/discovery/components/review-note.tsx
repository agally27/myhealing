import { ShieldCheck } from "lucide-react";
import { formatDay } from "../options";

/** Who reviewed the content and when, plus the standing non-clinical note. */
export function ReviewNote({ reviewedBy, reviewedAt }: { reviewedBy: string | null; reviewedAt: string | null }) {
  return (
    <aside className="space-y-2 rounded-(--radius) bg-muted p-4 text-sm text-muted-foreground">
      {reviewedBy && reviewedAt ? (
        <p className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            Reviewed by {reviewedBy} on {formatDay(reviewedAt)}.
          </span>
        </p>
      ) : null}
      <p>
        This is general information to help you make choices, not medical advice. Talk to your GP or pharmacist before
        trying something new, especially if you have a health condition, are pregnant or take medicines. Never stop
        prescribed treatment without talking to them.
      </p>
    </aside>
  );
}
