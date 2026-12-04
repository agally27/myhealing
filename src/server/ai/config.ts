import "server-only";

export const DEFAULT_AI_MODEL = "claude-opus-5-5";
export const DEFAULT_AI_DAILY_LIMIT = 30;

export type AiConfig =
  | { status: "ready"; provider: "anthropic"; apiKey: string; model: string; dailyLimit: number }
  | { status: "ready"; provider: "mock"; model: "mock"; dailyLimit: number }
  | { status: "unconfigured"; reason: string };

type EnvLike = Record<string, string | undefined>;

function parseLimit(raw: string | undefined) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : DEFAULT_AI_DAILY_LIMIT;
}

/**
 * Resolve AI configuration from the environment. Pure so it can be tested.
 * - AI_PROVIDER=mock gives deterministic simulated replies for local
 *   development and tests; it is refused on Vercel production.
 * - Otherwise ANTHROPIC_API_KEY must be set; without it AI features show an
 *   honest "not configured" state rather than pretending.
 */
export function resolveAiConfig(env: EnvLike): AiConfig {
  const dailyLimit = parseLimit(env.AI_DAILY_LIMIT);
  const provider = (env.AI_PROVIDER ?? "anthropic").trim().toLowerCase();

  if (provider === "mock") {
    if (env.VERCEL_ENV === "production") {
      return { status: "unconfigured", reason: "The simulated AI provider cannot run in production." };
    }
    return { status: "ready", provider: "mock", model: "mock", dailyLimit };
  }
  if (provider !== "anthropic") {
    return { status: "unconfigured", reason: `Unknown AI provider "${provider}".` };
  }
  const apiKey = env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return { status: "unconfigured", reason: "No AI API key is configured yet." };
  return {
    status: "ready",
    provider: "anthropic",
    apiKey,
    model: env.AI_MODEL?.trim() || DEFAULT_AI_MODEL,
    dailyLimit,
  };
}

let cached: AiConfig | undefined;
export function aiConfig(): AiConfig {
  cached ??= resolveAiConfig(process.env);
  return cached;
}
