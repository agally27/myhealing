import "server-only";
import type { SupabaseServerClient } from "@/server/db/server";
import { MAX_HISTORY_MESSAGES } from "../history";

/** All functions take the member's own client, so RLS is always enforced. */

export async function listConversations(supabase: SupabaseServerClient, userId: string) {
  const { data, error } = await supabase
    .from("ai_conversations")
    .select("id, title, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Failed to load conversations: ${error.message}`);
  return data;
}

export async function getConversation(supabase: SupabaseServerClient, userId: string, id: string) {
  const { data, error } = await supabase
    .from("ai_conversations")
    .select("id, title, updated_at")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load conversation: ${error.message}`);
  return data;
}

export async function listMessages(supabase: SupabaseServerClient, userId: string, conversationId: string) {
  const { data, error } = await supabase
    .from("ai_messages")
    .select("id, role, content, context_scopes, flagged_support, created_at")
    .eq("user_id", userId)
    .eq("conversation_id", conversationId)
    .order("created_at");
  if (error) throw new Error(`Failed to load messages: ${error.message}`);
  return data as (Omit<(typeof data)[number], "role"> & { role: "user" | "assistant" })[];
}

/** The most recent messages, oldest first, for the model's conversation history. */
export async function recentMessages(supabase: SupabaseServerClient, userId: string, conversationId: string) {
  const { data, error } = await supabase
    .from("ai_messages")
    .select("role, content")
    .eq("user_id", userId)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(MAX_HISTORY_MESSAGES);
  if (error) throw new Error(`Failed to load history: ${error.message}`);
  return (data as { role: "user" | "assistant"; content: string }[]).reverse();
}

export async function createConversation(supabase: SupabaseServerClient, userId: string, title: string) {
  const { data, error } = await supabase
    .from("ai_conversations")
    .insert({ user_id: userId, title })
    .select("id, title")
    .single();
  if (error) throw new Error(`Failed to start conversation: ${error.message}`);
  return data;
}

export async function touchConversation(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase
    .from("ai_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("id", id);
  if (error) console.error("[companion] failed to touch conversation", error.message);
}

export async function addMessage(
  supabase: SupabaseServerClient,
  userId: string,
  message: {
    conversationId: string;
    role: "user" | "assistant";
    content: string;
    contextScopes?: string[];
    flaggedSupport?: boolean;
  },
) {
  const { data, error } = await supabase
    .from("ai_messages")
    .insert({
      user_id: userId,
      conversation_id: message.conversationId,
      role: message.role,
      content: message.content,
      context_scopes: message.contextScopes ?? [],
      flagged_support: message.flaggedSupport ?? false,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to save message: ${error.message}`);
  return data.id;
}

export async function deleteConversation(supabase: SupabaseServerClient, userId: string, id: string) {
  const { error } = await supabase.from("ai_conversations").delete().eq("user_id", userId).eq("id", id);
  if (error) throw new Error(`Failed to delete conversation: ${error.message}`);
}
