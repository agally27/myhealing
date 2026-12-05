import { z } from "zod";

export const savableTypes = ["article", "therapy", "podcast"] as const;
export type SavableType = (typeof savableTypes)[number];

export const setSavedSchema = z.object({
  contentType: z.enum(savableTypes),
  contentId: z.uuid(),
  saved: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export const affirmationIdSchema = z.object({ affirmationId: z.uuid() });
export const ownAffirmationSchema = z.object({
  body: z.string().trim().min(3, "Write a few words").max(280, "Keep it to 280 characters or fewer"),
});
export const idSchema = z.object({ id: z.uuid() });

export const podcastSearchSchema = z.object({ term: z.string().trim().min(2, "Type at least 2 letters").max(100) });
export const addPodcastSchema = z.object({
  provider: z.enum(["apple", "spotify"]),
  externalId: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{1,64}$/),
  editorNote: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(500).optional(),
  ),
});
export const podcastStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["published", "draft", "archived"]),
});
