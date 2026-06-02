"use client";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { AuthGuard } from "@/components/AuthGuard";
import { OnboardingGuard } from "@/components/OnboardingGuard";
import { Navbar } from "@/components/layout/Navbar";
import { SessionWarning } from "@/components/SessionWarning";

function DashboardContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAnalysisPage = pathname?.endsWith("/analysis");

  return (
    <AuthGuard>
      <OnboardingGuard>
        <div className={`min-h-screen bg-gray-50 ${isAnalysisPage ? "analysis-theme" : ""}`}>
          <Navbar />
          <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
          <SessionWarning />
        </div>
      </OnboardingGuard>
    </AuthGuard>
  );
}


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div
            style={{
              width: "20px",
              height: "20px",
              border: "2px solid var(--brand)",
              borderTopColor: "transparent",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      }
    >
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}
