import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { normalizeError, type AppError } from "@/lib/errors";
import type { Profile } from "@/types/models";
import { useI18n } from "@/i18n/I18nProvider";
import {
  completeProfile as completeProfileRequest,
  getProfileForUser,
  getSession,
  requestPasswordReset,
  resendVerification,
  signIn as signInRequest,
  signInWithGoogle as signInWithGoogleRequest,
  signOut as signOutRequest,
  signUp as signUpRequest,
  updatePassword as updatePasswordRequest,
  type SignUpInput,
} from "@/services/auth.service";
import { useToast } from "@/components/ui/ToastProvider";

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  profileLoading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  profileMissing: boolean;
  profileError: AppError | null;
  refreshProfile: () => Promise<Profile | null>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsVerification: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  completeProfile: (input: { fullName: string; username: string }) => Promise<void>;
  setProfile: (profile: Profile | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t, setLanguage } = useI18n();
  const { toast } = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileMissing, setProfileMissing] = useState(false);
  const [profileError, setProfileError] = useState<AppError | null>(null);
  const mounted = useRef(true);
  const lastLoadedUser = useRef<string | null>(null);

  const loadProfile = useCallback(
    async (userId: string, attempt = 0): Promise<Profile | null> => {
      setProfileLoading(true);
      try {
        const next = await getProfileForUser(userId);
        if (!next && attempt < 2) {
          await delay(500);
          return loadProfile(userId, attempt + 1);
        }
        if (!mounted.current) return next;
        setProfileState(next);
        setProfileMissing(!next);
        setProfileError(null);
        if (!next) lastLoadedUser.current = null;
        return next;
      } catch (error) {
        if (!mounted.current) return null;
        const normalized = normalizeError(error);
        setProfileError(normalized);
        setProfileMissing(false);
        return null;
      } finally {
        if (mounted.current) setProfileLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    mounted.current = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return () => {
        mounted.current = false;
      };
    }

    void (async () => {
      try {
        const current = await getSession();
        if (!mounted.current) return;
        setSession(current);
        if (current?.user) {
          lastLoadedUser.current = current.user.id;
          await loadProfile(current.user.id);
        }
      } catch (error) {
        if (!mounted.current) return;
        setProfileError(normalizeError(error));
      } finally {
        if (mounted.current) setLoading(false);
      }
    })();

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted.current) return;
      setSession(nextSession);

      if (event === "SIGNED_OUT" || !nextSession?.user) {
        lastLoadedUser.current = null;
        setProfileState(null);
        setProfileMissing(false);
        setProfileLoading(false);
        setLoading(false);
        return;
      }

      if (event === "INITIAL_SESSION") {
        setLoading(false);
        return;
      }

      if (lastLoadedUser.current !== nextSession.user.id || event === "USER_UPDATED") {
        lastLoadedUser.current = nextSession.user.id;
        void loadProfile(nextSession.user.id);
      }

      setLoading(false);
    });

    return () => {
      mounted.current = false;
      data.subscription.unsubscribe();
    };
  }, [loadProfile]);

  useEffect(() => {
    if (profile?.language) setLanguage(profile.language);
  }, [profile?.language, setLanguage]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setProfileState(null);
      return null;
    }
    return loadProfile(data.user.id);
  }, [loadProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const data = await signInRequest(email, password);
      if (data.user) {
        lastLoadedUser.current = data.user.id;
        await loadProfile(data.user.id);
      }
    },
    [loadProfile],
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const result = await signUpRequest(input);
      const current = await getSession();
      if (current) {
        setSession(current);
        lastLoadedUser.current = current.user.id;
        await loadProfile(current.user.id);
      }
      return result;
    },
    [loadProfile],
  );

  const signInWithGoogle = useCallback(async () => {
    await signInWithGoogleRequest();
  }, []);

  const signOut = useCallback(async () => {
    await signOutRequest("local");
    lastLoadedUser.current = null;
    setSession(null);
    setProfileState(null);
    setProfileMissing(false);
  }, []);

  const requestReset = useCallback(async (email: string) => {
    await requestPasswordReset(email);
  }, []);

  const updatePwd = useCallback(async (password: string) => {
    await updatePasswordRequest(password);
  }, []);

  const resend = useCallback(async (email: string) => {
    await resendVerification(email);
  }, []);

  const completeProfile = useCallback(
    async (input: { fullName: string; username: string }) => {
      if (!session?.user) throw new Error("not_authenticated");
      const next = await completeProfileRequest({
        userId: session.user.id,
        fullName: input.fullName,
        username: input.username,
        language: (localStorage.getItem("wadaag.language") as "so" | "en") || "so",
      });
      setProfileState(next);
      setProfileMissing(false);
      toast({ title: t("profile.updated"), variant: "success" });
    },
    [session?.user, t, toast],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      loading,
      profileLoading,
      session,
      user: session?.user ?? null,
      profile,
      profileMissing,
      profileError,
      refreshProfile,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      requestPasswordReset: requestReset,
      updatePassword: updatePwd,
      resendVerification: resend,
      completeProfile,
      setProfile: setProfileState,
    }),
    [
      loading,
      profileLoading,
      session,
      profile,
      profileMissing,
      profileError,
      refreshProfile,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
      requestReset,
      updatePwd,
      resend,
      completeProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
