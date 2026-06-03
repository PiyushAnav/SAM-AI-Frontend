"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { listEngagements, deleteEngagement } from "@/lib/api";
import type { Engagement } from "@/types";
import { Plus, FolderOpen } from "lucide-react";

const STATUS_COLORS: Record<
  string,
  { bg: string; color: string; border: string }
> = {
  AWAITING_DOC_UPLOAD: { bg: "#FEF9C3", color: "#854D0E", border: "#CA8A04" },
  DOC_ANALYSED: { bg: "#DBEAFE", color: "#1E40AF", border: "#3B82F6" },
  DOC_APPROVED: { bg: "#DCFCE7", color: "#166534", border: "#16A34A" },
  AWAITING_KICKOFF: { bg: "#EDE9FE", color: "#5B21B6", border: "#7C3AED" },
  IN_PROGRESS: { bg: "#CFFAFE", color: "#155E75", border: "#0891B2" },
  CANCELLED: { bg: "#F3F4F6", color: "#6B7280", border: "#9CA3AF" },
  DEV_QA_SCHEDULED: { bg: "#DCFCE7", color: "#166534", border: "#16A34A" },
  DEV_QA_DONE: { bg: "#DCFCE7", color: "#166534", border: "#16A34A" },
};

const StatusBadge = ({ status }: { status: string }) => {
  const colors = STATUS_COLORS[status] || STATUS_COLORS.AWAITING_DOC_UPLOAD;
  return (
    <span
      style={{
        fontSize: "10px",
        fontWeight: 700,
        padding: "3px 10px",
        background: colors.bg,
        color: colors.color,
        border: `1.5px solid ${colors.border}`,
        borderRadius: "4px",
        letterSpacing: "0.04em",
        whiteSpace: "nowrap",
      }}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
};

const EngagementCard = ({ eng }: { eng: Engagement }) => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Delete "${eng.client_name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await deleteEngagement(eng.id);
      queryClient.invalidateQueries({ queryKey: ["engagements"] });
    } catch {
      alert("Failed to delete. You may not have permission.");
      setDeleting(false);
    }
  };

  return (
    <div
      onClick={() => router.push(`/dashboard/engagements/${eng.id}`)}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "14px 18px",
        border: "var(--border)",
        borderRadius: "8px",
        background: "white",
        boxShadow: "var(--shadow)",
        cursor: "pointer",
        marginBottom: "8px",
        transition: "transform 0.1s, box-shadow 0.1s",
        gap: "16px",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translate(-1px,-1px)";
        e.currentTarget.style.boxShadow = "4px 4px 0 var(--line-orange)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translate(0,0)";
        e.currentTarget.style.boxShadow = "var(--shadow)";
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: "15px",
            fontWeight: 800,
            color: "#0A0A0A",
            margin: 0,
          }}
        >
          {eng.client_name}
        </p>
        <p style={{ fontSize: "12px", color: "#6B7280", margin: "2px 0 0" }}>
          {eng.client_email} · {eng.engagement_type}
        </p>
      </div>

      <StatusBadge status={eng.status} />

      <span
        style={{ fontSize: "12px", color: "#9CA3AF", whiteSpace: "nowrap" }}
      >
        {new Date(eng.created_at).toLocaleDateString("en-GB")}
      </span>

      <button
        onClick={(e) => {
          e.stopPropagation();
          router.push(`/dashboard/engagements/${eng.id}/team`);
        }}
        style={{
          fontSize: "12px",
          fontWeight: 700,
          padding: "5px 12px",
          background: "white",
          color: "#0A0A0A",
          border: "1.5px solid var(--line-orange)",
          borderRadius: "5px",
          boxShadow: "2px 2px 0 var(--line-orange)",
          cursor: "pointer",
          whiteSpace: "nowrap",
          transition: "transform 0.1s, box-shadow 0.1s",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = "translate(-1px,-1px)";
          e.currentTarget.style.boxShadow = "3px 3px 0 var(--line-orange)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = "translate(0,0)";
          e.currentTarget.style.boxShadow = "2px 2px 0 var(--line-orange)";
        }}
      >
        + Add dev
      </button>

      <button
        onClick={handleDelete}
        disabled={deleting}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "#9CA3AF",
          fontSize: "18px",
          padding: "4px 8px",
          transition: "color 0.1s",
          flexShrink: 0,
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = "#DC2626")}
        onMouseLeave={(e) => (e.currentTarget.style.color = "#9CA3AF")}
        title="Delete engagement"
      >
        {deleting ? "..." : "×"}
      </button>
    </div>
  );
};

function SkeletonCard() {
  return (
    <div className="bru-card p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-40" />
          <div className="h-3 bg-gray-100 rounded w-24" />
        </div>
        <div className="h-5 bg-gray-200 rounded-full w-28" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { data: engagements, isLoading } = useQuery({
    queryKey: ["engagements"],
    queryFn: () => listEngagements().then((r) => r.data),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            Engagements
          </h1>
          <p className="text-sm font-medium text-gray-500 mt-1">
            Your active client projects
          </p>
        </div>
        <button
          onClick={() => router.push("/dashboard/new")}
          className="bru-btn bru-btn-primary"
        >
          <Plus size={16} />
          New engagement
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : !engagements?.length ? (
        <div className="text-center py-20 text-gray-400 bg-white border-2 border-[var(--line-orange)] rounded-lg shadow-[3px_3px_0_var(--line-orange)]">
          <FolderOpen
            size={40}
            className="mx-auto mb-3 opacity-40 text-gray-500"
          />
          <p className="font-bold text-gray-700">No engagements yet</p>
          <p className="text-sm mt-1 text-gray-400">
            Create your first one to get started
          </p>
          <button
            onClick={() => router.push("/dashboard/new")}
            className="mt-4 bru-btn bru-btn-outline"
          >
            Create engagement →
          </button>
        </div>
      ) : (
        <div>
          {engagements.map((eng: Engagement) => (
            <EngagementCard key={eng.id} eng={eng} />
          ))}
        </div>
      )}
    </div>
  );
}
