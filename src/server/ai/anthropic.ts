import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaMessage, BetaTextBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { aiError } from "./errors";
import type { AiProvider, SystemPrompt, Usage } from "./types";

/** Server-side refusal fallbacks: on a policy decline the API retries on a fallback model in the same call. */
const BETAS = ["server-side-fallback-2026-07-01"];
const CHAT_MAX_TOKENS = 4000;

function systemBlocks(system: SystemPrompt): BetaTextBlockParam[] {
  // Stable instructions and the content library are cached; per-request member context goes last.
  const blocks: BetaTextBlockParam[] = [{ type: "text", text: system.stable }];
  if (system.library) blocks.push({ type: "text", text: system.library });
  blocks[blocks.length - 1].cache_control = { type: "ephemeral" };
  if (system.context) blocks.push({ type: "text", text: system.context });
  return blocks;
}

function usageOf(message: BetaMessage): Usage {
  return { inputTokens: message.usage.input_tokens, outputTokens: message.usage.output_tokens };
}

function textOf(message: BetaMessage) {
  return message.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
}

function translate(error: unknown): never {
  if (error instanceof Anthropic.RateLimitError || error instanceof Anthropic.InternalServerError)
    throw aiError("unavailable");
  if (error instanceof Anthropic.APIConnectionError) throw aiError("unavailable");
  if (error instanceof Anthropic.APIError) {
    console.error("[ai] provider error", error.status, error.message);
    throw aiError("unavailable");
  }
  throw error;
}

export function createAnthropicProvider(apiKey: string, model: string): AiProvider {
  const client = new Anthropic({ apiKey, maxRetries: 2, timeout: 90_000 });

  return {
    name: "anthropic",
    model,

    async *streamChat({ system, messages, signal }) {
      let stream;
      try {
        stream = client.beta.messages.stream(
          {
            model,
            max_tokens: CHAT_MAX_TOKENS,
            betas: BETAS,
            fallbacks: "default",
            output_config: { effort: "low" },
            system: systemBlocks(system),
            messages,
          },
          { signal },
        );
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            yield { type: "text", text: event.delta.text };
          }
        }
        const final = await stream.finalMessage();
        yield {
          type: "done",
          text: textOf(final),
          stopReason: final.stop_reason ?? "end_turn",
          model: final.model,
          usage: usageOf(final),
        };
      } catch (error) {
        translate(error);
      }
    },

    async generateObject({ system, prompt, schema, maxTokens = 6000, effort = "low" }) {
      let response;
      try {
        response = await client.beta.messages.parse({
          model,
          max_tokens: maxTokens,
          betas: BETAS,
          fallbacks: "default",
          output_config: { effort, format: betaZodOutputFormat(schema) },
          system: systemBlocks(system),
          messages: [{ role: "user", content: prompt }],
        });
      } catch (error) {
        translate(error);
      }
      if (response.stop_reason === "refusal") throw aiError("refused");
      const parsed = schema.safeParse(response.parsed_output);
      if (!parsed.success) throw aiError("invalid_output");
      return { data: parsed.data, usage: usageOf(response), model: response.model };
    },
  };
}
