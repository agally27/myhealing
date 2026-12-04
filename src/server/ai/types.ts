import type { z } from "zod";

export type ChatTurn = { role: "user" | "assistant"; content: string };

/** System prompt split for prompt caching: `stable` and `library` rarely change; `context` is per request. */
export type SystemPrompt = { stable: string; library?: string; context?: string };

export type Usage = { inputTokens: number; outputTokens: number };

export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "done"; text: string; stopReason: string; model: string; usage: Usage };

export type Effort = "low" | "medium" | "high";

export type GenerateObjectArgs<T> = {
  system: SystemPrompt;
  prompt: string;
  schema: z.ZodType<T>;
  maxTokens?: number;
  effort?: Effort;
  /** Deterministic output for the simulated provider (development and tests only). */
  simulate: () => T;
};

export interface AiProvider {
  readonly name: "anthropic" | "mock";
  readonly model: string;
  streamChat(args: { system: SystemPrompt; messages: ChatTurn[]; signal?: AbortSignal }): AsyncIterable<StreamEvent>;
  generateObject<T>(args: GenerateObjectArgs<T>): Promise<{ data: T; usage: Usage; model: string }>;
}
