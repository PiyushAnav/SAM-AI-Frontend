"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getEngagementMembers,
  addEngagementMember,
  removeEngagementMember,
  getUsers,
  inviteUser,
} from "@/lib/api";
import type { EngagementMember, DirectoryUser } from "@/types";

export default function TeamPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [newDevName, setNewDevName] = useState("");
  const [inviting, setInviting] = useState(false);

  const { data: members = [] } = useQuery<EngagementMember[]>({
    queryKey: ["members", id],
    queryFn: () => getEngagementMembers(id).then((r) => r.data),
  });

  const { data: allUsers = [] } = useQuery<DirectoryUser[]>({
    queryKey: ["users"],
    queryFn: () => getUsers().then((r) => r.data),
  });

  const memberIds = new Set(members.map((m) => m.id));
  const lowered = search.toLowerCase();
  const available = allUsers.filter(
    (u) =>
      !memberIds.has(u.id) &&
      (u.name?.toLowerCase().includes(lowered) ||
        u.email?.toLowerCase().includes(lowered)),
  );

  const addDev = async (userId: string) => {
    setAdding(true);
    try {
      await addEngagementMember(id, userId);
      queryClient.invalidateQueries({ queryKey: ["members", id] });
    } catch {
      alert("Failed to add team member.");
    } finally {
      setAdding(false);
    }
  };

  const removeDev = async (userId: string) => {
    try {
      await removeEngagementMember(id, userId);
      queryClient.invalidateQueries({ queryKey: ["members", id] });
    } catch {
      alert("Failed to remove team member.");
    }
  };

  const inviteByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!search || !newDevName) return;
    setInviting(true);
    try {
      const res = await inviteUser({ email: search, name: newDevName });
      const newUser = res.data;
      await addEngagementMember(id, newUser.id);
      queryClient.invalidateQueries({ queryKey: ["members", id] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setSearch("");
      setNewDevName("");
    } catch {
      alert("Failed to invite collaborator.");
    } finally {
      setInviting(false);
    }
  };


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

      {/* Current team */}
      <div
        style={{
          border: "var(--border)",
          borderRadius: "8px",
          overflow: "hidden",
          marginBottom: "16px",
          boxShadow: "var(--shadow)",
        }}
      >
        <div
          style={{
            padding: "12px 16px",
            background: "var(--brand)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ fontSize: "13px", fontWeight: 700, color: "white" }}>
            Current team ({members.length})
          </span>
        </div>
        {members.length === 0 ? (
          <div
            style={{
              padding: "24px",
              textAlign: "center",
              color: "#9CA3AF",
              fontSize: "13px",
            }}
          >
            No team members added yet.
          </div>
        ) : (
          members.map((member) => (
            <div
              key={member.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 16px",
                borderBottom: "1px solid #F3F4F6",
                background: "white",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: "#FFF0E6",
                  border: "var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "var(--brand)",
                  flexShrink: 0,
                }}
              >
                {member.name?.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "#0A0A0A",
                    margin: 0,
                  }}
                >
                  {member.name}
                </p>
                <p
                  style={{
                    fontSize: "11px",
                    color: "#6B7280",
                    margin: "1px 0 0",
                  }}
                >
                  {member.email} · {member.role}
                </p>
              </div>
              <button
                onClick={() => removeDev(member.id)}
                style={{
                  background: "none",
                  border: "1.5px solid #D1D5DB",
                  borderRadius: "4px",
                  padding: "4px 10px",
                  fontSize: "11px",
                  color: "#6B7280",
                  cursor: "pointer",
                  transition: "all 0.1s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "#DC2626";
                  e.currentTarget.style.color = "#DC2626";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#D1D5DB";
                  e.currentTarget.style.color = "#6B7280";
                }}
              >
                Remove
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add devs */}
      <div
        style={{
          border: "var(--border)",
          borderRadius: "8px",
          overflow: "hidden",
          boxShadow: "var(--shadow)",
        }}
      >
        <div style={{ padding: "12px 16px", background: "var(--brand)" }}>
          <span style={{ fontSize: "13px", fontWeight: 700, color: "white" }}>
            Add team members
          </span>
        </div>
        <div
          style={{ padding: "12px 16px", borderBottom: "1px solid #F3F4F6" }}
        >
          <input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 12px",
              border: "var(--border)",
              borderRadius: "6px",
              fontSize: "13px",
              outline: "none",
            }}
          />
        </div>
        {available.length === 0 ? (
          search && search.includes("@") ? (
            <form
              onSubmit={inviteByEmail}
              style={{
                padding: "16px",
                background: "white",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <p style={{ fontSize: "13px", fontWeight: 700, color: "#374151", margin: 0 }}>
                Add as external collaborator
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "11px", fontWeight: 600, color: "#6B7280" }}>
                  Email
                </label>
                <input
                  disabled
                  value={search}
                  style={{
                    padding: "8px 12px",
                    border: "2px solid #E5E7EB",
                    borderRadius: "6px",
                    fontSize: "13px",
                    background: "#F9FAFB",
                    color: "#6B7280",
                  }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={{ fontSize: "11px", fontWeight: 600, color: "#6B7280" }}>
                  Name
                </label>
                <input
                  placeholder="Enter collaborator's name..."
                  required
                  value={newDevName}
                  onChange={(e) => setNewDevName(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    border: "var(--border)",
                    borderRadius: "6px",
                    fontSize: "13px",
                    outline: "none",
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={inviting}
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  padding: "8px 14px",
                  background: "var(--brand)",
                  color: "white",
                  border: "var(--border)",
                  borderRadius: "5px",
                  boxShadow: "var(--shadow)",
                  cursor: "pointer",
                  alignSelf: "flex-start",
                  marginTop: "4px",
                }}
              >
                {inviting ? "Inviting..." : "Invite & Add to Team"}
              </button>
            </form>
          ) : (
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                color: "#9CA3AF",
                fontSize: "13px",
              }}
            >
              {search
                ? "No users match your search."
                : "All team members already added."}
            </div>
          )
        ) : (
          available.map((user) => (
            <div
              key={user.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 16px",
                borderBottom: "1px solid #F3F4F6",
                background: "white",
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  background: "#F3F4F6",
                  border: "var(--border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#6B7280",
                  flexShrink: 0,
                }}
              >
                {user.name?.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <p
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#0A0A0A",
                    margin: 0,
                  }}
                >
                  {user.name}
                </p>
                <p
                  style={{
                    fontSize: "11px",
                    color: "#6B7280",
                    margin: "1px 0 0",
                  }}
                >
                  {user.email} · {user.role}
                </p>
              </div>
              <button
                onClick={() => addDev(user.id)}
                disabled={adding}
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  padding: "6px 14px",
                  background: "var(--brand)",
                  color: "white",
                  border: "var(--border)",
                  borderRadius: "5px",
                  boxShadow: "var(--shadow)",
                  cursor: "pointer",
                  transition: "transform 0.1s, box-shadow 0.1s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translate(-1px,-1px)";
                  e.currentTarget.style.boxShadow = "3px 3px 0 var(--line-orange)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translate(0,0)";
                  e.currentTarget.style.boxShadow = "var(--shadow)";
                }}
              >
                + Add
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
