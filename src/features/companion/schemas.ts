import { z } from "zod";
import { MAX_MESSAGE_CHARS } from "./history";

export const chatRequestSchema = z.object({
  conversationId: z.uuid().optional(),
  message: z
    .string()
    .trim()
    .min(1, "Write a message first.")
    .max(MAX_MESSAGE_CHARS, `Messages can be up to ${MAX_MESSAGE_CHARS} characters.`),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;

/** Events streamed to the browser as newline-delimited JSON. */
export type ChatStreamEvent =
  | { type: "meta"; conversationId: string; title: string; scopes: string[]; support: boolean }
  | { type: "text"; text: string }
  | { type: "done"; messageId: string; refused: boolean }
  | { type: "error"; message: string };
