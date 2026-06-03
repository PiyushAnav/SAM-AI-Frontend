"use client";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMemory, getMemoryTimeline, api } from "@/lib/api";
import type { MemoryResponse, MemoryTimelineResponse } from "@/types";

const CALL_TYPE_CONFIG: Record<
  string,
  { icon: string; color: string; bg: string }
> = {
  DOC_UPLOAD: { icon: "📄", color: "#1E40AF", bg: "#DBEAFE" },
  REQUIREMENTS_APPROVED: { icon: "✓", color: "#166534", bg: "#DCFCE7" },
  KICKOFF: { icon: "🎯", color: "#5B21B6", bg: "#EDE9FE" },
  STANDUP: { icon: "⟳", color: "#0369A1", bg: "#E0F2FE" },
  CLIENT_CHECKIN: { icon: "📞", color: "#854D0E", bg: "#FEF3C7" },
  DEV_QA: { icon: "💬", color: "#065F46", bg: "#D1FAE5" },
};

export default function MemoryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: memory } = useQuery<MemoryResponse>({
    queryKey: ["memory", id],
    queryFn: () => getMemory(id).then((r) => r.data),
    staleTime: 30_000,
  });

  const { data: timeline } = useQuery<MemoryTimelineResponse>({
    queryKey: ["timeline", id],
    queryFn: () => getMemoryTimeline(id).then((r) => r.data),
    staleTime: 30_000,
  });

  return (
    <div>
      <button
        onClick={() => router.push(`/dashboard/engagements/${id}`)}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "#6B7280",
          fontSize: "13px",
          fontWeight: 600,
          marginBottom: "16px",
          padding: 0,
        }}
      >
        ← Back to engagement
      </button>

      {/* Rolling summary */}
      <div
        style={{
          border: "var(--border)",
          borderRadius: "8px",
          overflow: "hidden",
          marginBottom: "20px",
          boxShadow: "var(--shadow)",
        }}
      >
        <div
          style={{
            padding: "12px 16px",
            background: "var(--brand)",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span style={{ fontSize: "16px" }}>🧠</span>
          <span style={{ fontSize: "13px", fontWeight: 700, color: "white" }}>
            What SprintVoice knows about this project
          </span>
          <button
            onClick={async () => {
              await api.post(`/engagements/${id}/memory/refresh`);
              setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ["memory", id] });
                queryClient.invalidateQueries({ queryKey: ["timeline", id] });
              }, 3000);
            }}
            style={{
              marginLeft: "auto",
              fontSize: "12px",
              fontWeight: 600,
              padding: "4px 12px",
              background: "white",
              color: "var(--brand)",
              border: "1.5px solid var(--brand)",
              borderRadius: "5px",
              cursor: "pointer",
            }}
          >
            ↻ Refresh
          </button>
          {memory?.token_count && memory.token_count > 0 ? (
            <span
              style={{
                marginLeft: "8px",
                fontSize: "10px",
                fontWeight: 600,
                background: "var(--brand-dark)",
                color: "white",
                padding: "2px 8px",
                borderRadius: "10px",
              }}
            >
              {memory.token_count} tokens stored
            </span>
          ) : null}
        </div>
        <div style={{ padding: "16px", background: "white" }}>
          {memory?.summary ? (
            <p
              style={{
                fontSize: "13px",
                color: "#374151",
                lineHeight: 1.8,
                margin: 0,
                whiteSpace: "pre-wrap",
              }}
            >
              {memory.summary}
            </p>
          ) : (
            <p
              style={{
                fontSize: "13px",
                color: "#9CA3AF",
                margin: 0,
                fontStyle: "italic",
              }}
            >
              No summary yet. Upload and analyse a document to build project
              memory.
            </p>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div style={{ marginBottom: "8px" }}>
        <h3
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "#0A0A0A",
            margin: "0 0 12px",
          }}
        >
          Project timeline — what happened and when
        </h3>
      </div>

      {!timeline?.events?.length ? (
        <div
          style={{
            padding: "32px",
            textAlign: "center",
            border: "2px dashed var(--line-orange)",
            borderRadius: "8px",
            color: "#9CA3AF",
            fontSize: "13px",
          }}
        >
          No activity recorded yet.
        </div>
      ) : (
        <div style={{ position: "relative", paddingLeft: "32px" }}>
          <div
            style={{
              position: "absolute",
              left: "10px",
              top: "8px",
              bottom: "8px",
              width: "2px",
              background: "var(--line-orange)",
            }}
          />
          {timeline.events.map((event, i) => {
            const cfg = CALL_TYPE_CONFIG[event.call_type] || {
              icon: "○",
              color: "#6B7280",
              bg: "#F3F4F6",
            };
            return (
              <div
                key={`${event.date}_${event.call_type}_${i}`}
                style={{ position: "relative", marginBottom: "16px" }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "-26px",
                    top: "10px",
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    background: cfg.bg,
                    border: "var(--border)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "10px",
                    zIndex: 1,
                  }}
                >
                  {cfg.icon}
                </div>

                <div
                  style={{
                    border: "var(--border)",
                    borderRadius: "8px",
                    padding: "12px 14px",
                    background: "white",
                    boxShadow: "2px 2px 0 var(--line-orange)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      marginBottom: "6px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "2px 8px",
                        background: cfg.bg,
                        color: cfg.color,
                        border: `1px solid ${cfg.color}`,
                        borderRadius: "10px",
                      }}
                    >
                      {event.label}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        color: "#9CA3AF",
                        marginLeft: "auto",
                      }}
                    >
                      {new Date(event.date).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#6B7280",
                      margin: 0,
                      lineHeight: 1.6,
                    }}
                  >
                    {event.preview}
                  </p>
                  <p
                    style={{
                      fontSize: "11px",
                      color: "#9CA3AF",
                      margin: "6px 0 0",
                    }}
                  >
                    {event.chunk_count} memory chunk
                    {event.chunk_count !== 1 ? "s" : ""} stored
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
