"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { getMeWithToken } from "@/lib/api";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, tokenExpiry, logout, setAuth, _hasHydrated } =
    useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!_hasHydrated) return;

    const token = searchParams.get("token");

    if (token) {
      // Already authenticated from a prior setAuth call — just clean the URL
      if (isAuthenticated) {
        window.history.replaceState({}, "", window.location.pathname);
        setReady(true);
        return;
      }
      getMeWithToken(token)
        .then((res) => {
          setAuth(token, res.data);
          window.history.replaceState({}, "", window.location.pathname);
          setReady(true);
        })
        .catch(() => {
          router.replace("/login?error=auth_failed");
        });
      return;
    }

    if (isAuthenticated && tokenExpiry && Date.now() > tokenExpiry) {
      logout();
      router.replace("/login?error=session_expired");
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    setReady(true);
  }, [_hasHydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hold render until localStorage has been read
  if (!_hasHydrated) return null;

  // Hold render until the auth check resolves
  if (!ready && !isAuthenticated) return null;

  return <>{children}</>;
}
