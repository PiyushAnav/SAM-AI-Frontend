"use client";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getApprovals, api } from "@/lib/api";
import { Calendar, Video, CheckCircle, Clock, AlertCircle, User, FileText, Check, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { clsx } from "clsx";

const BackButton = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  return (
    <button
      onClick={() => router.push(`/dashboard/engagements/${id}`)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        background: "none",
        border: "none",
        cursor: "pointer",
        color: "#6B7280",
        fontSize: "13px",
        fontWeight: 600,
        marginBottom: "16px",
        padding: "0",
        transition: "color 0.1s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--brand)")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "#6B7280")}
    >
      ← Back to engagement
    </button>
  );
};

interface MeetingCardProps {
  call: any;
  approvals: any[];
}

const MeetingCard = ({ call, approvals }: MeetingCardProps) => {
  // Find matching DEV_QA_COMPLETED approval item for MOM data
  const momApproval = approvals?.find(
    (a) =>
      a.item_type === "DEV_QA_COMPLETED" &&
      (String(a.payload_json?.session_id) === String(call.id) || !a.payload_json?.session_id)
  );

  const p = momApproval?.payload_json || {};
  const [activeTab, setActiveTab] = useState<"summary" | "mom" | "email">("mom");
  const [expanded, setExpanded] = useState(true);

  // Status mapping
  let badgeText = "⏰ Scheduled";
  let badgeColorClass = "bg-gray-100 text-gray-700 border-gray-200";
  
  if (call.status === "REQUESTED") {
    badgeText = "📋 Call Requested";
    badgeColorClass = "bg-amber-100 text-amber-700 border-amber-300";
  } else if (call.status === "BOT_JOINING") {
    badgeText = "⟳ Bot Joining...";
    badgeColorClass = "bg-amber-100 text-amber-700 border-amber-300";
  } else if (call.status === "IN_PROGRESS") {
    badgeText = "🔴 Live in Call";
    badgeColorClass = "bg-red-100 text-red-700 border-red-300";
  } else if (call.status === "COMPLETED") {
    badgeText = "✓ Completed";
    badgeColorClass = "bg-green-100 text-green-700 border-green-300";
  } else if (call.status === "FAILED") {
    badgeText = "❌ Failed";
    badgeColorClass = "bg-rose-100 text-rose-700 border-rose-300";
  }

  const scheduledTime = call.status === "REQUESTED"
    ? "Pending PM approval"
    : call.scheduled_at 
      ? new Date(call.scheduled_at).toLocaleString() 
      : "Not scheduled";

  return (
    <div
      style={{
        border: "2px solid #0A0A0A",
        borderRadius: "8px",
        overflow: "hidden",
        boxShadow: "3px 3px 0 #0A0A0A",
        marginBottom: "16px",
        background: "white",
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: "12px 16px",
          background: call.status === "IN_PROGRESS" ? "#FEF2F2" : "#FAFAF9",
          borderBottom: expanded && call.status === "COMPLETED" && momApproval ? "2px solid #0A0A0A" : "none",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          cursor: "pointer",
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <span style={{ fontSize: "20px" }}>
          {call.call_type === "DEV_QA" ? "💬" : "📅"}
        </span>
        <div style={{ flex: 1 }}>
          <p
            style={{
              fontSize: "14px",
              fontWeight: 800,
              color: "#0A0A0A",
              margin: 0,
            }}
          >
            {call.call_type === "DEV_QA" ? "Dev Q&A Call" : `${call.call_type.replace(/_/g, " ")} Call`}
          </p>
          <p style={{ fontSize: "11px", color: "#6B7280", margin: "2px 0 0" }}>
            Scheduled for {scheduledTime}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={clsx(
              "text-xs px-2.5 py-0.5 rounded-full font-semibold border",
              badgeColorClass
            )}
          >
            {badgeText}
          </span>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {expanded && (
        <div style={{ padding: "16px" }}>
          {/* Quick Actions */}
          {(call.status === "REQUESTED") && (
            <div style={{
              padding: "12px 14px",
              background: "#FEF3C7",
              border: "1.5px solid #D97706",
              borderRadius: "6px",
              marginBottom: "12px",
            }}>
              <p style={{ fontSize: "13px", fontWeight: 700, color: "#92400E", margin: "0 0 4px" }}>
                ⏳ Awaiting PM approval
              </p>
              <p style={{ fontSize: "12px", color: "#78350F", margin: 0 }}>
                The bot has proposed this Dev Q&amp;A call. Go to the Approvals section to review and confirm the time slot.
              </p>
            </div>
          )}
          {(call.status === "SCHEDULED" || call.status === "BOT_JOINING" || call.status === "IN_PROGRESS") && (
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: momApproval ? "16px" : "0" }}>
              {call.meet_url && (
                <a
                  href={call.meet_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#166534",
                    background: "#DCFCE7",
                    border: "2px solid #166534",
                    borderRadius: "5px",
                    padding: "7px 14px",
                    boxShadow: "2px 2px 0 #166534",
                    textDecoration: "none",
                  }}
                >
                  Join Meeting URL →
                </a>
              )}
            </div>
          )}

          {/* MOM Section for Completed Meetings */}
          {call.status === "COMPLETED" && momApproval ? (
            <div>
              {/* Tab Selector */}
              <div
                style={{
                  display: "flex",
                  borderBottom: "2px solid #E5E7EB",
                  background: "#F9FAFB",
                  borderRadius: "6px 6px 0 0",
                  marginBottom: "12px",
                }}
              >
                {(["mom", "summary", "email"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    style={{
                      padding: "8px 16px",
                      fontSize: "12px",
                      fontWeight: 600,
                      background: activeTab === tab ? "white" : "transparent",
                      border: "none",
                      borderBottom:
                        activeTab === tab
                          ? "2px solid var(--brand)"
                          : "2px solid transparent",
                      cursor: "pointer",
                      color: activeTab === tab ? "var(--brand)" : "#6B7280",
                    }}
                  >
                    {tab === "mom"
                      ? "📝 Minutes of Meeting"
                      : tab === "summary"
                        ? "🧠 Call Summary"
                        : "✉ Client Email Draft"}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div style={{ background: "#FAFAF9", padding: "14px", borderRadius: "6px", border: "1px solid #E5E7EB" }}>
                {activeTab === "mom" && (
                  <div>
                    <h4 style={{ fontSize: "12px", fontWeight: 700, color: "#1F2937", marginBottom: "8px" }}>
                      Meeting Notes & Action Items
                    </h4>
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        fontFamily: "inherit",
                        fontSize: "13px",
                        lineHeight: 1.7,
                        color: "#374151",
                        margin: 0,
                      }}
                    >
                      {p.mom || "No notes available."}
                    </pre>
                  </div>
                )}

                {activeTab === "summary" && (
                  <div>
                    <h4 style={{ fontSize: "12px", fontWeight: 700, color: "#1F2937", marginBottom: "8px" }}>
                      Rolling Context Summary
                    </h4>
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        fontFamily: "inherit",
                        fontSize: "13px",
                        lineHeight: 1.7,
                        color: "#374151",
                        margin: 0,
                      }}
                    >
                      {p.call_summary || p.summary || "No call summary available."}
                    </pre>
                    
                    {p.answered_count !== undefined && (
                      <div style={{ marginTop: "12px", fontSize: "12px", color: "#4B5563" }}>
                        <span style={{ fontWeight: 700 }}>Resolved Questions:</span> {p.answered_count}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "email" && (
                  <div>
                    <h4 style={{ fontSize: "12px", fontWeight: 700, color: "#1F2937", marginBottom: "8px" }}>
                      Draft Email
                    </h4>
                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        fontFamily: "inherit",
                        fontSize: "13px",
                        lineHeight: 1.7,
                        color: "#374151",
                        margin: 0,
                      }}
                    >
                      {p.client_email_draft || "No draft email needed or generated."}
                    </pre>

                    {p.escalated_questions?.length > 0 && (
                      <div
                        style={{
                          marginTop: "12px",
                          padding: "10px 12px",
                          background: "#FEF3C7",
                          border: "1.5px solid #D97706",
                          borderRadius: "6px",
                        }}
                      >
                        <p style={{ fontSize: "11px", fontWeight: 700, color: "#92400E", margin: "0 0 6px" }}>
                          Escalated questions:
                        </p>
                        {p.escalated_questions.map((q: string, i: number) => (
                          <p key={i} style={{ fontSize: "11px", color: "#78350F", margin: "3px 0" }}>
                            {i + 1}. {q}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : call.status === "COMPLETED" ? (
            <div style={{ fontSize: "13px", color: "#6B7280", fontStyle: "italic", textAlign: "center", padding: "10px" }}>
              Meeting completed. Minutes of Meeting (MOM) are processing or not generated yet.
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default function MeetingsPage() {
  const { id } = useParams<{ id: string }>();

  // Fetch calls
  const { data: calls = [], isLoading: callsLoading } = useQuery({
    queryKey: ["calls", id],
    queryFn: () => api.get(`/engagements/${id}/calls`).then((r) => r.data),
    staleTime: 15_000,
  });

  // Fetch approvals to lookup completed MOM payloads
  const { data: approvals = [], isLoading: approvalsLoading } = useQuery({
    queryKey: ["approvals", id],
    queryFn: () => getApprovals(id).then((r) => r.data),
    staleTime: 30_000,
  });

  if (callsLoading || approvalsLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <BackButton />
        <div className="h-8 bg-gray-200 rounded-lg w-48 mb-6" />
        <div className="h-24 bg-gray-200 rounded-xl" />
        <div className="h-24 bg-gray-200 rounded-xl" />
      </div>
    );
  }

  // Filter out cancelled calls
  const activeCalls = calls.filter((c: any) => c.status !== "CANCELLED");

  return (
    <div>
      <BackButton />

      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
        <h3
          style={{
            fontSize: "18px",
            fontWeight: 800,
            color: "#0A0A0A",
            margin: 0,
          }}
        >
          Meetings &amp; Discussion
        </h3>
        {activeCalls.length > 0 && (
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              background: "var(--brand)",
              color: "white",
              padding: "2px 8px",
              borderRadius: "12px",
            }}
          >
            {activeCalls.length} total
          </span>
        )}
      </div>

      {activeCalls.length === 0 ? (
        <div
          style={{
            padding: "40px",
            textAlign: "center",
            border: "2px dashed #D1D5DB",
            borderRadius: "8px",
            background: "white",
          }}
        >
          <Calendar
            size={36}
            style={{
              color: "#9CA3AF",
              marginBottom: "12px",
              display: "inline-block",
              opacity: 0.5,
            }}
          />
          <p style={{ fontSize: "14px", fontWeight: 700, color: "#4B5563" }}>
            No meetings scheduled yet
          </p>
          <p style={{ fontSize: "12px", color: "#9CA3AF", marginTop: "4px" }}>
            Once a call (like Dev Q&amp;A) is scheduled or completed, it will appear here along with its summary and minutes of meeting (MOM).
          </p>
        </div>
      ) : (
        <div>
          {/* Sort active calls with live/scheduled ones first, then completed ones */}
          {activeCalls
            .sort((a: any, b: any) => {
              const score = (status: string) => {
                if (status === "IN_PROGRESS") return 5;
                if (status === "BOT_JOINING") return 4;
                if (status === "REQUESTED") return 3;
                if (status === "SCHEDULED") return 2;
                return 1;
              };
              return score(b.status) - score(a.status);
            })
            .map((call: any) => (
              <MeetingCard key={call.id} call={call} approvals={approvals} />
            ))}
        </div>
      )}
    </div>
  );
}
