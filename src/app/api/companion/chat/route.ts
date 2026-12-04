import { NextResponse } from "next/server";
import { conversationTitle } from "@/features/companion/context";
import { toChatTurns } from "@/features/companion/history";
import { suggestsRisk } from "@/features/companion/safety";
import { type ChatStreamEvent, chatRequestSchema } from "@/features/companion/schemas";
import { loadConsentedContext, renderContext } from "@/features/companion/server/context";
import {
  addMessage,
  createConversation,
  getConversation,
  recentMessages,
  touchConversation,
} from "@/features/companion/server/service";
import { localDateKey } from "@/lib/dates";
import { aiConfig } from "@/server/ai/config";
import { AiError, aiErrorMessages } from "@/server/ai/errors";
import { claimAiRequest, completeAiRequest } from "@/server/ai/ledger";
import { formatLibrary, loadLibrary, relevantPassages } from "@/server/ai/library";
import { COMPANION_SYSTEM, RISK_ADDENDUM } from "@/server/ai/prompts";
import { getAiProvider } from "@/server/ai/provider";
import { getMember } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

export const maxDuration = 60;

const json = (body: unknown, status: number) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * POST /api/companion/chat — send a message and stream the companion's reply
 * as newline-delimited JSON events (see ChatStreamEvent).
 */
export async function POST(request: Request) {
  const member = await getMember();
  if (!member) return json({ error: "Please sign in again." }, 401);

  const parsed = chatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, 400);
  const { message } = parsed.data;

  const provider = getAiProvider();
  const config = aiConfig();
  if (!provider || config.status !== "ready") return json({ error: aiErrorMessages.unconfigured }, 503);

  const { user, profile } = member;
  const supabase = await createSupabaseServerClient();

  let conversation: { id: string; title: string } | null = null;
  if (parsed.data.conversationId) {
    conversation = await getConversation(supabase, user.id, parsed.data.conversationId);
    if (!conversation) return json({ error: "That conversation no longer exists." }, 404);
  }

  const support = suggestsRisk(message);
  const today = localDateKey(new Date(), profile.timezone);

  let system;
  let shared: string[];
  let history;
  let requestId: string;
  try {
    const [{ data }, library, passages, previous] = await Promise.all([
      loadConsentedContext(supabase, user.id, { today, displayName: profile.display_name, message }),
      loadLibrary(supabase),
      relevantPassages(supabase, message),
      conversation ? recentMessages(supabase, user.id, conversation.id) : Promise.resolve([]),
    ]);
    const context = renderContext(data);
    shared = context.shared;
    const extras = [
      context.text,
      passages.length ? `<library>\nMost relevant library passages:\n${passages.join("\n---\n")}\n</library>` : "",
      support ? RISK_ADDENDUM : "",
    ].filter(Boolean);
    system = { stable: COMPANION_SYSTEM, library: formatLibrary(library), context: extras.join("\n\n") || undefined };
    history = toChatTurns([...previous, { role: "user", content: message }]);

    requestId = await claimAiRequest(supabase, "chat", shared, config.dailyLimit);
    conversation ??= await createConversation(supabase, user.id, conversationTitle(message));
    await addMessage(supabase, user.id, {
      conversationId: conversation.id,
      role: "user",
      content: message,
      flaggedSupport: support,
    });
  } catch (error) {
    if (error instanceof AiError) return json({ error: error.message }, error.code === "rate_limited" ? 429 : 503);
    console.error("[companion] failed to prepare chat", error);
    return json({ error: "Something went wrong. Please try again." }, 500);
  }

  const conversationId = conversation.id;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (event: ChatStreamEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          open = false; // The member navigated away; keep going so the reply is still saved.
        }
      };

      send({ type: "meta", conversationId, title: conversation.title, scopes: shared, support });

      try {
        for await (const event of provider.streamChat({ system, messages: history })) {
          if (event.type === "text") {
            send(event);
            continue;
          }
          const refused = event.stopReason === "refusal";
          const content = event.text.trim() || (refused ? aiErrorMessages.refused : "");
          if (!content) throw new AiError("invalid_output", aiErrorMessages.invalid_output);
          if (refused && !event.text.trim()) send({ type: "text", text: content });
          const messageId = await addMessage(supabase, user.id, {
            conversationId,
            role: "assistant",
            content,
            contextScopes: shared,
            flaggedSupport: support,
          });
          await Promise.all([
            touchConversation(supabase, user.id, conversationId),
            completeAiRequest(supabase, requestId, refused ? "refused" : "completed", event),
          ]);
          send({ type: "done", messageId, refused });
        }
      } catch (error) {
        if (!(error instanceof AiError)) console.error("[companion] chat stream failed", error);
        await completeAiRequest(supabase, requestId, "failed");
        send({ type: "error", message: error instanceof AiError ? error.message : aiErrorMessages.unavailable });
      } finally {
        if (open) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
