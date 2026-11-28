import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getMeRequest,
  loginRequest,
  logoutRequest,
  signupRequest,
} from "../api/auth.api";
import { registerUnauthorizedHandler } from "../api/axios";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

/**
 * AuthProvider manages cookie-based session state across the entire app.
 *
 * Why we call `GET /user/me` after both login and signup:
 * 1. The JWT itself lives inside an HTTP-only cookie (`token`), so client-side
 *    JavaScript cannot read or decode it directly.
 * 2. `POST /user/login` sets the HTTP-only cookie, but its JSON body omits `_id`.
 * 3. `POST /user/signup` creates the user account, but neither sets a cookie nor
 *    returns `_id`.
 * 4. `GET /user/me` reads the HTTP-only cookie on the server and returns the
 *    authoritative user profile (including `_id`) needed for ownership & like checks.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(null);
  const { showToast } = useToast();

  // Keep a ref in sync with `user` so the Axios 401 handler always sees current auth state.
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const hydrateSession = useCallback(async () => {
    try {
      const response = await getMeRequest({ silent: true });
      setUser(response.user || null);
      return response.user || null;
    } catch {
      // Initial 401 (no cookie) or 500 (expired/invalid JWT in backend authMiddleware)
      // simply means there is no valid session right now.
      setUser(null);
      return null;
    }
  }, []);

  // Hydrate authenticated user once when the application mounts.
  useEffect(() => {
    let isMounted = true;

    async function initAuth() {
      try {
        const response = await getMeRequest({ silent: true });
        if (isMounted) {
          setUser(response.user || null);
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    initAuth();

    return () => {
      isMounted = false;
    };
  }, []);

  // Subscribe to global 401 unauthorized events emitted by our Axios interceptor.
  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      if (userRef.current) {
        userRef.current = null;
        setUser(null);
        showToast({
          type: "error",
          message: "Your session has expired. Please sign in again.",
        });
      }
    });

    return unregister;
  }, [showToast]);

  /**
   * Authenticates the user with `/user/login` (sets HTTP-only cookie),
   * then immediately hydrates full user data (including `_id`) via `/user/me`.
   */
  const login = useCallback(async ({ email, password }) => {
    await loginRequest({ email, password });
    const meResponse = await getMeRequest({ silent: true });

    if (!meResponse?.user) {
      throw new Error("Could not verify your session after signing in.");
    }

    setUser(meResponse.user);
    return meResponse.user;
  }, []);

  /**
   * Registers a new account with `/user/signup`.
   * Because `/user/signup` does not issue the auth cookie, we automatically chain
   * `login()` + `GET /user/me` hydration so the user enters the app seamlessly.
   */
  const signup = useCallback(async ({ fullName, email, password }) => {
    await signupRequest({ fullName, email, password });

    try {
      await loginRequest({ email, password });
      const meResponse = await getMeRequest({ silent: true });

      if (meResponse?.user) {
        setUser(meResponse.user);
        return { user: meResponse.user, autoLoggedIn: true };
      }
    } catch {
      // Account creation succeeded even if auto-login couldn't establish a cookie.
      return { user: null, autoLoggedIn: false };
    }

    return { user: null, autoLoggedIn: false };
  }, []);

  /**
   * Clears the HTTP-only cookie via `/user/logout` and resets local user state.
   */
  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      loading,
      login,
      signup,
      logout,
      refreshUser: hydrateSession,
    }),
    [user, loading, login, signup, logout, hydrateSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
