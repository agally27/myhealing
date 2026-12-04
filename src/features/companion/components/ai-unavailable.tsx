import { Sparkles } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

/** Honest state shown when no AI provider is configured — never a fake reply. */
export function AiUnavailable({ feature = "Your companion" }: { feature?: string }) {
  return (
    <EmptyState
      icon={Sparkles}
      title={`${feature} isn't switched on yet`}
      description="The AI service hasn't been connected for this site. Everything else in myhealing works as normal, and your privacy choices are already in place."
    />
  );
}
