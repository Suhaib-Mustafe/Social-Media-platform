import { supabase } from "@/lib/supabase/client";
import { AppError, normalizeError } from "@/lib/errors";
import type { Profile } from "@/types/models";
import { mapProfile, PROFILE_SELECT } from "./mappers";

export interface SignUpInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

export interface SignUpResult {
  needsVerification: boolean;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username.toLowerCase())
    .maybeSingle();

  if (error) throw normalizeError(error);
  return data === null;
}

export async function signUp(input: SignUpInput): Promise<SignUpResult> {
  const username = input.username.toLowerCase();
  const available = await isUsernameAvailable(username);
  if (!available) throw new AppError("duplicate", "username_taken");

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        full_name: input.fullName.trim(),
        username,
      },
      emailRedirectTo: `${window.location.origin}/auth/callback`,
    },
  });

  if (error) {
    const normalized = normalizeError(error);
    if (normalized.code === "duplicate") {
      throw new AppError("duplicate", "email_taken");
    }
    throw normalized;
  }

  return { needsVerification: !data.session };
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw normalizeError(error);
  return data;
}

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw normalizeError(error);
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw normalizeError(error);
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw normalizeError(error);
}

export async function resendVerification(email: string) {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
  });
  if (error) throw normalizeError(error);
}

export async function signOut(scope: "local" | "global" | "others" = "local") {
  const { error } = await supabase.auth.signOut({ scope });
  if (error) throw normalizeError(error);
}

export async function getProfileForUser(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_SELECT)
    .eq("id", userId)
    .maybeSingle();
  if (error) throw normalizeError(error);
  return data ? mapProfile(data as never) : null;
}

export async function completeProfile(input: {
  userId: string;
  fullName: string;
  username: string;
  language: "so" | "en";
}): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .insert({
      id: input.userId,
      full_name: input.fullName,
      username: input.username.toLowerCase(),
    })
    .select(PROFILE_SELECT)
    .single();

  if (error) throw normalizeError(error);
  await supabase.auth.updateUser({ data: { full_name: input.fullName, username: input.username } });
  return mapProfile(data as never);
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw normalizeError(error);
  return data.session;
}
