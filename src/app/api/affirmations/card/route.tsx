import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { z } from "zod";
import { cardFormats, cardThemes } from "@/features/discovery/options";
import { getAffirmation, getUserAffirmation } from "@/features/discovery/server/service";
import { getSessionUser } from "@/server/auth/session";
import { createSupabaseServerClient } from "@/server/db/server";

/**
 * Shareable affirmation card (PNG). Only signed-in members can make one, and
 * only from a published affirmation or one they wrote themselves: the route
 * never renders arbitrary text from the URL.
 */
const youngSerif = readFile(join(process.cwd(), "assets/fonts/YoungSerif-Regular.ttf"));

const querySchema = z.object({
  source: z.enum(["editorial", "own"]),
  id: z.uuid(),
  theme: z.enum(cardThemes).default("sand"),
  format: z.enum(cardFormats).default("square"),
});

const palettes = {
  sand: { background: "#f1ebdf", text: "#333a35", accent: "#c78f76", mark: "#355c48" },
  sage: { background: "#dfe9df", text: "#1f3a2c", accent: "#355c48", mark: "#355c48" },
  night: { background: "#141a17", text: "#eeece3", accent: "#8fae96", mark: "#8fae96" },
} as const;

function fontSize(length: number, format: "square" | "story") {
  const base = length < 40 ? 84 : length < 90 ? 68 : length < 160 ? 54 : 44;
  return format === "story" ? base + 6 : base;
}

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return new Response("Sign in to make a card.", { status: 401 });
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return new Response("Invalid card request.", { status: 400 });
  const { source, id, theme, format } = parsed.data;

  const supabase = await createSupabaseServerClient();
  const affirmation =
    source === "editorial" ? await getAffirmation(supabase, id) : await getUserAffirmation(supabase, user.id, id);
  if (!affirmation) return new Response("Not found.", { status: 404 });

  const colours = palettes[theme];
  const size = format === "square" ? { width: 1080, height: 1080 } : { width: 1080, height: 1920 };
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: format === "square" ? "96px" : "140px 96px",
        background: colours.background,
        color: colours.text,
        fontFamily: "Young Serif",
      }}
    >
      <div style={{ display: "flex", width: 96, height: 8, borderRadius: 4, background: colours.accent }} />
      <div
        style={{
          display: "flex",
          fontSize: fontSize(affirmation.body.length, format),
          lineHeight: 1.25,
          letterSpacing: "-0.01em",
        }}
      >
        {affirmation.body}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, color: colours.mark }}>
        <div style={{ display: "flex", width: 20, height: 20, borderRadius: 10, background: colours.mark }} />
        myhealing
      </div>
    </div>,
    {
      ...size,
      fonts: [{ name: "Young Serif", data: await youngSerif, weight: 400, style: "normal" }],
      headers: { "cache-control": "private, max-age=3600" },
    },
  );
}
