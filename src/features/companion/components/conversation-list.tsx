import { MessageCircle, Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { conversationPath, routes } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function ConversationList({
  conversations,
  activeId,
}: {
  conversations: { id: string; title: string; updated_at: string }[];
  activeId?: string;
}) {
  return (
    <nav aria-label="Your conversations" className="space-y-3">
      <Button asChild variant={activeId ? "outline" : "default"} className="w-full justify-start">
        <Link href={routes.companion}>
          <Plus aria-hidden="true" /> New conversation
        </Link>
      </Button>
      {conversations.length ? (
        <ul className="space-y-1">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link
                href={conversationPath(c.id)}
                aria-current={c.id === activeId ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-muted",
                  c.id === activeId && "bg-accent font-semibold text-accent-foreground",
                )}
              >
                <MessageCircle className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{c.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-1 text-sm text-muted-foreground">Your conversations will appear here.</p>
      )}
    </nav>
  );
}
