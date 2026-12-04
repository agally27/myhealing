import "server-only";
import type { AiProvider } from "./types";

/**
 * Deterministic stand-in for local development and automated tests
 * (AI_PROVIDER=mock). Replies are clearly labelled as simulated and the UI
 * shows a "test mode" badge, so they can never be mistaken for real guidance.
 */
export const SIMULATED_PREFIX = "[Simulated reply — test mode]";

export function createMockProvider(): AiProvider {
  return {
    name: "mock",
    model: "mock",

    async *streamChat({ system, messages }) {
      const last = messages.at(-1)?.content ?? "";
      const shared = system.context
        ? "I can see the information you chose to share."
        : "You haven't shared any data with me.";
      const text = `${SIMULATED_PREFIX} You said: "${last.slice(0, 80)}". ${shared} This placeholder stands in for the companion while no AI provider is connected.`;
      for (const word of text.split(/(?<= )/)) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        yield { type: "text", text: word };
      }
      yield {
        type: "done",
        text,
        stopReason: "end_turn",
        model: "mock",
        usage: { inputTokens: 0, outputTokens: 0 },
      };
    },

    async generateObject({ schema, simulate }) {
      return { data: schema.parse(simulate()), usage: { inputTokens: 0, outputTokens: 0 }, model: "mock" };
    },
  };
}
