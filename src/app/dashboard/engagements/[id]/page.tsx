"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter, usePathname } from "next/navigation";
import { getEngagement, scheduleDevQACall, getApprovals } from "@/lib/api";
import type { EngagementStatus, ApprovalItem } from "@/types";
import { ArrowLeft, FileText, Brain } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

const STATUS_STYLES: Record<EngagementStatus, string> = {
  AWAITING_DOC_UPLOAD: "bg-yellow-100 text-yellow-700",
  DOC_ANALYSED: "bg-blue-100 text-blue-700",
  DOC_APPROVED: "bg-emerald-100 text-emerald-700",
  AWAITING_KICKOFF: "bg-indigo-100 text-indigo-700",
  DEVS_CONFIRMED: "bg-purple-100 text-purple-700",
  DISCUSSION_SCHEDULED: "bg-indigo-100 text-indigo-700",
  KICKOFF_SCHEDULED: "bg-violet-100 text-violet-700",
  KICKOFF_COMPLETE: "bg-teal-100 text-teal-700",
  JIRA_READY: "bg-cyan-100 text-cyan-700",
  ACTIVE: "bg-green-100 text-green-700",
  COMPLETE: "bg-gray-100 text-gray-500",
};

export default function EngagementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const [showDevQAModal, setShowDevQAModal] = useState(false);
  const [qaDateTime, setQaDateTime] = useState("");
  const [qaDuration, setQaDuration] = useState(30);
  const [schedulingQA, setSchedulingQA] = useState(false);

  const { data: engagement, isLoading } = useQuery({
    queryKey: ["engagement", id],
    queryFn: () => getEngagement(id).then((r) => r.data),
  });

  const { data: approvals = [] } = useQuery<ApprovalItem[]>({
    queryKey: ["approvals", id],
    queryFn: () => getApprovals(id).then((r) => r.data),
    staleTime: 30_000,
  });

  const pendingCount = approvals.filter((a) => a.status === "PENDING").length;

  const scheduleDevQA = async () => {
    setSchedulingQA(true);
    try {
      const res = await scheduleDevQACall(id, {
        scheduled_time: new Date(qaDateTime).toISOString(),
        duration_minutes: qaDuration,
      });
      setShowDevQAModal(false);
      alert(`Calendar event created! Meet link: ${res.data.meet_url}`);
      queryClient.invalidateQueries({ queryKey: ["engagement", id] });
    } catch {
      alert(
        "Failed to create calendar event. Check your Google Calendar connection.",
      );
    } finally {
      setSchedulingQA(false);
    }
  };

  const tabs: { label: string; href: string; badge?: number | null }[] = [
    { label: "Documents", href: `/dashboard/engagements/${id}/upload` },
    { label: "Analysis", href: `/dashboard/engagements/${id}/analysis` },
    {
      label: "Approvals",
      href: `/dashboard/engagements/${id}/approvals`,
      badge: pendingCount > 0 ? pendingCount : null,
    },
    { label: "Team", href: `/dashboard/engagements/${id}/team` },
    { label: "Memory", href: `/dashboard/engagements/${id}/memory` },
    { label: "Overview", href: `/dashboard/engagements/${id}/overview` },
  ];

  if (isLoading)
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-20 bg-gray-100 rounded-xl" />
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 bg-gray-100 rounded-lg w-24" />
          ))}
        </div>
        <div className="h-64 bg-gray-100 rounded-xl" />
      </div>
    );

  if (!engagement)
    return <p className="text-gray-400">Engagement not found.</p>;

  return (
    <div>
      <button
        onClick={() => router.push("/dashboard")}
        className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 mb-5 transition-colors"
      >
        <ArrowLeft size={15} /> All engagements
      </button>

      {/* Info strip */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-6">
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Client</p>
          <p className="font-medium text-gray-900">{engagement.client_name}</p>
        </div>
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Type</p>
          <p className="font-medium text-gray-900">
            {engagement.engagement_type}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Status</p>
          <span
            className={clsx(
              "text-xs px-2 py-0.5 rounded-full font-medium",
              STATUS_STYLES[engagement.status],
            )}
          >
            {engagement.status.replace(/_/g, " ")}
          </span>
        </div>
        <div>
          <p className="text-xs text-gray-400 mb-0.5">Created</p>
          <p className="font-medium text-gray-900">
            {new Date(engagement.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      {engagement.status === "DOC_APPROVED" && (
        <div
          style={{
            border: "2px solid var(--brand)",
            borderRadius: "8px",
            padding: "14px 18px",
            marginBottom: "16px",
            background: "#FFF0E6",
            boxShadow: "3px 3px 0 var(--brand)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: "var(--brand-dark)",
                margin: "0 0 4px",
              }}
            >
              ✓ Requirements approved — schedule Dev Q&amp;A
            </p>
            <p
              style={{
                fontSize: "12px",
                color: "var(--brand)",
                margin: 0,
              }}
            >
              Set up a quick internal Q&amp;A call with the dev team before the
              client kickoff. A Google Calendar event will be created
              automatically.
            </p>
          </div>
          <button
            onClick={() => setShowDevQAModal(true)}
            style={{
              background: "var(--brand)",
              color: "white",
              border: "2px solid var(--brand-dark)",
              borderRadius: "6px",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: 700,
              boxShadow: "2px 2px 0 var(--brand-dark)",
              cursor: "pointer",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            Schedule Q&amp;A →
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-xl p-1 w-fit">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            className={clsx(
              "px-4 py-2 text-sm rounded-lg font-medium transition-colors inline-flex items-center",
              pathname === tab.href ||
                (tab.label === "Documents" &&
                  pathname === `/dashboard/engagements/${id}`)
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700",
            )}
          >
            {tab.label}
            {tab.badge ? (
              <span
                style={{
                  marginLeft: "6px",
                  fontSize: "10px",
                  fontWeight: 700,
                  background: "#DC2626",
                  color: "white",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  display: "inline-block",
                }}
              >
                {tab.badge}
              </span>
            ) : null}
          </Link>
        ))}
      </div>

      {engagement.status === "AWAITING_DOC_UPLOAD" ? (
        <div
          style={{
            textAlign: "center",
            padding: "40px 20px",
            color: "#9CA3AF",
          }}
        >
          <FileText
            size={32}
            style={{
              marginBottom: "12px",
              opacity: 0.4,
              display: "inline-block",
            }}
          />
          <p style={{ fontWeight: 600, color: "#6B7280" }}>
            Start by uploading a document
          </p>
          <Link
            href={`/dashboard/engagements/${id}/upload`}
            style={{ color: "var(--brand)", fontSize: "14px", fontWeight: 600 }}
          >
            Upload document →
          </Link>
        </div>
      ) : (
        <div
          style={{
            textAlign: "center",
            padding: "40px 20px",
            color: "#9CA3AF",
          }}
        >
          <Brain
            size={32}
            style={{
              marginBottom: "12px",
              color: "var(--brand)",
              opacity: 0.7,
              display: "inline-block",
            }}
          />
          <p style={{ fontWeight: 600, color: "#6B7280" }}>Document analysed</p>
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "center",
              marginTop: "12px",
            }}
          >
            <Link
              href={`/dashboard/engagements/${id}/analysis`}
              style={{
                color: "white",
                fontSize: "13px",
                fontWeight: 700,
                background: "var(--brand)",
                padding: "8px 16px",
                border: "var(--border)",
                borderRadius: "6px",
                boxShadow: "var(--shadow)",
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              View Analysis →
            </Link>
            <Link
              href={`/dashboard/engagements/${id}/approvals`}
              style={{
                color: "#0A0A0A",
                fontSize: "13px",
                fontWeight: 700,
                background: "white",
                padding: "8px 16px",
                border: "var(--border)",
                borderRadius: "6px",
                boxShadow: "var(--shadow)",
                textDecoration: "none",
                display: "inline-block",
              }}
            >
              Review Approvals →
            </Link>
          </div>
        </div>
      )}

      {showDevQAModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
          onClick={() => setShowDevQAModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "white",
              border: "var(--border)",
              borderRadius: "8px",
              boxShadow: "var(--shadow-lg)",
              padding: "24px",
              width: "380px",
            }}
          >
            <h3
              style={{
                fontSize: "16px",
                fontWeight: 800,
                margin: "0 0 16px",
              }}
            >
              Schedule Dev Q&amp;A
            </h3>
            <p
              style={{
                fontSize: "12px",
                color: "#6B7280",
                margin: "0 0 16px",
                lineHeight: 1.6,
              }}
            >
              A 30-minute Google Calendar event will be created on your
              calendar. You can then manually invite the dev team from Google
              Calendar.
            </p>
            <label
              style={{
                fontSize: "12px",
                fontWeight: 600,
                display: "block",
                marginBottom: "6px",
              }}
            >
              Date and time
            </label>
            <input
              type="datetime-local"
              value={qaDateTime}
              onChange={(e) => setQaDateTime(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                border: "var(--border)",
                borderRadius: "6px",
                fontSize: "13px",
                marginBottom: "16px",
              }}
            />
            <label
              style={{
                fontSize: "12px",
                fontWeight: 600,
                display: "block",
                marginBottom: "6px",
              }}
            >
              Duration (minutes)
            </label>
            <select
              value={qaDuration}
              onChange={(e) => setQaDuration(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 12px",
                border: "var(--border)",
                borderRadius: "6px",
                fontSize: "13px",
                marginBottom: "20px",
              }}
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
            </select>
            <div
              style={{
                display: "flex",
                gap: "8px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={() => setShowDevQAModal(false)}
                style={{
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 600,
                  background: "white",
                  border: "1.5px solid #D1D5DB",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                onClick={scheduleDevQA}
                disabled={!qaDateTime || schedulingQA}
                style={{
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 700,
                  background: "var(--brand)",
                  color: "white",
                  border: "var(--border)",
                  borderRadius: "6px",
                  boxShadow: "var(--shadow)",
                  cursor: "pointer",
                  opacity: !qaDateTime || schedulingQA ? 0.5 : 1,
                }}
              >
                {schedulingQA ? "Creating..." : "Create calendar event"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
