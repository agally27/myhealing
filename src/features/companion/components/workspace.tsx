import { notFound } from "next/navigation";
import { getAiPermissions, grantedScopes } from "@/features/preferences/server/service";
import { usedInLastDay } from "@/server/ai/ledger";
import { aiStatus } from "@/server/ai/provider";
import { requireMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";
import { scopeFromPermission } from "../context";
import { getConversation, listConversations, listMessages } from "../server/service";
import { AiUnavailable } from "./ai-unavailable";
import { ChatThread } from "./chat-thread";
import { ConversationList } from "./conversation-list";
import { DeleteConversationButton } from "./delete-conversation-button";
import { SharingPanel } from "./sharing-panel";

export async function CompanionWorkspace({ conversationId }: { conversationId?: string }) {
  const { user } = await requireMember();
  const supabase = await createSupabaseServerClient();
  const status = aiStatus();

  const [conversations, permissions, conversation, messages, used] = await Promise.all([
    listConversations(supabase, user.id),
    getAiPermissions(supabase, user.id),
    conversationId ? getConversation(supabase, user.id, conversationId) : Promise.resolve(null),
    conversationId ? listMessages(supabase, user.id, conversationId) : Promise.resolve([]),
    status.available ? usedInLastDay(supabase, user.id) : Promise.resolve(0),
  ]);
  if (conversationId && !conversation) notFound();
  const granted = grantedScopes(permissions).map(scopeFromPermission);

  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)_16rem]">
      <aside className="order-2 lg:order-1">
        <ConversationList conversations={conversations} activeId={conversationId} />
      </aside>
      <div className="order-1 min-w-0 space-y-3 lg:order-2">
        {conversation ? (
          <div className="flex items-center justify-between gap-3">
            <h2 className="truncate font-semibold">{conversation.title}</h2>
            <DeleteConversationButton conversationId={conversation.id} />
          </div>
        ) : null}
        {status.available ? (
          <ChatThread
            conversationId={conversationId}
            simulated={status.simulated}
            initialMessages={messages.map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              scopes: m.context_scopes,
              support: m.flagged_support,
            }))}
          />
        ) : (
          <AiUnavailable />
        )}
      </div>
      <aside className="order-3">
        <SharingPanel granted={granted} allowance={status.available ? { used, limit: status.dailyLimit } : undefined} />
      </aside>
    </div>
  );
}
