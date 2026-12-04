import "server-only";
import { createAnthropicProvider } from "./anthropic";
import { aiConfig } from "./config";
import { createMockProvider } from "./mock";
import type { AiProvider } from "./types";

let cached: AiProvider | null | undefined;

/** The configured provider, or null when AI isn't set up (callers show an honest empty state). */
export function getAiProvider(): AiProvider | null {
  if (cached !== undefined) return cached;
  const config = aiConfig();
  if (config.status !== "ready") cached = null;
  else if (config.provider === "mock") cached = createMockProvider();
  else cached = createAnthropicProvider(config.apiKey, config.model);
  return cached;
}

/** Public, non-secret description of AI availability for the UI. */
export function aiStatus() {
  const config = aiConfig();
  if (config.status !== "ready") return { available: false as const, reason: config.reason };
  return { available: true as const, simulated: config.provider === "mock", dailyLimit: config.dailyLimit };
}
