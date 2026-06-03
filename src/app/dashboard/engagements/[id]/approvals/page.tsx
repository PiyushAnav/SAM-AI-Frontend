"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listApprovals, resolveApproval, api, getEngagementMembers } from "@/lib/api";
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
  DEV_QA_SUGGESTION: "bg-indigo-100 text-indigo-700",
  DEV_QA_COMPLETED: "bg-green-100 text-green-700",
  DEV_NOMINATION_NEEDED: "bg-amber-100 text-amber-700",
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

interface ApprovalCardProps {
  item: ApprovalItem;
  onAction: (
    id: string,
    action: "approve" | "reject" | "retry",
    payload?: Record<string, unknown>,
  ) => void;
}

const DevNominationCard = ({ item, onAction }: ApprovalCardProps) => {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()

  return (
    <div style={{
      border: '2px solid #D97706', borderRadius: '8px',
      overflow: 'hidden', boxShadow: '3px 3px 0 #D97706', marginBottom: '12px',
    }}>
      <div style={{ padding: '12px 16px', background: '#FEF3C7', borderBottom: '2px solid #D97706' }}>
        <p style={{ fontSize: '13px', fontWeight: 800, color: '#92400E', margin: 0 }}>
          👥 Add developers before scheduling
        </p>
      </div>
      <div style={{ padding: '16px', background: 'white' }}>
        <p style={{ fontSize: '13px', color: '#374151', margin: '0 0 14px' }}>
          {(item.payload_json as any).message}
        </p>
        <button
          onClick={() => router.push(`/dashboard/engagements/${id}/team`)}
          style={{
            width: '100%', padding: '10px', fontSize: '13px', fontWeight: 700,
            background: '#D97706', color: 'white',
            border: '2px solid #0A0A0A', borderRadius: '6px',
            boxShadow: '3px 3px 0 #0A0A0A', cursor: 'pointer',
          }}
        >
          → Go to Team tab to add developers
        </button>
      </div>
    </div>
  )
}

const DevQASuggestionCard = ({
  item, onAction
}: ApprovalCardProps) => {
  const p = item.payload_json as any
  const { id } = useParams<{ id: string }>()

  // Fetch live team members of the engagement
  const { data: members = [] } = useQuery({
    queryKey: ['members', id],
    queryFn: () => getEngagementMembers(id).then(r => r.data),
    staleTime: 30_000,
  })

  // Dynamic suggested time slots starting from present day
  const [suggestedSlots, setSuggestedSlots] = useState<any[]>([])
  const [selectedSlot, setSelectedSlot] = useState<any>(null)

  useEffect(() => {
    const slots = [];
    const now = new Date();
    for (let i = 0; i < 3; i++) {
      const d = new Date();
      d.setDate(now.getDate() + i);
      d.setHours(10, 0, 0, 0); // Default to 10:00 UTC
      
      const dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
      const dayNum = String(d.getDate()).padStart(2, '0');
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });
      
      slots.push({
        start: d.toISOString(),
        end: new Date(d.getTime() + 30 * 60000).toISOString(),
        label: `${dayName} ${dayNum} ${monthName} · 10:00 UTC`
      });
    }
    setSuggestedSlots(slots);
  }, []);

  // Pre-select the first slot once suggestedSlots are loaded
  useEffect(() => {
    if (suggestedSlots.length > 0 && !selectedSlot) {
      setSelectedSlot(suggestedSlots[0]);
    }
  }, [suggestedSlots, selectedSlot]);

  // Sync attendees with live members if empty
  const [attendees, setAttendees] = useState<any[]>([])
  const [attendeesInitialized, setAttendeesInitialized] = useState(false)

  useEffect(() => {
    if (!attendeesInitialized && members.length > 0) {
      const initial = p.proposed_attendees && p.proposed_attendees.length > 0
        ? p.proposed_attendees
        : members.filter(m => m.role === 'INTERNAL_DEV');
      setAttendees(initial);
      setAttendeesInitialized(true);
    }
  }, [members, p.proposed_attendees, attendeesInitialized]);

  const [agenda, setAgenda] = useState(p.agenda || '')
  const [duration, setDuration] = useState(p.duration_minutes || 30)
  const [customSlot, setCustomSlot] = useState('')
  const [approving, setApproving] = useState(false)

  const handleApprove = async () => {
    setApproving(true)
    await onAction(item.id, 'approve', {
      selected_slot: customSlot
        ? {
            start: new Date(customSlot).toISOString(),
            end: new Date(
              new Date(customSlot).getTime() + duration * 60000
            ).toISOString(),
            label: new Date(customSlot).toLocaleString(),
          }
        : selectedSlot,
      proposed_attendees: attendees,
      agenda,
      duration_minutes: duration,
    })
    setApproving(false)
  }

  // Members not yet selected as attendees
  const availableMembers = members.filter(
    (m: any) => !attendees.some((a: any) => a.id === m.id)
  )

  return (
    <div style={{
      border: 'var(--border)', borderRadius: '8px',
      overflow: 'hidden', boxShadow: 'var(--shadow)',
      marginBottom: '12px', background: 'white',
    }}>
      {/* Header */}
      <div style={{
        padding: '12px 16px', background: '#FFEFE6',
        borderBottom: 'var(--border)',
        display: 'flex', alignItems: 'center', gap: '10px',
      }}>
        <span style={{ fontSize: '20px' }}>📅</span>
        <div style={{ flex: 1 }}>
          <p style={{
            fontSize: '13px', fontWeight: 800,
            color: 'var(--brand-dark)', margin: 0
          }}>
            Schedule Dev Q&A — {p.engagement_name}
          </p>
          <p style={{
            fontSize: '11px', color: 'var(--brand)', margin: '2px 0 0'
          }}>
            {p.open_questions_count} open question(s) · {attendees.length} dev(s) assigned · {p.slots_source === 'calendar' ? 'Slots from your calendar' : 'Suggested times'}
          </p>
        </div>
        <SlaCountdown seconds={item.sla_remaining_seconds} />
      </div>

      <div style={{ padding: '16px' }}>

        {/* No devs warning banner */}
        {p.no_devs_warning && (
          <div style={{
            padding: '10px 12px', marginBottom: '14px',
            background: '#FEF3C7', border: '2px solid #D97706',
            borderRadius: '6px', display: 'flex', alignItems: 'flex-start', gap: '8px',
          }}>
            <span style={{ fontSize: '16px', flexShrink: 0 }}>⚠️</span>
            <div>
              <p style={{ fontSize: '12px', fontWeight: 700, color: '#92400E', margin: '0 0 2px' }}>
                No developers assigned yet
              </p>
              <p style={{ fontSize: '11px', color: '#78350F', margin: 0 }}>
                Please go to the{' '}
                <a
                  href={`/dashboard/engagements/${id}/team`}
                  style={{ color: '#B45309', fontWeight: 700, textDecoration: 'underline' }}
                >
                  Team tab
                </a>
                {' '}and add at least one developer before approving this call slot.
              </p>
            </div>
          </div>
        )}

        {/* Open questions preview */}
        {p.open_questions_preview?.length > 0 && (

          <div style={{
            padding: '10px 12px', marginBottom: '16px',
            background: '#FEF9C3', border: '1.5px solid #D97706',
            borderRadius: '6px',
          }}>
            <p style={{ fontSize: '11px', fontWeight: 700, color: '#92400E', margin: '0 0 4px' }}>
              Bot will raise these questions in the call:
            </p>
            {p.open_questions_preview.map((q: string, i: number) => (
              <p key={i} style={{ fontSize: '11px', color: '#78350F', margin: '2px 0' }}>
                {i + 1}. {q}
              </p>
            ))}
            {p.open_questions_count > 3 && (
              <p style={{ fontSize: '11px', color: '#B45309', fontStyle: 'italic', margin: '4px 0 0' }}>
                +{p.open_questions_count - 3} more...
              </p>
            )}
          </div>
        )}

        {/* Slot selection */}
        <p style={{ fontSize: '12px', fontWeight: 700, color: '#0A0A0A', margin: '0 0 8px' }}>
          Select meeting time
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
          {suggestedSlots.map((slot: any, i: number) => (
            <button
              key={i}
              onClick={() => { setSelectedSlot(slot); setCustomSlot('') }}
              style={{
                padding: '10px 14px', textAlign: 'left',
                border: `2px solid ${!customSlot && selectedSlot?.start === slot.start ? 'var(--brand)' : '#E5E7EB'}`,
                borderRadius: '6px', cursor: 'pointer',
                background: !customSlot && selectedSlot?.start === slot.start ? '#FFEFE6' : 'white',
                fontSize: '13px',
                fontWeight: !customSlot && selectedSlot?.start === slot.start ? 700 : 400,
                color: !customSlot && selectedSlot?.start === slot.start ? 'var(--brand-dark)' : '#374151',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}
            >
              <span>{slot.label}</span>
              {i === 0 && <span style={{
                fontSize: '10px', fontWeight: 700,
                background: '#DCFCE7', color: '#166534',
                padding: '1px 6px', borderRadius: '10px',
              }}>Suggested</span>}
            </button>
          ))}
          <div>
            <p style={{ fontSize: '11px', color: '#6B7280', margin: '6px 0 4px' }}>
              Or pick a custom time:
            </p>
            <input
              type="datetime-local"
              value={customSlot}
              onChange={e => setCustomSlot(e.target.value)}
              style={{
                width: '100%', padding: '8px 12px',
                border: `2px solid ${customSlot ? 'var(--brand)' : '#E5E7EB'}`,
                borderRadius: '6px', fontSize: '13px',
                background: customSlot ? '#FFEFE6' : 'white',
              }}
            />
          </div>
        </div>

        {/* Duration */}
        <p style={{ fontSize: '12px', fontWeight: 700, color: '#0A0A0A', margin: '0 0 6px' }}>
          Duration
        </p>
        <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }}>
          {[30, 45, 60].map(d => (
            <button key={d} onClick={() => setDuration(d)} style={{
              padding: '6px 16px', fontSize: '12px', fontWeight: 600,
              border: `2px solid ${duration === d ? 'var(--brand)' : '#E5E7EB'}`,
              borderRadius: '5px', cursor: 'pointer',
              background: duration === d ? 'var(--brand)' : 'white',
              color: duration === d ? 'white' : '#374151',
            }}>
              {d} min
            </button>
          ))}
        </div>

        {/* Attendees */}
        <p style={{ fontSize: '12px', fontWeight: 700, color: '#0A0A0A', margin: '0 0 8px' }}>
          Attendees
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
          {attendees.map((a: any) => (
            <div key={a.id} style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '5px 8px 5px 10px',
              background: '#F9FAFB', border: '1.5px solid #E5E7EB',
              borderRadius: '20px', fontSize: '12px',
            }}>
              <div style={{
                width: '20px', height: '20px', borderRadius: '50%',
                background: '#FFEFE6', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '10px', fontWeight: 700, color: 'var(--brand)',
              }}>
                {a.name?.charAt(0).toUpperCase()}
              </div>
              <span>{a.name}</span>
              <button onClick={() => setAttendees(attendees.filter((x: any) => x.id !== a.id))}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '14px', padding: '0', lineHeight: 1 }}>
                ×
              </button>
            </div>
          ))}
          {attendees.length === 0 && (
            <p style={{ fontSize: '12px', color: '#DC2626', margin: 0 }}>
              ⚠ No attendees — add developers in the Team tab first
            </p>
          )}
        </div>

        {/* Available team members to add */}
        {availableMembers.length > 0 && (
          <div style={{ marginTop: '-8px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: '#6B7280', fontWeight: 600 }}>Add attendee:</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {availableMembers.map((m: any) => (
                <button
                  key={m.id}
                  onClick={() => setAttendees([...attendees, m])}
                  style={{
                    padding: '3px 10px',
                    fontSize: '11px',
                    background: 'white',
                    border: '1.5px solid var(--brand)',
                    borderRadius: '12px',
                    color: 'var(--brand)',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  + {m.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Agenda */}
        <p style={{ fontSize: '12px', fontWeight: 700, color: '#0A0A0A', margin: '0 0 6px' }}>
          Agenda (editable)
        </p>
        <textarea
          value={agenda}
          onChange={e => setAgenda(e.target.value)}
          rows={5}
          style={{
            width: '100%', padding: '10px 12px',
            border: '2px solid #E5E7EB', borderRadius: '6px',
            fontSize: '12px', lineHeight: 1.6,
            resize: 'vertical', fontFamily: 'inherit',
            marginBottom: '16px',
          }}
        />

        {/* Actions */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleApprove}
            disabled={approving || attendees.length === 0}
            style={{
              flex: 1, padding: '10px', fontSize: '13px', fontWeight: 700,
              background: approving || attendees.length === 0 ? 'var(--gray-300)' : 'var(--brand)',
              color: 'white',
              border: 'var(--border)', borderRadius: '6px',
              boxShadow: approving ? 'none' : 'var(--shadow)',
              cursor: approving || attendees.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            {approving ? '⟳ Creating calendar event...' : '✓ Approve — Create Google Calendar Event'}
          </button>
          <button
            onClick={() => onAction(item.id, 'reject', {})}
            style={{
              padding: '10px 16px', fontSize: '13px', fontWeight: 700,
              background: 'white', color: '#6B7280',
              border: '2px solid #D1D5DB', borderRadius: '6px', cursor: 'pointer',
            }}
          >
            Discard
          </button>
        </div>
      </div>
    </div>
  )
}

const DevQACompletedCard = ({ item, onAction }: ApprovalCardProps) => {
  const p = item.payload_json as any;
  const [mom, setMom] = useState(p.mom || "");
  const [emailDraft, setEmailDraft] = useState(p.client_email_draft || "");
  const [summary, setSummary] = useState(p.call_summary || "");
  const [activeTab, setActiveTab] = useState<"summary" | "mom" | "email">(
    "summary",
  );

  return (
    <div
      style={{
        border: "2px solid #0A0A0A",
        borderRadius: "8px",
        overflow: "hidden",
        boxShadow: "3px 3px 0 #0A0A0A",
        marginBottom: "12px",
      }}
    >
      <div
        style={{
          padding: "12px 16px",
          background: "#DCFCE7",
          borderBottom: "2px solid #0A0A0A",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <span style={{ fontSize: "18px" }}>✅</span>
        <div style={{ flex: 1 }}>
          <p
            style={{
              fontSize: "13px",
              fontWeight: 800,
              color: "#166534",
              margin: 0,
            }}
          >
            Dev Q&amp;A completed — review &amp; send
          </p>
          <p style={{ fontSize: "11px", color: "#16A34A", margin: "2px 0 0" }}>
            {p.answered_count} answered · {p.escalated_count} to send to client
          </p>
        </div>
        <SlaCountdown seconds={item.sla_remaining_seconds} />
      </div>

      <div
        style={{
          display: "flex",
          borderBottom: "2px solid #E5E7EB",
          background: "#F9FAFB",
        }}
      >
        {(["summary", "mom", "email"] as const).map((tab) => (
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
                  ? "2px solid #534AB7"
                  : "2px solid transparent",
              cursor: "pointer",
              color: activeTab === tab ? "#534AB7" : "#6B7280",
            }}
          >
            {tab === "summary"
              ? "Call summary"
              : tab === "mom"
                ? "Meeting notes"
                : "Client email"}
          </button>
        ))}
      </div>

      <div style={{ padding: "16px", background: "white" }}>
        {activeTab === "summary" && (
          <div>
            <p
              style={{ fontSize: "11px", color: "#6B7280", margin: "0 0 8px" }}
            >
              Editable summary — this will be stored in project memory
            </p>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={6}
              style={{
                width: "100%",
                padding: "10px 12px",
                border: "2px solid #E5E7EB",
                borderRadius: "6px",
                fontSize: "12px",
                lineHeight: 1.6,
                resize: "vertical",
                fontFamily: "inherit",
              }}
            />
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
                <p
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#92400E",
                    margin: "0 0 6px",
                  }}
                >
                  {p.escalated_questions.length} questions will go to client:
                </p>
                {p.escalated_questions.map((q: string, i: number) => (
                  <p
                    key={i}
                    style={{
                      fontSize: "11px",
                      color: "#78350F",
                      margin: "3px 0",
                    }}
                  >
                    {i + 1}. {q}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "mom" && (
          <div>
            <p
              style={{ fontSize: "11px", color: "#6B7280", margin: "0 0 8px" }}
            >
              Minutes of meeting — editable
            </p>
            <textarea
              value={mom}
              onChange={(e) => setMom(e.target.value)}
              rows={12}
              style={{
                width: "100%",
                padding: "10px 12px",
                border: "2px solid #E5E7EB",
                borderRadius: "6px",
                fontSize: "11px",
                lineHeight: 1.7,
                resize: "vertical",
                fontFamily: "var(--font-mono)",
              }}
            />
          </div>
        )}

        {activeTab === "email" && (
          <div>
            <p
              style={{ fontSize: "11px", color: "#6B7280", margin: "0 0 8px" }}
            >
              Draft email to client — edit before sending
            </p>
            {p.escalated_count === 0 ? (
              <div
                style={{
                  padding: "20px",
                  textAlign: "center",
                  border: "2px dashed #E5E7EB",
                  borderRadius: "6px",
                  color: "#9CA3AF",
                  fontSize: "12px",
                }}
              >
                All questions were resolved internally. No client email needed.
              </div>
            ) : (
              <textarea
                value={emailDraft}
                onChange={(e) => setEmailDraft(e.target.value)}
                rows={14}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "2px solid #E5E7EB",
                  borderRadius: "6px",
                  fontSize: "12px",
                  lineHeight: 1.7,
                  resize: "vertical",
                  fontFamily: "inherit",
                }}
              />
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
          <button
            onClick={() =>
              onAction(item.id, "approve", {
                mom,
                call_summary: summary,
                client_email_draft: emailDraft,
              })
            }
            style={{
              flex: 1,
              padding: "10px",
              fontSize: "13px",
              fontWeight: 700,
              background: "#166534",
              color: "white",
              border: "2px solid #0A0A0A",
              borderRadius: "6px",
              boxShadow: "3px 3px 0 #0A0A0A",
              cursor: "pointer",
            }}
          >
            ✓ Approve — save to memory
            {p.escalated_count > 0 ? " & send email" : ""}
          </button>
          <button
            onClick={() => onAction(item.id, "retry", {})}
            style={{
              padding: "10px 14px",
              fontSize: "13px",
              fontWeight: 700,
              background: "white",
              color: "#534AB7",
              border: "2px solid #534AB7",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            ↻ Regenerate
          </button>
          <button
            onClick={() => onAction(item.id, "reject", {})}
            style={{
              padding: "10px 14px",
              fontSize: "13px",
              fontWeight: 700,
              background: "white",
              color: "#DC2626",
              border: "2px solid #DC2626",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            Discard
          </button>
        </div>
      </div>
    </div>
  );
};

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
  const qc = useQueryClient();
  const [successMessage, setSuccessMessage] = useState('');

  const { data: items, isLoading } = useQuery({
    queryKey: ["approvals", id],
    queryFn: () => listApprovals(id).then((r) => r.data),
    refetchInterval: 10_000,
  });

  const handleAction = async (
    itemId: string,
    action: 'approve' | 'reject' | 'retry',
    payloadOverride?: Record<string, unknown>
  ) => {
    try {
      await api.patch(`/approvals/${itemId}`, {
        action,
        payload_override: payloadOverride || {},
        note: '',
      })

      // Invalidate all related queries
      qc.invalidateQueries({ queryKey: ['approvals', id] })
      qc.invalidateQueries({ queryKey: ['engagement', id] })
      qc.invalidateQueries({ queryKey: ['calls', id] })

      // Show contextual success message
      if (action === 'approve') {
        setSuccessMessage(
          '✓ Approved — Google Calendar event is being created. Check your calendar in ~30 seconds.'
        )
        setTimeout(() => setSuccessMessage(''), 10000)
      }

    } catch (err: any) {
      alert(
        'Action failed: ' +
        (err.response?.data?.detail || err.message)
      )
    }
  }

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

      {successMessage && (
        <div style={{
          padding: '12px 16px', marginBottom: '16px',
          background: '#DCFCE7',
          border: '2px solid #16A34A', borderRadius: '6px',
          boxShadow: '3px 3px 0 #16A34A',
          fontSize: '13px', fontWeight: 600, color: '#166534',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span>{successMessage}</span>
          <button
            onClick={() => setSuccessMessage('')}
            style={{
              background: 'none', border: 'none',
              cursor: 'pointer', color: '#16A34A',
              fontSize: '16px', padding: '0',
            }}
          >
            ×
          </button>
        </div>
      )}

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
          {pendingItems.map((item) => {
            if (item.item_type === "DEV_NOMINATION_NEEDED")
              return (
                <DevNominationCard
                  key={item.id}
                  item={item}
                  onAction={handleAction}
                />
              );
            if (item.item_type === "DEV_QA_SUGGESTION")
              return (
                <DevQASuggestionCard
                  key={item.id}
                  item={item}
                  onAction={handleAction}
                />
              );
            if (item.item_type === "DEV_QA_COMPLETED")
              return (
                <DevQACompletedCard
                  key={item.id}
                  item={item}
                  onAction={handleAction}
                />
              );
            return <ApprovalCard key={item.id} item={item} />;
          })}
        </div>
      )}
    </div>
  );
}
