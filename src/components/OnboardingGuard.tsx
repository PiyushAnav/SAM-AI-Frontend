"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const { user, _hasHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (user && !user.onboarding_complete) {
      router.replace("/onboarding/connect-atlassian");
    }
  }, [_hasHydrated, user, router]);

  if (!_hasHydrated) return null;
  if (user && !user.onboarding_complete) return null;
  return <>{children}</>;
}
