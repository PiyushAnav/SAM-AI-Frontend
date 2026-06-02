"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listApprovals, resolveApproval } from "@/lib/api";
import type { ApprovalItem, ApprovalItemType } from "@/types";
import { CheckCircle, XCircle, RefreshCw, Clock, Bot } from "lucide-react";
import { clsx } from "clsx";

const TYPE_STYLES: Record<ApprovalItemType, string> = {
  REQUIREMENTS_SUMMARY: "bg-purple-100 text-purple-700",
  JIRA_BATCH: "bg-blue-100 text-blue-700",
  DEV_QUESTION: "bg-teal-100 text-teal-700",
  CLIENT_UPDATE: "bg-green-100 text-green-700",
  LOW_CONF_ANSWER: "bg-amber-100 text-amber-700",
  SCOPE_CHANGE: "bg-orange-100 text-orange-700",
  DEV_SUGGESTION: "bg-indigo-100 text-indigo-700",
};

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

function SlaCountdown({ seconds }: { seconds: number }) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const isUrgent = seconds < 1800;
  const isVeryUrgent = seconds < 600;

  const deadline = new Date(Date.now() + seconds * 1000);
  const deadlineStr = deadline.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div style={{ textAlign: "right" }}>
      <span
        style={{
          display: "flex",
          alignItems: "center",
          gap: "4px",
          fontSize: "12px",
          fontWeight: 600,
          color: isVeryUrgent ? "#DC2626" : isUrgent ? "#D97706" : "#6B7280",
        }}
      >
        <Clock size={11} />
        {h > 0 ? `${h}h ${m}m` : `${m}m`} remaining
      </span>
      <span style={{ fontSize: "10px", color: "#9CA3AF" }}>
        Expires at {deadlineStr}
      </span>
    </div>
  );
}

function ApprovalCard({ item }: { item: ApprovalItem }) {
  const [loading, setLoading] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const qc = useQueryClient();

  const act = async (action: "approve" | "reject" | "retry", note?: string) => {
    setLoading(action);
    try {
      await resolveApproval(item.id, action, note);
      qc.invalidateQueries({ queryKey: ["approvals"] });
    } finally {
      setLoading(null);
      setShowReject(false);
    }
  };

  const preview = (() => {
    const p = item.payload_json as Record<string, unknown>;
    if (item.item_type === "REQUIREMENTS_SUMMARY") {
      const da = p.doc_analysis as Record<string, unknown> | undefined;
      const goals = da?.goals as string[] | undefined;
      const projectName = da?.project_name as string | undefined;
      if (projectName && projectName !== "Unknown") {
        return `Project: ${projectName}`;
      }
      if (goals?.length) {
        return `${goals.length} goals extracted · ${((da?.open_questions as string[]) || []).length} open questions`;
      }
      return "Requirements summary ready for review — click Approve to proceed to Jira setup";
    }
    if (item.item_type === "DEV_SUGGESTION") {
      const devs = p.suggested_devs as unknown[];
      return `${devs?.length ?? 0} developer(s) suggested for this engagement`;
    }
    return "Review this item before proceeding";
  })();

  return (
    <div
      style={{
        background: "white",
        border: "var(--border)",
        borderRadius: "8px",
        padding: "16px 20px",
        boxShadow: "var(--shadow)",
        marginBottom: "12px",
      }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={clsx(
              "text-xs px-2.5 py-1 rounded-full font-medium",
              TYPE_STYLES[item.item_type],
            )}
          >
            {item.item_type.replace(/_/g, " ")}
          </span>
          {item.confidence != null && (
            <span className="text-xs text-gray-400">
              {Math.round(item.confidence * 100)}% confidence
            </span>
          )}
        </div>
        <SlaCountdown seconds={item.sla_remaining_seconds} />
      </div>

      <p className="text-sm text-gray-600 mb-4 leading-relaxed">{preview}</p>

      {item.confidence != null && (
        <div className="mb-4">
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--brand)] rounded-full transition-all"
              style={{ width: `${Math.round(item.confidence * 100)}%` }}
            />
          </div>
        </div>
      )}

      {showReject ? (
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection..."
            style={{
              width: "100%",
              border: "var(--border)",
              borderRadius: "6px",
              padding: "8px 12px",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <div className="flex gap-2">
            <button
              onClick={() => act("reject", rejectReason)}
              disabled={!!loading}
              style={{
                flex: 1,
                fontSize: "12px",
                fontWeight: 700,
                padding: "8px 14px",
                background: "#EF4444",
                color: "white",
                border: "2px solid #0A0A0A",
                borderRadius: "5px",
                boxShadow: "2px 2px 0 #0A0A0A",
                cursor: "pointer",
              }}
            >
              Confirm reject
            </button>
            <button
              onClick={() => setShowReject(false)}
              style={{
                padding: "8px 16px",
                fontSize: "12px",
                color: "#6B7280",
                background: "none",
                border: "none",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2.5">
          <button
            onClick={() => act("approve")}
            disabled={!!loading}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "#22C55E",
              color: "white",
              padding: "6px 14px",
              border: "2px solid #0A0A0A",
              borderRadius: "5px",
              boxShadow: "2px 2px 0 #0A0A0A",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            {loading === "approve" ? (
              <RefreshCw size={13} className="animate-spin" />
            ) : (
              <CheckCircle size={13} />
            )}
            Approve
          </button>
          <button
            onClick={() => setShowReject(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "white",
              color: "#EF4444",
              padding: "6px 14px",
              border: "2px solid #EF4444",
              borderRadius: "5px",
              boxShadow: "2px 2px 0 #EF4444",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            <XCircle size={13} /> Reject
          </button>
          <button
            onClick={() => act("retry")}
            disabled={!!loading}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "white",
              color: "#6B7280",
              padding: "6px 14px",
              border: "2px solid #D1D5DB",
              borderRadius: "5px",
              boxShadow: "2px 2px 0 #D1D5DB",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}
    </div>
  );
}

export default function ApprovalsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: items, isLoading } = useQuery({
    queryKey: ["approvals", id],
    queryFn: () => listApprovals(id).then((r) => r.data),
    refetchInterval: 10_000,
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-20 bg-gray-100 rounded-xl" />
        <div className="h-20 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  const pendingItems = items?.filter((i) => i.status === "PENDING") ?? [];

  return (
    <div className="flex flex-col gap-5">
      <BackButton />
      <div
        style={{
          border: "var(--border)",
          borderRadius: "8px",
          padding: "14px 18px",
          marginBottom: "16px",
          background: "white",
          boxShadow: "var(--shadow)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "4px",
          }}
        >
          <Bot size={16} color="var(--brand)" />
          <h3
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: "#0A0A0A",
              margin: 0,
            }}
          >
            Approvals Queue
          </h3>
        </div>
        <p
          style={{
            fontSize: "12px",
            color: "#6B7280",
            margin: 0,
            lineHeight: 1.6,
          }}
        >
          Review and approve actions drafted by the AI agent before they are
          committed to Jira or sent to the client.
        </p>
      </div>

      {!pendingItems.length ? (
        <div className="text-center py-20 text-gray-400 bg-white rounded-xl border border-gray-100">
          <CheckCircle
            size={40}
            className="mx-auto mb-3 text-green-500 opacity-60 animate-bounce"
          />
          <p className="font-medium text-gray-600">All caught up!</p>
          <p className="text-sm mt-1">
            No pending items require your approval.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {pendingItems.map((item) => (
            <ApprovalCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
