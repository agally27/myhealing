import type { ChatTurn } from "@/server/ai/types";

export const MAX_HISTORY_MESSAGES = 20;
export const MAX_MESSAGE_CHARS = 4000;

/**
 * Turn stored messages into a valid model conversation: starts with the member,
 * strictly alternates (consecutive same-role messages — e.g. after a failed
 * reply — are merged), and keeps only the most recent turns.
 */
export function toChatTurns(rows: { role: "user" | "assistant"; content: string }[]): ChatTurn[] {
  const turns: ChatTurn[] = [];
  for (const row of rows.slice(-MAX_HISTORY_MESSAGES)) {
    const last = turns.at(-1);
    if (last?.role === row.role) last.content = `${last.content}\n\n${row.content}`;
    else turns.push({ role: row.role, content: row.content });
  }
  while (turns[0]?.role === "assistant") turns.shift();
  return turns;
}
