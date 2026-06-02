"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function SessionWarning() {
  const { tokenExpiry, logout, isAuthenticated } = useAuthStore();
  const [showWarning, setShowWarning] = useState(false);
  const [minutesLeft, setMinutesLeft] = useState(30);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated || !tokenExpiry) return;

    const checkExpiry = () => {
      const now = Date.now();
      const timeLeft = tokenExpiry - now;
      const minutesRemaining = Math.floor(timeLeft / 1000 / 60);

      if (timeLeft <= 30 * 60 * 1000 && timeLeft > 0) {
        setMinutesLeft(minutesRemaining);
        setShowWarning(true);
      }

      if (timeLeft <= 0) {
        logout();
        router.replace("/login?error=session_expired");
      }
    };

    checkExpiry();
    const interval = setInterval(checkExpiry, 60 * 1000);
    return () => clearInterval(interval);
  }, [isAuthenticated, tokenExpiry, logout, router]);

  if (!showWarning) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        zIndex: 9999,
        background: "white",
        border: "var(--border)",
        borderRadius: "8px",
        boxShadow: "4px 4px 0 var(--line-orange)",
        padding: "16px 20px",
        maxWidth: "320px",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
        <span style={{ fontSize: "20px" }}>⏰</span>
        <div style={{ flex: 1 }}>
          <p
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#0A0A0A",
              margin: "0 0 4px",
            }}
          >
            Session expiring soon
          </p>
          <p
            style={{
              fontSize: "12px",
              color: "#6B7280",
              margin: "0 0 12px",
              lineHeight: 1.5,
            }}
          >
            Your session expires in{" "}
            <strong>
              {minutesLeft} minute{minutesLeft !== 1 ? "s" : ""}
            </strong>
            . You will be redirected to login.
          </p>
          <div style={{ display: "flex", gap: "8px" }}>
            <a
              href={`${BASE}/api/v1/auth/google`}
              style={{
                fontSize: "12px",
                fontWeight: 700,
                padding: "6px 12px",
                background: "var(--brand)",
                color: "white",
                border: "1.5px solid var(--line-orange)",
                borderRadius: "5px",
                boxShadow: "2px 2px 0 var(--line-orange)",
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              Stay logged in
            </a>
            <button
              onClick={() => setShowWarning(false)}
              style={{
                fontSize: "12px",
                fontWeight: 600,
                padding: "6px 12px",
                background: "transparent",
                color: "#6B7280",
                border: "1.5px solid #D1D5DB",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
        <button
          onClick={() => setShowWarning(false)}
          style={{
            background: "none",
            border: "none",
            fontSize: "16px",
            cursor: "pointer",
            color: "#9CA3AF",
            padding: "0",
            lineHeight: 1,
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
