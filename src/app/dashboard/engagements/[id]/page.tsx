"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter, usePathname } from "next/navigation";
import { getEngagement, scheduleDevQACall, getApprovals, getEngagementMembers, leaveDevQABot, getRecallBotStatus, api } from "@/lib/api";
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
  DEV_QA_SCHEDULED: "bg-emerald-100 text-emerald-700",
  DEV_QA_DONE: "bg-emerald-100 text-emerald-700",
};

const DevQAScheduledBanner = ({
  devQaCall,
  approvals,
  members,
  engagementId,
  botStatus,
  onRefresh,
}: {
  devQaCall: any;
  approvals: any[];
  members: any[];
  engagementId: string;
  botStatus: any;
  onRefresh: () => void;
}) => {
  const [sendingBot, setSendingBot] = useState(false);
  const [leavingBot, setLeavingBot] = useState(false);

  // Find approved or auto-approved DEV_QA_SUGGESTION approval items
  const approvalItem = approvals?.find(
    (a) =>
      (a.status === 'APPROVED' || a.status === 'AUTO_APPROVED') &&
      a.item_type === 'DEV_QA_SUGGESTION'
  );

  const payload = approvalItem?.payload_json as any;

  // 1. Time
  let timeStr = '';
  if (payload?.selected_slot?.label) {
    timeStr = payload.selected_slot.label;
  } else if (payload?.selected_slot?.start) {
    timeStr = new Date(payload.selected_slot.start).toLocaleString();
  } else if (devQaCall?.started_at) {
    timeStr = new Date(devQaCall.started_at).toLocaleString();
  } else if (devQaCall?.scheduled_at) {
    timeStr = new Date(devQaCall.scheduled_at).toLocaleString();
  } else {
    timeStr = 'Not set';
  }

  // 2. Joinees (attendees)
  let attendeesList: string[] = [];
  if (payload?.proposed_attendees && payload.proposed_attendees.length > 0) {
    attendeesList = payload.proposed_attendees.map((a: any) => a.name || a.email);
  } else if (members && members.length > 0) {
    attendeesList = members.map((m: any) => m.name || m.email);
  } else {
    attendeesList = ['No joinees listed'];
  }

  // 3. Agenda
  const agendaText = payload?.agenda || 'Internal Dev Q&A regarding the requirements brief and technical architecture.';

  const handleSendBot = async () => {
    if (!devQaCall?.meet_url) {
      alert('Cannot send bot: Google Meet link not available yet.');
      return;
    }
    setSendingBot(true);
    try {
      await api.post(`/engagements/${engagementId}/calls/${devQaCall.id}/join-bot`, {
        meet_url: devQaCall.meet_url,
      });
      alert('Recall.ai bot requested to join meeting!');
      onRefresh();
    } catch (err: any) {
      alert('Failed to send bot: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSendingBot(false);
    }
  };

  const handleLeaveBot = async () => {
    setLeavingBot(true);
    try {
      await leaveDevQABot(engagementId, devQaCall.id);
      alert('Bot requested to leave call session!');
      onRefresh();
    } catch (err: any) {
      alert('Failed to drawback bot: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLeavingBot(false);
    }
  };

  // Resolve bot condition / status from live status or local database status
  const recallCode = botStatus?.status?.code;
  
  let badgeText = '⏰ Scheduled';
  let badgeColor = '#374151'; // grey
  
  if (recallCode === 'ready') {
    badgeText = '⏰ Preparing...';
    badgeColor = '#D97706'; // amber
  } else if (recallCode === 'joining') {
    badgeText = '⟳ Waiting for Host (lobby)...';
    badgeColor = '#D97706'; // amber
  } else if (recallCode === 'active') {
    badgeText = '🟢 Live in Meeting';
    badgeColor = '#16A34A'; // green
  } else if (recallCode === 'done') {
    badgeText = '✓ Bot Left';
    badgeColor = '#6B7280'; // grey
  } else if (recallCode === 'fatal') {
    badgeText = '❌ Connection Failed';
    badgeColor = '#DC2626'; // red
  } else if (devQaCall?.status === 'COMPLETED') {
    badgeText = '✓ Completed';
    badgeColor = '#6B7280'; // grey
  } else if (devQaCall?.status === 'IN_PROGRESS') {
    badgeText = '🔴 Live now';
    badgeColor = '#DC2626'; // red
  } else if (devQaCall?.status === 'BOT_JOINING') {
    badgeText = '⟳ Bot joining...';
    badgeColor = '#D97706'; // amber
  }

  return (
    <div style={{
      border: '2px solid #16A34A', borderRadius: '8px',
      padding: '16px 18px', marginBottom: '16px',
      background: '#DCFCE7', boxShadow: '3px 3px 0 #16A34A',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px' }}>
        <span style={{ fontSize: '18px', marginTop: '2px' }}>✅</span>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: '14px', fontWeight: 800, color: '#166534', margin: 0 }}>
            Dev Q&A call scheduled
          </p>
          
          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', fontSize: '12px', color: '#14532D' }}>
              <span style={{ fontWeight: 700, width: '75px', display: 'inline-block' }}>Time:</span>
              <span>{timeStr}</span>
            </div>
            <div style={{ display: 'flex', fontSize: '12px', color: '#14532D' }}>
              <span style={{ fontWeight: 700, width: '75px', display: 'inline-block' }}>Joinees:</span>
              <span>{attendeesList.join(', ')}</span>
            </div>
            <div style={{ display: 'flex', fontSize: '12px', color: '#14532D' }}>
              <span style={{ fontWeight: 700, width: '75px', display: 'inline-block' }}>Agenda:</span>
              <span>{agendaText}</span>
            </div>
          </div>
        </div>
        <div style={{
          padding: '6px 12px',
          background: 'white', border: `1.5px solid ${badgeColor}`, borderRadius: '6px',
          fontSize: '11px', fontWeight: 700,
          color: badgeColor,
          whiteSpace: 'nowrap',
        }}>
          {badgeText}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
        {devQaCall?.meet_url && (
          <a href={devQaCall.meet_url} target="_blank" rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              fontSize: '12px', fontWeight: 700, color: '#166534',
              background: 'white', border: '2px solid #166534',
              borderRadius: '5px', padding: '7px 14px',
              boxShadow: '2px 2px 0 #166534', textDecoration: 'none',
              cursor: 'pointer',
            }}>
            Join Google Meet →
          </a>
        )}
        
        {devQaCall?.meet_url && (() => {
          const isDispatched =
            (recallCode && ['ready', 'joining', 'active'].includes(recallCode)) ||
            ['BOT_JOINING', 'IN_PROGRESS'].includes(devQaCall?.status);

          if (isDispatched) {
            return (
              <button
                onClick={handleLeaveBot}
                disabled={leavingBot}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  fontSize: '12px', fontWeight: 700, color: '#DC2626',
                  background: 'white', border: '2px solid #DC2626',
                  borderRadius: '5px', padding: '7px 14px',
                  boxShadow: '2px 2px 0 #DC2626',
                  cursor: 'pointer',
                  opacity: leavingBot ? 0.7 : 1,
                }}>
                🤖 {leavingBot ? 'Leaving...' : 'Drawback Bot'}
              </button>
            );
          } else {
            return (
              <button
                onClick={handleSendBot}
                disabled={sendingBot}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  fontSize: '12px', fontWeight: 700, color: '#1D4ED8',
                  background: 'white', border: '2px solid #1D4ED8',
                  borderRadius: '5px', padding: '7px 14px',
                  boxShadow: '2px 2px 0 #1D4ED8',
                  cursor: 'pointer',
                  opacity: sendingBot ? 0.7 : 1,
                }}>
                🤖 {sendingBot 
                  ? 'Launching...' 
                  : (recallCode === 'done' || recallCode === 'fatal' || devQaCall?.status === 'COMPLETED' 
                    ? 'Re-launch Bot' 
                    : 'Launch Bot to Meeting')}
              </button>
            );
          }
        })()}

        {!devQaCall?.meet_url && (
          <p style={{ fontSize: '12px', color: '#6B7280', margin: 'auto 0' }}>
            Meet link will appear here once the calendar event is created.
          </p>
        )}
      </div>
    </div>
  );
};;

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

  const { data: calls = [] } = useQuery({
    queryKey: ['calls', id],
    queryFn: () => api.get(`/engagements/${id}/calls`).then(r => r.data),
    staleTime: 15_000,
    refetchInterval: engagement?.status === 'DEV_QA_SCHEDULED' ? 10000 : false,
  })

  const devQaCall = calls.find((c: any) =>
    c.call_type === 'DEV_QA' && c.status !== 'CANCELLED'
  )

  const { data: members = [] } = useQuery({
    queryKey: ['members', id],
    queryFn: () => getEngagementMembers(id).then(r => r.data),
    staleTime: 30_000,
  });

  const { data: botStatus, refetch: refetchBotStatus } = useQuery({
    queryKey: ['bot-status', id, devQaCall?.id],
    queryFn: () => getRecallBotStatus(id, devQaCall.id).then(r => r.data),
    enabled: !!devQaCall?.id,
    refetchInterval: devQaCall && devQaCall.status !== 'COMPLETED' ? 5000 : false,
  });

  const refreshCalls = () => {
    queryClient.invalidateQueries({ queryKey: ['calls', id] });
    queryClient.invalidateQueries({ queryKey: ['engagement', id] });
    refetchBotStatus();
  };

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
    { label: "Meetings", href: `/dashboard/engagements/${id}/meetings` },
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

      {engagement.status === "AWAITING_DOC_UPLOAD" && (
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
      )}

      {engagement.status === "DOC_ANALYSED" && (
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

      {engagement.status === "DOC_APPROVED" && (
        <div style={{
          textAlign: "center", padding: "32px 20px",
        }}>
          <div style={{ fontSize: "32px", marginBottom: "12px" }}>⏳</div>
          <p style={{
            fontWeight: 700, fontSize: "15px",
            color: "#0A0A0A", margin: "0 0 6px"
          }}>
            Waiting for Dev Q&amp;A scheduling approval
          </p>
          <p style={{
            fontSize: "13px", color: "#6B7280", margin: "0 0 20px"
          }}>
            Check the Approvals tab — the bot has suggested meeting times
          </p>
          <Link
            href={`/dashboard/engagements/${id}/approvals`}
            style={{
              fontSize: "13px", fontWeight: 700,
              background: "var(--brand)", color: "white",
              padding: "10px 20px",
              border: "var(--border)", borderRadius: "6px",
              boxShadow: "var(--shadow)",
              textDecoration: "none",
              display: "inline-block",
            }}
          >
            Review Approvals →
          </Link>
        </div>
      )}

      {(engagement?.status === 'DEV_QA_SCHEDULED' || engagement?.status === 'DEV_QA_DONE' || devQaCall) && (
        <DevQAScheduledBanner
          devQaCall={devQaCall}
          approvals={approvals}
          members={members}
          engagementId={id}
          botStatus={botStatus}
          onRefresh={refreshCalls}
        />
      )}

      {!["AWAITING_DOC_UPLOAD", "DOC_ANALYSED", "DOC_APPROVED", "DEV_QA_SCHEDULED", "DEV_QA_DONE"].includes(engagement.status) && (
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
