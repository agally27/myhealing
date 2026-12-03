import { z } from "zod";

const email = z.email("Enter a valid email address").trim().toLowerCase().max(254);

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use 128 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
  next: z.string().optional(),
});

export const signUpSchema = z.object({
  displayName: z.string().trim().min(1, "Tell us what to call you").max(60, "Use 60 characters or fewer"),
  email,
  password: passwordSchema,
  acceptTerms: z.literal("on", { error: "Please confirm to continue" }),
});

export const emailOnlySchema = z.object({ email, next: z.string().optional() });

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
