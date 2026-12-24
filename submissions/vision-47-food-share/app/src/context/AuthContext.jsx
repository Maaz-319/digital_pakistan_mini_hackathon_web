import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { supabaseConfig } from "../config/supabase.js";

const AuthContext = createContext(null);

const emptyAuthState = {
  user: null,
  profile: null,
  roles: [],
  loading: true,
  error: "",
};

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : "We could not load your account. Please try again.";
}

export function AuthProvider({ children }) {
  const isConfigured = Boolean(supabaseConfig.url && supabaseConfig.anonKey);
  const [authState, setAuthState] = useState(emptyAuthState);
  const [session, setSession] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const supabaseRef = useRef(null);
  const authServiceRef = useRef(null);
  const subscriptionRef = useRef(null);

  function applyAuthSession(nextSession) {
    setSessionError("");
    setSession(nextSession);
    setSessionReady(true);
  }

  useEffect(() => {
    if (!isConfigured) {
      setSessionError(
        "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to app/.env.",
      );
      setSessionReady(true);
      return undefined;
    }

    let active = true;
    let receivedAuthEvent = false;
    let subscription;

    async function initializeAuth() {
      try {
        const [clientModule, authService] = await Promise.all([
          import("../lib/supabaseClient.js"),
          import("../services/authService.js"),
        ]);
        if (!active) {
          return;
        }

        const supabase = clientModule.getSupabaseClient();
        supabaseRef.current = supabase;
        authServiceRef.current = authService;
        ({ data: { subscription } } = supabase.auth.onAuthStateChange(
          (_event, nextSession) => {
            receivedAuthEvent = true;
            if (active) {
              applyAuthSession(nextSession);
            }
          },
        ));
        subscriptionRef.current = subscription;

        const { data, error } = await supabase.auth.getSession();
        if (!active || receivedAuthEvent) {
          return;
        }

        if (error) {
          setSessionError(error.message);
          setSession(null);
        } else {
          setSessionError("");
          setSession(data.session);
        }

        setSessionReady(true);
      } catch (error) {
        if (active && !receivedAuthEvent) {
          setSessionError(getErrorMessage(error));
          setSession(null);
          setSessionReady(true);
        }
      }
    }

    void initializeAuth();

    return () => {
      active = false;
      subscriptionRef.current?.unsubscribe();
      subscriptionRef.current = null;
    };
  }, [isConfigured]);

  useEffect(() => {
    if (!sessionReady) {
      return undefined;
    }

    let active = true;

    if (!session?.user) {
      setAuthState({
        ...emptyAuthState,
        loading: false,
        error: sessionError,
      });
      return () => {
        active = false;
      };
    }

    setAuthState({
      user: session.user,
      profile: null,
      roles: [],
      loading: true,
      error: sessionError,
    });

    authServiceRef.current.loadUserAccount(
      session.user.id,
      supabaseRef.current,
    )
      .then(({ profile, roles }) => {
        if (active) {
          setAuthState({
            user: session.user,
            profile,
            roles,
            loading: false,
            error: "",
          });
        }
      })
      .catch((error) => {
        if (active) {
          setAuthState({
            user: session.user,
            profile: null,
            roles: [],
            loading: false,
            error: getErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [session, sessionReady, sessionError, refreshVersion]);

  const signOut = useCallback(async () => {
    const { signOutWithEmail } = await import("../services/authService.js");
    await signOutWithEmail();
  }, []);

  const refreshAuth = useCallback(async () => {
    if (!isConfigured) {
      setAuthState((current) => ({
        ...current,
        loading: false,
        error:
          "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to app/.env.",
      }));
      return;
    }

    setAuthState((current) => ({ ...current, loading: true, error: "" }));

    try {
      if (!supabaseRef.current) {
        const [clientModule, authService] = await Promise.all([
          import("../lib/supabaseClient.js"),
          import("../services/authService.js"),
        ]);
        supabaseRef.current = clientModule.getSupabaseClient();
        authServiceRef.current = authService;
      }

      if (!subscriptionRef.current) {
        const {
          data: { subscription },
        } = supabaseRef.current.auth.onAuthStateChange(
          (_event, nextSession) => applyAuthSession(nextSession),
        );
        subscriptionRef.current = subscription;
      }

      const { data, error } = await supabaseRef.current.auth.getSession();
      if (error) {
        throw error;
      }

      setSessionError("");
      setSession(data.session);
      setSessionReady(true);
      setRefreshVersion((version) => version + 1);
    } catch (error) {
      setAuthState((current) => ({
        ...current,
        loading: false,
        error: getErrorMessage(error),
      }));
    }
  }, [isConfigured]);

  const value = useMemo(
    () => ({
      ...authState,
      isConfigured,
      signOut,
      refreshAuth,
    }),
    [authState, isConfigured, signOut, refreshAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }

  return context;
}
