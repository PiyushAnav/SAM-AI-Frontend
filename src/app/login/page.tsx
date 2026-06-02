"use client";
import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { getMeWithToken } from "@/lib/api";

const FEATURES = [
  { color: "bg-[var(--brand)]", text: "Joins Google Meet calls autonomously" },
  { color: "bg-[#16A34A]", text: "Auto-creates Jira epics and stories" },
  { color: "bg-[#2563EB]", text: "Remembers every conversation forever" },
  { color: "bg-[#CA8A04]", text: "Runs standups and client check-ins" },
];

const STATS = ["61 tests passing", "W1 complete", "8-week MVP"];

function LoginContent() {
  const { setAuth, isAuthenticated, _hasHydrated } = useAuthStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const errorParam = searchParams.get("error");
  const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

  useEffect(() => {
    if (!_hasHydrated) return;
    if (isAuthenticated && !token && !errorParam) {
      router.replace("/dashboard");
      return;
    }
    if (token) {
      getMeWithToken(token)
        .then((res) => {
          setAuth(token, res.data);
          if (!res.data.onboarding_complete) {
            router.replace("/onboarding/connect-atlassian");
          } else {
            router.replace("/dashboard");
          }
        })
        .catch(() => router.replace("/login?error=auth_failed"));
    }
  }, [_hasHydrated, token, isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Prevent flash of login form while we're about to redirect
  if (_hasHydrated && isAuthenticated && !token && !errorParam) return null;

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        fontFamily: "Inter, sans-serif",
      }}
    >
      {/* LEFT — dark brand panel */}
      <div
        className="login-left"
        style={{
          width: "60%",
          background: "#0A0A0A",
          padding: "48px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Logo row */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span
            style={{
              color: "white",
              fontSize: "20px",
              fontWeight: 900,
              letterSpacing: "-0.5px",
            }}
          >
            SprintVoice
          </span>
          <span
            style={{
              background: "#FFF176",
              color: "#0A0A0A",
              fontSize: "10px",
              fontWeight: 800,
              padding: "2px 8px",
              border: "1.5px solid #0A0A0A",
              borderRadius: "4px",
              letterSpacing: "0.05em",
            }}
          >
            BETA
          </span>
        </div>

        {/* Hero text */}
        <div>
          <h1
            style={{
              color: "white",
              fontSize: "52px",
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: "-1.5px",
              marginBottom: "20px",
            }}
          >
            Your AI
            <br />
            Project
            <br />
            Manager.
            <br />
            <span style={{ color: "var(--brand)" }}>Always on.</span>
          </h1>
          <p
            style={{
              color: "#6B7280",
              fontSize: "16px",
              lineHeight: 1.7,
              maxWidth: "360px",
              marginBottom: "36px",
            }}
          >
            Joins your calls. Creates Jira tickets.
            <br />
            Remembers everything. So your team
            <br />
            can focus on building.
          </p>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "14px" }}
          >
            {FEATURES.map((f) => (
              <div
                key={f.text}
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <div
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "2px",
                    flexShrink: 0,
                  }}
                  className={f.color}
                />
                <span
                  style={{
                    color: "#D1D5DB",
                    fontSize: "15px",
                    fontWeight: 500,
                  }}
                >
                  {f.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom stats */}
        <div>
          <p
            style={{ color: "#4B5563", fontSize: "12px", marginBottom: "12px" }}
          >
            Built by AnavClouds Software Solutions
          </p>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {STATS.map((s) => (
              <span
                key={s}
                style={{
                  background: "transparent",
                  color: "#6B7280",
                  fontSize: "11px",
                  fontWeight: 600,
                  padding: "4px 10px",
                  border: "1px solid #374151",
                  borderRadius: "4px",
                }}
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT — login panel */}
      <div
        className="login-right"
        style={{
          width: "40%",
          background: "#FAFAF8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px",
          borderLeft: "2px solid var(--line-orange)",
        }}
      >
        <div style={{ width: "100%", maxWidth: "320px" }}>
          <div style={{ marginBottom: "32px" }}>
            <h2
              style={{
                fontSize: "24px",
                fontWeight: 800,
                color: "#0A0A0A",
                marginBottom: "6px",
              }}
            >
              Welcome back
            </h2>
            <p style={{ fontSize: "14px", color: "#6B7280" }}>
              Sign in to your workspace
            </p>
          </div>

          <div
            style={{
              height: "1px",
              background: "#E5E7EB",
              marginBottom: "24px",
            }}
          />

          {errorParam === "session_expired" ? (
            <div
              style={{
                marginBottom: "16px",
                padding: "12px 14px",
                background: "#FFF9C4",
                color: "#5D4037",
                border: "var(--border)",
                borderRadius: "6px",
                boxShadow: "var(--shadow)",
                fontSize: "13px",
              }}
            >
              Your session expired. Please sign in again.
            </div>
          ) : errorParam ? (
            <div
              style={{
                marginBottom: "16px",
                padding: "12px 14px",
                background: "#FEF2F2",
                color: "#991B1B",
                border: "var(--border)",
                borderRadius: "6px",
                boxShadow: "var(--shadow)",
                fontSize: "13px",
              }}
            >
              Authentication failed. Please try again.
            </div>
          ) : null}

          {token ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                color: "#6B7280",
                fontSize: "14px",
              }}
            >
              <div
                style={{
                  width: "16px",
                  height: "16px",
                  border: "2px solid var(--brand)",
                  borderTopColor: "transparent",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }}
              />
              Signing you in...
            </div>
          ) : (
            <>
              <a
                href={`${BASE}/api/v1/auth/google`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  width: "100%",
                  padding: "12px 16px",
                  background: "white",
                  color: "#0A0A0A",
                  border: "var(--border)",
                  borderRadius: "6px",
                  boxShadow: "var(--shadow)",
                  fontWeight: 700,
                  fontSize: "14px",
                  textDecoration: "none",
                  cursor: "pointer",
                  transition: "transform 0.1s, box-shadow 0.1s",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.transform =
                    "translate(1px,1px)";
                  (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                    "2px 2px 0 var(--line-orange)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.transform =
                    "translate(0,0)";
                  (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                    "3px 3px 0 var(--line-orange)";
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 18 18"
                  aria-hidden="true"
                >
                  <path
                    fill="#4285F4"
                    d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18z"
                  />
                  <path
                    fill="#34A853"
                    d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.18-2.54H1.83v2.07A8 8 0 0 0 8.98 17z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M4.5 10.52a4.8 4.8 0 0 1 0-3.04V5.41H1.83a8 8 0 0 0 0 7.18l2.67-2.07z"
                  />
                  <path
                    fill="#EA4335"
                    d="M8.98 4.18c1.17 0 2.23.4 3.06 1.2l2.3-2.3A8 8 0 0 0 1.83 5.4L4.5 7.49a4.77 4.77 0 0 1 4.48-3.31z"
                  />
                </svg>
                Continue with Google
              </a>

              <p
                style={{
                  marginTop: "12px",
                  fontSize: "12px",
                  color: "#9CA3AF",
                  textAlign: "center",
                }}
              >
                No password needed. Google OAuth only.
              </p>

              <p
                style={{
                  marginTop: "32px",
                  fontSize: "11px",
                  color: "#D1D5DB",
                  textAlign: "center",
                  lineHeight: 1.6,
                }}
              >
                By continuing you grant access to Calendar,
                <br />
                Gmail and Google Meet on your behalf.
              </p>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .login-left { display: none !important; }
          .login-right { width: 100% !important; border-left: none !important; }
        }
      `}</style>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}
