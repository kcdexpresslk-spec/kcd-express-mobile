import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useAuth as useClerkAuth, useSSO, useUser as useClerkUser } from "@clerk/expo";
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
  const { isLoaded: clerkLoaded, isSignedIn: clerkSignedIn, signOut: clerkSignOut } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const { startSSOFlow } = useSSO();

  const [base44User, setBase44User] = useState<User | null>(null);
  const [base44Loading, setBase44Loading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    setBase44Loading(true);
    setError(null);
    try {
      const savedToken = await loadSavedAuthToken();
      if (!savedToken) {
        setBase44User(null);
        return;
      }
      const me = await base44.auth.me();
      setBase44User(me);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to verify session";
      await clearAuthToken();
      setBase44User(null);
      setError(message);
    } finally {
      setBase44Loading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const mappedClerkUser = useMemo<User | null>(() => {
    if (!clerkSignedIn || !clerkUser) return null;
    const email =
      clerkUser.primaryEmailAddress?.emailAddress ||
      clerkUser.emailAddresses?.[0]?.emailAddress ||
      "";
    const fullName =
      clerkUser.fullName ||
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      email.split("@")[0] ||
      "KCD Shopper";
    return {
      id: clerkUser.id,
      email,
      full_name: fullName,
      role: "user",
    } as User;
  }, [clerkSignedIn, clerkUser]);

  const user = base44User ?? mappedClerkUser;
  const loading = base44Loading && !clerkLoaded;

  const signInWithToken = useCallback(async (token: string) => {
    setBase44Loading(true);
    setError(null);
    try {
      await saveAuthToken(token.trim());
      const me = await base44.auth.me();
      setBase44User(me);
    } catch (err: unknown) {
      await clearAuthToken();
      setBase44User(null);
      const message = err instanceof Error ? err.message : "Invalid authentication token";
      setError(message);
      throw err;
    } finally {
      setBase44Loading(false);
    }
  }, []);

  const signInWithProvider = useCallback(
    async (provider: SocialAuthProvider): Promise<boolean> => {
      setError(null);
      const redirectUri = Linking.createURL("auth");
      const strategy = provider === "google" ? "oauth_google" : "oauth_facebook";
      const providerName = provider === "google" ? "Google" : "Facebook";

      // 1. Try Clerk SSO first (since ClerkProvider is active in _layout.tsx)
      try {
        const ssoResult = await startSSOFlow({
          strategy,
          redirectUrl: redirectUri,
        });
        if (ssoResult.createdSessionId && ssoResult.setActive) {
          await ssoResult.setActive({ session: ssoResult.createdSessionId });
          return true;
        }
      } catch {
        // Fall through to Base44 OAuth if Clerk SSO isn't enabled for this provider
      }

      // 2. Fallback to Base44 OAuth
      const providerPath = provider === "google" ? "" : `/${provider}`;
      const authUrl = `${BASE44_WEB_URL}/api/apps/auth${providerPath}/login?app_id=${encodeURIComponent(
        BASE44_APP_ID
      )}&from_url=${encodeURIComponent(redirectUri)}`;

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
            `${providerName} sign-in returned without a session. Allow ${redirectUri} in your OAuth redirect settings.`
          );
          return false;
        } else if (result.type !== "cancel" && result.type !== "dismiss") {
          setError(`${providerName} sign-in did not complete.`);
        }
        return false;
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : `${providerName} sign-in failed`;
        const errorMessage = message.toLowerCase().includes("invalid redirect domain")
          ? `OAuth rejected the mobile callback ${redirectUri}. Add it to the OAuth redirect allowlist.`
          : message;
        setError(errorMessage);
        return false;
      }
    },
    [signInWithToken, startSSOFlow]
  );

  const signInWithGoogle = useCallback(
    () => signInWithProvider("google"),
    [signInWithProvider]
  );
  const signInWithFacebook = useCallback(
    () => signInWithProvider("facebook"),
    [signInWithProvider]
  );

  const signOut = useCallback(async () => {
    setBase44Loading(true);
    try {
      await clearAuthToken();
      setBase44User(null);
      if (clerkSignedIn) {
        await clerkSignOut();
      }
      setError(null);
    } finally {
      setBase44Loading(false);
    }
  }, [clerkSignOut, clerkSignedIn]);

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
