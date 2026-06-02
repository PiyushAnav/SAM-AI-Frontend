"use client";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { getDocStatus } from "@/lib/api";
import type { DocStatus } from "@/types";
import { useState } from "react";
import {
  FileText,
  Brain,
  Target,
  Users,
  CheckCircle,
  XCircle,
  Link,
  AlertTriangle,
  Clock,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
} from "lucide-react";

// ── Back button ───────────────────────────────────────────────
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
      onMouseEnter={(e) => (e.currentTarget.style.color = "#F97316")}
      onMouseLeave={(e) => (e.currentTarget.style.color = "#6B7280")}
    >
      ← Back to engagement
    </button>
  );
};

// ── Editable list section ─────────────────────────────────────
function EditableList({
  title,
  items,
  icon,
  color = "#F97316",
  bgColor = "#FFF0E6",
}: {
  title: string;
  items: string[];
  icon: React.ReactNode;
  color?: string;
  bgColor?: string;
}) {
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(false);

  const copyAll = () => {
    navigator.clipboard.writeText(items.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (!items?.length) return null;

  return (
    <div
      style={{
        border: "var(--border)",
        borderRadius: "8px",
        overflow: "hidden",
        marginBottom: "12px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 14px",
          background: bgColor,
          cursor: "pointer",
          borderBottom: expanded ? "var(--border)" : "none",
        }}
        onClick={() => setExpanded(!expanded)}
      >
        <span style={{ color }}>{icon}</span>
        <span
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "#0A0A0A",
            flex: 1,
          }}
        >
          {title}
        </span>
        <span
          style={{ fontSize: "11px", color: "#6B7280", marginRight: "8px" }}
        >
          {items.length} item{items.length !== 1 ? "s" : ""}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            copyAll();
          }}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "#6B7280",
            padding: "2px",
            display: "flex",
          }}
          title="Copy all"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
        {expanded ? (
          <ChevronUp size={14} color="#6B7280" />
        ) : (
          <ChevronDown size={14} color="#6B7280" />
        )}
      </div>
      {expanded && (
        <div style={{ padding: "10px 14px", background: "white" }}>
          {items.map((item, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                padding: "6px 0",
                borderBottom:
                  i < items.length - 1 ? "1px solid #F3F4F6" : "none",
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color,
                  background: bgColor,
                  padding: "1px 6px",
                  borderRadius: "4px",
                  flexShrink: 0,
                  marginTop: "1px",
                }}
              >
                {i + 1}
              </span>
              <span
                style={{ fontSize: "13px", color: "#374151", lineHeight: 1.6 }}
              >
                {item}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Chips section ─────────────────────────────────────────────
function ChipsSection({
  title,
  items,
  color = "#F97316",
  bgColor = "#FFF0E6",
}: {
  title: string;
  items: string[];
  color?: string;
  bgColor?: string;
}) {
  if (!items?.length) return null;
  return (
    <div style={{ marginBottom: "16px" }}>
      <p
        style={{
          fontSize: "11px",
          fontWeight: 700,
          color: "#6B7280",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "8px",
        }}
      >
        {title}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {items.map((item, i) => (
          <span
            key={i}
            style={{
              fontSize: "12px",
              fontWeight: 500,
              padding: "4px 10px",
              background: bgColor,
              color,
              border: `1.5px solid ${color}`,
              borderRadius: "20px",
            }}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Main analysis page ────────────────────────────────────────
export default function AnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: docStatus, isLoading } = useQuery<DocStatus>({
    queryKey: ["docStatus", id],
    queryFn: () => getDocStatus(id).then((r) => r.data),
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              height: "80px",
              background: "#F3F4F6",
              borderRadius: "8px",
              animation: "pulse 1.5s infinite",
            }}
          />
        ))}
      </div>
    );
  }

  if (!docStatus || docStatus.status === "PENDING") {
    return (
      <>
        <BackButton />
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            border: "2px dashed #D1D5DB",
            borderRadius: "8px",
          }}
        >
          <FileText
            size={36}
            style={{
              color: "#D1D5DB",
              marginBottom: "12px",
              display: "inline-block",
            }}
          />
          <p style={{ fontSize: "15px", fontWeight: 600, color: "#6B7280" }}>
            No document uploaded yet
          </p>
          <p
            style={{
              fontSize: "13px",
              color: "#9CA3AF",
              marginTop: "6px",
              marginBottom: "20px",
            }}
          >
            Upload a requirement document to see the AI analysis here
          </p>
          <button
            onClick={() => router.push(`/dashboard/engagements/${id}/upload`)}
            style={{
              background: "#F97316",
              color: "white",
              border: "var(--border)",
              borderRadius: "6px",
              padding: "8px 20px",
              fontSize: "13px",
              fontWeight: 700,
              boxShadow: "var(--shadow)",
              cursor: "pointer",
            }}
          >
            Upload document →
          </button>
        </div>
      </>
    );
  }

  if (docStatus.status === "PROCESSING") {
    return (
      <>
        <BackButton />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "20px",
              border: "var(--border)",
              borderRadius: "8px",
              background: "#EFF6FF",
              boxShadow: "var(--shadow)",
            }}
          >
            <div
              style={{
                width: "20px",
                height: "20px",
                border: "2px solid #F97316",
                borderTopColor: "transparent",
                borderRadius: "50%",
                flexShrink: 0,
                animation: "spin 0.8s linear infinite",
              }}
            />
          <div>
            <p style={{ fontSize: "14px", fontWeight: 700, color: "#1E40AF" }}>
              AI is analysing your document...
            </p>
            <p style={{ fontSize: "12px", color: "#3B82F6", marginTop: "2px" }}>
              This takes ~30 seconds. The page will update automatically.
            </p>
          </div>
        </div>
      </>
    );
  }

  if (docStatus.status === "FAILED") {
    return (
      <>
        <BackButton />
        <div
          style={{
            padding: "20px",
            border: "2px solid #EF4444",
            borderRadius: "8px",
            background: "#FEF2F2",
            boxShadow: "3px 3px 0 #EF4444",
          }}
        >
          <p style={{ fontSize: "14px", fontWeight: 700, color: "#991B1B" }}>
            Analysis failed
          </p>
          <p style={{ fontSize: "12px", color: "#DC2626", marginTop: "4px" }}>
            {docStatus.error_message ||
              "Unknown error. Please try uploading again."}
          </p>
        </div>
      </>
    );
  }

  const a = docStatus.doc_analysis;
  if (!a) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}`}</style>

      <BackButton />

      {/* Header card */}
      <div
        style={{
          border: "var(--border)",
          borderRadius: "8px",
          padding: "16px 20px",
          marginBottom: "16px",
          background: "white",
          boxShadow: "var(--shadow-lg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              background: "#FFF0E6",
              border: "var(--border)",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Brain size={18} color="#F97316" />
          </div>
          <div>
            <h2
              style={{
                fontSize: "16px",
                fontWeight: 800,
                color: "#0A0A0A",
                margin: 0,
              }}
            >
              {a.project_name || "AI Analysis Report"}
            </h2>
            <p style={{ fontSize: "12px", color: "#6B7280", margin: 0 }}>
              Extracted from uploaded document
            </p>
          </div>
        </div>
        {/* Executive Summary Card */}
        {a.executive_summary && (
          <div style={{
            border: '2px solid #0A0A0A',
            borderRadius: '8px',
            padding: '16px 20px',
            marginBottom: '16px',
            background: '#FAFAF8',
            boxShadow: '3px 3px 0 #0A0A0A',
          }}>
            <p style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#6B7280',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              marginBottom: '8px',
            }}>
              Executive summary
            </p>
            <p style={{
              fontSize: '14px',
              color: '#0A0A0A',
              lineHeight: 1.7,
              margin: 0,
            }}>
              {a.executive_summary}
            </p>
          </div>
        )}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "3px 10px",
              background: "#DCFCE7",
              color: "#166534",
              border: "1.5px solid #16A34A",
              borderRadius: "20px",
            }}
          >
            ✓ {docStatus.chunks_written} memory chunks
          </span>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "3px 10px",
              background: "#FEF9C3",
              color: "#854D0E",
              border: "1.5px solid #CA8A04",
              borderRadius: "20px",
            }}
          >
            {docStatus.format?.toUpperCase()} format
          </span>
        </div>
      </div>

      {/* Timeline + Budget row */}
      {(a.timeline || a.budget_range) && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              a.timeline && a.budget_range ? "1fr 1fr" : "1fr",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          {a.timeline && (
            <div
              style={{
                border: "2px solid #FDE68A",
                borderRadius: "8px",
                padding: "12px 16px",
                background: "#FFF9C4",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Clock size={18} color="#854D0E" />
              <div>
                <p
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#854D0E",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    margin: 0,
                  }}
                >
                  Timeline
                </p>
                <p
                  style={{
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#0A0A0A",
                    margin: 0,
                  }}
                >
                  {a.timeline}
                </p>
              </div>
            </div>
          )}
          {a.budget_range && (
            <div
              style={{
                border: "var(--border)",
                borderRadius: "8px",
                padding: "12px 16px",
                background: "#DCFCE7",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <DollarSign size={18} color="#166534" />
              <div>
                <p
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#166534",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    margin: 0,
                  }}
                >
                  Budget
                </p>
                <p
                  style={{
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#0A0A0A",
                    margin: 0,
                  }}
                >
                  {a.budget_range}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Two column grid for main sections */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
          marginBottom: "12px",
        }}
      >
        <div>
          <EditableList
            title="Business Goals"
            items={a.goals}
            icon={<Target size={14} />}
            color="#F97316"
            bgColor="#FFF0E6"
          />
          <EditableList
            title="In Scope"
            items={a.scope_in}
            icon={<CheckCircle size={14} />}
            color="#166534"
            bgColor="#DCFCE7"
          />
          <EditableList
            title="Success Metrics"
            items={a.success_metrics}
            icon={<Brain size={14} />}
            color="#0369A1"
            bgColor="#E0F2FE"
          />
        </div>
        <div>
          <EditableList
            title="Out of Scope"
            items={a.scope_out}
            icon={<XCircle size={14} />}
            color="#6B7280"
            bgColor="#F3F4F6"
          />
          <EditableList
            title="Constraints"
            items={a.constraints}
            icon={<AlertTriangle size={14} />}
            color="#B45309"
            bgColor="#FEF3C7"
          />
          <EditableList
            title="Integrations"
            items={a.integrations}
            icon={<Link size={14} />}
            color="#0E7490"
            bgColor="#CFFAFE"
          />
        </div>
      </div>

      {/* Full width chip sections */}
      <ChipsSection
        title="Target Users"
        items={a.target_users}
        color="#6D28D9"
        bgColor="#EDE9FE"
      />
      <ChipsSection
        title="Key Stakeholders"
        items={a.key_stakeholders}
        color="#374151"
        bgColor="#F9FAFB"
      />

      {/* Open questions */}
      {a.open_questions?.length > 0 && (
        <div
          style={{
            border: "2px solid #D97706",
            borderRadius: "8px",
            overflow: "hidden",
            marginTop: "4px",
            boxShadow: "3px 3px 0 #D97706",
          }}
        >
          <div
            style={{
              padding: "10px 14px",
              background: "#FEF3C7",
              borderBottom: "2px solid #D97706",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertTriangle size={14} color="#D97706" />
            <span
              style={{ fontSize: "13px", fontWeight: 700, color: "#92400E" }}
            >
              Open Questions — Need answers before kickoff
            </span>
            <span
              style={{
                marginLeft: "auto",
                fontSize: "11px",
                fontWeight: 700,
                background: "#D97706",
                color: "white",
                padding: "1px 8px",
                borderRadius: "10px",
              }}
            >
              {a.open_questions.length}
            </span>
          </div>
          <div style={{ padding: "10px 14px", background: "white" }}>
            {a.open_questions.map((q, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: "10px",
                  padding: "8px 0",
                  borderBottom:
                    i < a.open_questions.length - 1
                      ? "1px solid #FEF3C7"
                      : "none",
                }}
              >
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 800,
                    color: "#D97706",
                    flexShrink: 0,
                  }}
                >
                  ?
                </span>
                <span
                  style={{
                    fontSize: "13px",
                    color: "#374151",
                    lineHeight: 1.6,
                  }}
                >
                  {q}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
