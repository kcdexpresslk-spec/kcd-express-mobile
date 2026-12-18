import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { User } from "@base44/sdk";
import { BASE44_APP_ID, BASE44_WEB_URL } from "@/config/storefront";
import { base44, clearAuthToken, loadSavedAuthToken, saveAuthToken } from "@/lib/base44";

WebBrowser.maybeCompleteAuthSession();

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;
  refreshUser: () => Promise<void>;
  signInWithGoogle: () => Promise<boolean>;
  signInWithFacebook: () => Promise<boolean>;
  signInWithToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

type SocialAuthProvider = "google" | "facebook";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractTokenFromUrl(url: string): string | null {
  const parsed = Linking.parse(url);
  const firstParam = (value: string | string[] | undefined): string | null => {
    if (Array.isArray(value)) return value[0] ?? null;
    return typeof value === "string" && value.trim() ? value : null;
  };
  const queryToken =
    firstParam(parsed.queryParams?.access_token) ||
    firstParam(parsed.queryParams?.token);
  if (queryToken) {
    return queryToken;
  }

  const hashIndex = url.indexOf("#");
  if (hashIndex !== -1) {
    const hashParams = new URLSearchParams(url.slice(hashIndex + 1));
    return hashParams.get("access_token") || hashParams.get("token");
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const savedToken = await loadSavedAuthToken();
      if (!savedToken) {
        setUser(null);
        return;
      }
      const me = await base44.auth.me();
      setUser(me);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to verify session";
      await clearAuthToken();
      setUser(null);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const signInWithToken = useCallback(async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      await saveAuthToken(token.trim());
      const me = await base44.auth.me();
      setUser(me);
    } catch (err: unknown) {
      await clearAuthToken();
      setUser(null);
      const message = err instanceof Error ? err.message : "Invalid authentication token";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const signInWithProvider = useCallback(async (provider: SocialAuthProvider): Promise<boolean> => {
    setError(null);
    const redirectUri = Linking.createURL("auth");
    const providerPath = provider === "google" ? "" : `/${provider}`;
    const authUrl = `${BASE44_WEB_URL}/api/apps/auth${providerPath}/login?app_id=${encodeURIComponent(
      BASE44_APP_ID
    )}&from_url=${encodeURIComponent(redirectUri)}`;
    const providerName = provider === "google" ? "Google" : "Facebook";

    try {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        base44.auth.loginWithProvider(provider, "/");
        return false;
      }
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      if (result.type === "success" && result.url) {
        const token = extractTokenFromUrl(result.url);
        if (token) {
          await signInWithToken(token);
          return true;
        }
        setError(
          `${providerName} sign-in returned without a session. Allow the mobile callback ${redirectUri} in the Base44 app's OAuth redirect settings, then try again.`
        );
        return false;
      } else if (result.type !== "cancel" && result.type !== "dismiss") {
        setError(`${providerName} sign-in did not complete.`);
      } else {
        setError(
          `Sign-in closed before completing. If Base44 showed “Invalid redirect domain”, allow ${redirectUri} in the Base44 app's OAuth redirect settings.`
        );
      }
      return false;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : `${providerName} sign-in failed`;
      const errorMessage = message.toLowerCase().includes("invalid redirect domain")
        ? `Base44 rejected the mobile callback ${redirectUri}. Add it to the app's OAuth redirect allowlist.`
        : message;
      setError(errorMessage);
      return false;
    }
  }, [signInWithToken]);

  const signInWithGoogle = useCallback(
    () => signInWithProvider("google"),
    [signInWithProvider]
  );
  const signInWithFacebook = useCallback(
    () => signInWithProvider("facebook"),
    [signInWithProvider]
  );

  const signOut = useCallback(async () => {
    setLoading(true);
    try {
      await clearAuthToken();
      setUser(null);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        refreshUser,
        signInWithGoogle,
        signInWithFacebook,
        signInWithToken,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
