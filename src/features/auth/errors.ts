/** Turn Supabase Auth errors into calm, non-revealing messages. */
export function friendlyAuthError(
  code: string | undefined,
  fallback = "Something went wrong. Please try again.",
): string {
  switch (code) {
    case "invalid_credentials":
      return "That email and password combination didn't work.";
    case "email_not_confirmed":
      return "Please confirm your email address first — check your inbox for the link.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "weak_password":
      return "Please choose a stronger password.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Too many attempts. Please wait a minute and try again.";
    case "same_password":
      return "Your new password must be different from your current one.";
    default:
      return fallback;
  }
}
