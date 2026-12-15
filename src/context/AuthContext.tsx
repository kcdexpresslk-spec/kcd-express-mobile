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
  signInWithToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractTokenFromUrl(url: string): string | null {
  const parsed = Linking.parse(url);
  const queryToken =
    (parsed.queryParams?.access_token as string | undefined) ||
    (parsed.queryParams?.token as string | undefined);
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

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setError(null);
    const redirectUri = Linking.createURL("auth");

    // Matches Base44 SDK's loginWithProvider('google', fromUrl) endpoint:
    // `${appBaseUrl}/api/apps/auth/login?app_id=${appId}&from_url=${encodeURIComponent(fromUrl)}`
    const authUrl = `${BASE44_WEB_URL}/api/apps/auth/login?app_id=${encodeURIComponent(
      BASE44_APP_ID
    )}&from_url=${encodeURIComponent(redirectUri)}`;

    try {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = `${BASE44_WEB_URL}/api/apps/auth/login?app_id=${encodeURIComponent(
          BASE44_APP_ID
        )}&from_url=${encodeURIComponent(window.location.href)}`;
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
          `Signed in via browser, but no token parameter was returned to ${redirectUri}. Check Base44 OAuth redirect configuration or open ${BASE44_WEB_URL}.`
        );
        return false;
      } else if (result.type !== "cancel" && result.type !== "dismiss") {
        setError("Google sign-in did not complete.");
      }
      return false;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Google sign-in failed";
      setError(message);
      return false;
    }
  }, [signInWithToken]);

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
