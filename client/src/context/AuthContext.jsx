import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setAccessToken } from "../services/api.js";
import {
  getCurrentUser,
  githubLogin as githubApi,
  googleLogin as googleApi,
  loginUser,
  logoutUser,
  registerUser,
  updateUserProfile,
} from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setStoredAccessToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const persistSession = useCallback((data) => {
    setAccessToken("");
    setStoredAccessToken("");
    localStorage.removeItem("sh_token");
    localStorage.removeItem("sh_session_version");

    if (data?.expiresAt) {
      localStorage.setItem("sh_expires_at", data.expiresAt);
    }

    if (data?.user) {
      setUser(data.user);
      localStorage.setItem("sh_user", JSON.stringify(data.user));
    }
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
    setAccessToken("");
    setStoredAccessToken("");
    localStorage.removeItem("sh_token");
    localStorage.removeItem("sh_user");
    localStorage.removeItem("sh_expires_at");
    localStorage.removeItem("sh_session_version");
  }, []);

  const reloadUser = useCallback(async () => {
    setLoading(true);

    try {
      const data = await getCurrentUser();
      if (data?.user) {
        persistSession(data);
      } else {
        clearSession();
      }
      return data;
    } catch (_error) {
      clearSession();
      return null;
    } finally {
      setIsInitialized(true);
      setLoading(false);
    }
  }, [clearSession, persistSession]);

  useEffect(() => {
    reloadUser();
  }, [reloadUser]);

  const login = useCallback(async (payload) => {
    const data = await loginUser(payload);
    persistSession(data);
    return data;
  }, [persistSession]);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    persistSession(data);
    return data;
  }, [persistSession]);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const googleLogin = useCallback(async (token) => {
    const data = await googleApi(token);
    persistSession(data);
    return data;
  }, [persistSession]);

  const githubLogin = useCallback(async (code) => {
    const data = await githubApi(code);
    persistSession(data);
    return data;
  }, [persistSession]);

  const updateProfile = useCallback(async (payload) => {
    const data = await updateUserProfile(payload);
    if (data?.user) {
      setUser(data.user);
      localStorage.setItem("sh_user", JSON.stringify(data.user));
    }
    return data;
  }, []);

  const completeSession = useCallback((data) => {
    persistSession(data);
  }, [persistSession]);

  const value = useMemo(() => ({
    user,
    accessToken,
    loading,
    isInitialized,
    login,
    register,
    logout,
    googleLogin,
    githubLogin,
    updateProfile,
    completeSession,
    isDemoSession: Boolean(user?.isDemo),
    reloadUser,
  }), [
    user,
    accessToken,
    loading,
    isInitialized,
    login,
    register,
    logout,
    googleLogin,
    githubLogin,
    updateProfile,
    completeSession,
    reloadUser,
  ]);

  if (!isInitialized && loading) {
    return (
      <div className="h-screen w-screen bg-void flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
