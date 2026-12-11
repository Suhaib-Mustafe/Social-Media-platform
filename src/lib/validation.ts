import { z } from "zod";

export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export const usernameField = z
  .string()
  .trim()
  .min(3, "validation.usernameMin")
  .max(20, "validation.usernameMax")
  .regex(USERNAME_PATTERN, "validation.usernamePattern");

export const emailField = z
  .string()
  .trim()
  .min(1, "validation.emailRequired")
  .email("validation.emailInvalid");

export const passwordField = z
  .string()
  .min(8, "validation.passwordMin")
  .regex(/[A-Za-z]/, "validation.passwordLetter")
  .regex(/[0-9]/, "validation.passwordNumber");

export const signupSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "validation.nameMin")
      .max(80, "validation.nameMax"),
    username: usernameField,
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
    acceptedTerms: z.literal(true, { message: "validation.termsRequired" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "validation.passwordsMismatch",
  });

export type SignupValues = z.infer<typeof signupSchema>;

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "validation.passwordRequired"),
});

export type LoginValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailField });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "validation.passwordsMismatch",
  });

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "validation.passwordRequired"),
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "validation.passwordsMismatch",
  });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "validation.nameMin").max(80, "validation.nameMax"),
  username: usernameField,
  bio: z.string().max(160, "validation.bioMax").optional().or(z.literal("")),
  location: z.string().max(80, "validation.locationMax").optional().or(z.literal("")),
  website: z
    .string()
    .trim()
    .max(120, "validation.websiteMax")
    .refine(
      (value) => value === "" || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#][^\s]*)?$/i.test(value),
      "validation.websiteInvalid",
    )
    .optional()
    .or(z.literal("")),
  isPrivate: z.boolean(),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export const postSchema = z.object({
  content: z.string().max(5000, "validation.postMax"),
  visibility: z.enum(["public", "followers", "community"]),
  communityId: z.string().uuid().nullable().optional(),
  commentsEnabled: z.boolean(),
});

export type PostValues = z.infer<typeof postSchema>;

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "validation.commentRequired")
    .max(1000, "validation.commentMax"),
});

export type CommentValues = z.infer<typeof commentSchema>;

export const communitySchema = z.object({
  name: z.string().trim().min(3, "validation.communityNameMin").max(60, "validation.communityNameMax"),
  slug: z
    .string()
    .trim()
    .min(3, "validation.slugMin")
    .max(60, "validation.slugMax")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "validation.slugPattern"),
  description: z
    .string()
    .trim()
    .max(500, "validation.communityDescriptionMax")
    .optional()
    .or(z.literal("")),
  visibility: z.enum(["public", "private"]),
});

export type CommunityValues = z.infer<typeof communitySchema>;

export const REPORT_REASONS = [
  "spam",
  "harassment",
  "hate_speech",
  "violence",
  "nudity",
  "misinformation",
  "impersonation",
  "other",
] as const;

export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS, { message: "validation.reportReasonRequired" }),
  details: z.string().trim().max(500, "validation.reportDetailsMax").optional().or(z.literal("")),
});

export type ReportValues = z.infer<typeof reportSchema>;

export const notificationPreferenceSchema = z.object({
  follows: z.boolean(),
  likes: z.boolean(),
  comments: z.boolean(),
  mentions: z.boolean(),
  communities: z.boolean(),
  follow_requests: z.boolean(),
});

export type NotificationPreferenceValues = z.infer<typeof notificationPreferenceSchema>;

export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;
}
