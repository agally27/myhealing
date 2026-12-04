export type AiErrorCode = "unconfigured" | "rate_limited" | "refused" | "invalid_output" | "unavailable";

/** Errors with a member-safe message. Never include provider error details in `message`. */
export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export const aiErrorMessages: Record<AiErrorCode, string> = {
  unconfigured: "The AI companion isn't set up yet.",
  rate_limited: "You've reached today's AI allowance. It refreshes on a rolling 24-hour basis.",
  refused: "I can't help with that one. If you're struggling, the support options on this page are there for you.",
  invalid_output: "Something went wrong preparing that. Please try again.",
  unavailable: "The AI service is busy right now. Please try again in a moment.",
};

export const aiError = (code: AiErrorCode) => new AiError(code, aiErrorMessages[code]);
