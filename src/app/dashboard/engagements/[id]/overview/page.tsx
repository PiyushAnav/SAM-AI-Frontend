"use client";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getEngagement } from "@/lib/api";
import type { EngagementStatus } from "@/types";
import {
  Calendar,
  User,
  Mail,
  Globe,
  Layers,
  Link as LinkIcon,
  CheckCircle2,
} from "lucide-react";
import { clsx } from "clsx";

const LIFECYCLE_STEPS: { status: EngagementStatus; label: string }[] = [
  { status: "AWAITING_DOC_UPLOAD", label: "Upload brief" },
  { status: "DOC_ANALYSED", label: "AI Intake report" },
  { status: "DEVS_CONFIRMED", label: "Dev nomination" },
  { status: "DISCUSSION_SCHEDULED", label: "Kickoff planning" },
  { status: "KICKOFF_SCHEDULED", label: "Kickoff booked" },
  { status: "KICKOFF_COMPLETE", label: "Kickoff complete" },
  { status: "JIRA_READY", label: "Jira bootstrapped" },
  { status: "ACTIVE", label: "Sprint Active" },
  { status: "COMPLETE", label: "Engagement delivered" },
];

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
        gridColumn: "1 / -1",
        transition: "color 0.1s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--brand)")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "#6B7280")}
    >
      ← Back to engagement
    </button>
  );
};

export default function OverviewPage() {
  const { id } = useParams<{ id: string }>();

  const { data: engagement, isLoading } = useQuery({
    queryKey: ["engagement", id],
    queryFn: () => getEngagement(id).then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-40 bg-gray-200 rounded-xl" />
        <div className="h-60 bg-gray-200 rounded-xl" />
      </div>
    );
  }

  if (!engagement)
    return <p className="text-gray-400">Engagement overview not found.</p>;

  const currentStepIdx = LIFECYCLE_STEPS.findIndex(
    (s) => s.status === engagement.status,
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <BackButton />
      {/* State Tracker Roadmap (Full Width Span) */}
      <div className="lg:col-span-3 bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-6">
          <Layers size={18} className="text-[var(--brand)]" />
          <h3 className="text-base font-semibold text-gray-900">
            Engagement Lifecycle
          </h3>
        </div>

        {/* Dynamic horizontal timeline */}
        <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-6 md:gap-2">
          {/* Connecting line */}
          <div className="absolute left-[15px] md:left-0 top-0 md:top-[15px] bottom-0 md:bottom-auto md:w-full h-full md:h-0.5 bg-gray-100 -z-10" />
          <div
            className="absolute left-[15px] md:left-0 top-0 md:top-[15px] bottom-auto md:bottom-auto h-full md:h-0.5 bg-[var(--brand)] transition-all duration-700 -z-10"
            style={{
              width:
                typeof window !== "undefined" && window.innerWidth >= 768
                  ? `${Math.max(0, (currentStepIdx / (LIFECYCLE_STEPS.length - 1)) * 100)}%`
                  : "2px",
              height:
                typeof window !== "undefined" && window.innerWidth < 768
                  ? `${Math.max(0, (currentStepIdx / (LIFECYCLE_STEPS.length - 1)) * 100)}%`
                  : "auto",
            }}
          />

          {LIFECYCLE_STEPS.map((step, idx) => {
            const isCompleted = idx < currentStepIdx;
            const isCurrent = idx === currentStepIdx;
            const isPending = idx > currentStepIdx;

            return (
              <div
                key={step.status}
                className="flex md:flex-col items-center gap-3 md:gap-2 text-left md:text-center flex-1"
              >
                <div
                  className={clsx(
                    "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300 font-mono text-xs font-semibold",
                    isCompleted && "bg-[var(--brand)] border-[var(--brand)] text-white",
                    isCurrent &&
                      "bg-white border-[var(--brand)] text-[var(--brand)] ring-4 ring-[var(--brand)]/10 scale-110",
                    isPending && "bg-white border-gray-200 text-gray-400",
                  )}
                >
                  {isCompleted ? <CheckCircle2 size={16} /> : idx + 1}
                </div>
                <div className="space-y-0.5 md:px-1">
                  <p
                    className={clsx(
                      "text-xs font-semibold tracking-tight leading-none md:mt-1",
                      isCurrent
                        ? "text-gray-900 font-bold"
                        : isCompleted
                          ? "text-gray-700"
                          : "text-gray-400",
                    )}
                  >
                    {step.label}
                  </p>
                  <p className="text-[10px] text-gray-400 font-mono">
                    {step.status.replace(/_/g, " ")}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Details columns */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        <div className="bg-white rounded-xl border border-gray-100 p-6 flex flex-col gap-5">
          <div>
            <h4 className="text-sm font-semibold text-gray-900 mb-4">
              Project Parameters
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex items-center gap-3">
                <Globe className="text-gray-400 flex-shrink-0" size={16} />
                <div>
                  <p className="text-xs text-gray-400">Timezone Preference</p>
                  <p className="text-sm font-medium text-gray-700">
                    {engagement.timezone}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Layers className="text-gray-400 flex-shrink-0" size={16} />
                <div>
                  <p className="text-xs text-gray-400">Engagement Category</p>
                  <p className="text-sm font-medium text-gray-700">
                    {engagement.engagement_type}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="text-gray-400 flex-shrink-0" size={16} />
                <div>
                  <p className="text-xs text-gray-400">Created Date</p>
                  <p className="text-sm font-medium text-gray-700">
                    {new Date(engagement.created_at).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Calendar className="text-gray-400 flex-shrink-0" size={16} />
                <div>
                  <p className="text-xs text-gray-400">Last Synced</p>
                  <p className="text-sm font-medium text-gray-700">
                    {new Date(engagement.updated_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-100 flex items-center gap-3">
            <LinkIcon className="text-gray-400 flex-shrink-0" size={16} />
            <div>
              <p className="text-xs text-gray-400">
                Cognitive memory namespace
              </p>
              <code className="text-xs font-mono text-[var(--brand)] bg-gray-50 border border-gray-100 px-2 py-1 rounded">
                {engagement.memory_namespace}
              </code>
            </div>
          </div>
        </div>
      </div>

      {/* Right column: Client context + Jira sync */}
      <div className="lg:col-span-1 flex flex-col gap-6">
        {/* Client details card */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 flex flex-col gap-4">
          <h4 className="text-sm font-semibold text-gray-900">Client Info</h4>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center text-[var(--brand)]">
                <User size={16} />
              </div>
              <div>
                <p className="text-xs text-gray-400">Primary Contact</p>
                <p className="text-sm font-semibold text-gray-800">
                  {engagement.client_name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-orange-50 flex items-center justify-center text-[var(--brand)]">
                <Mail size={16} />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400">Client Email</p>
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {engagement.client_email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Jira link status */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 flex flex-col gap-4">
          <h4 className="text-sm font-semibold text-gray-900">
            Jira Sync Status
          </h4>
          {engagement.jira_project_id ? (
            <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3">
              <div className="w-8 h-8 rounded bg-blue-500 flex items-center justify-center text-white font-bold font-mono text-sm">
                J
              </div>
              <div>
                <p className="text-xs text-blue-700 font-semibold">
                  Workspace Connected
                </p>
                <p className="text-[10px] text-blue-600 font-mono mt-0.5">
                  Project ID: {engagement.jira_project_id}
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 flex flex-col gap-2">
              <p className="text-xs text-gray-500 leading-normal">
                No Jira project linked yet. The AI Project Manager will
                bootstrap the board automatically once requirements are
                approved.
              </p>
              <span className="text-[10px] font-mono text-gray-400 font-bold uppercase">
                Awaiting requirements approval
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
