import axios, { AxiosError } from "axios";
import { useAuthStore } from "@/store/auth";
import type {
  User,
  Engagement,
  DocStatus,
  UploadUrlResponse,
  ApprovalItem,
  MemoryResponse,
  EngagementDocument,
  EngagementMember,
  DirectoryUser,
  MemoryTimelineResponse,
} from "@/types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const api = axios.create({
  baseURL: `${BASE}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    if (err.response?.status === 401) {
      useAuthStore.getState().logout();
      if (typeof window !== "undefined") {
        window.location.href = "/login?error=session_expired";
      }
    }
    return Promise.reject(err);
  },
);

// Auth helpers — return URL strings, no fetch
export const getGoogleAuthUrl = () => `${BASE}/api/v1/auth/google`;
export const getAtlassianAuthUrl = () => `${BASE}/api/v1/auth/atlassian`;

// Auth
export const getMe = () => api.get<User>("/auth/me");
export const getMeWithToken = (token: string) =>
  axios.get<User>(`${BASE}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

// Engagements
export const listEngagements = () => api.get<Engagement[]>("/engagements");
export const getEngagement = (id: string) =>
  api.get<Engagement>(`/engagements/${id}`);
export const createEngagement = (data: {
  client_name: string;
  client_email: string;
  timezone: string;
  engagement_type: string;
  estimated_start: string;
  estimated_end: string;
}) => api.post<Engagement>("/engagements", data);

// Documents
export const getUploadUrl = (
  engagementId: string,
  format: string,
  filename: string,
) =>
  api.post<UploadUrlResponse>(
    `/engagements/${engagementId}/documents/upload-url`,
    { format, filename },
  );

export const uploadToStorage = async (
  uploadUrl: string,
  file: File,
): Promise<void> => {
  await axios.put(uploadUrl, file, {
    headers: { "Content-Type": file.type || "application/octet-stream" },
  });
};

export const triggerIngest = (
  engagementId: string,
  blobPath: string,
  bucketName: string,
  format: string,
) =>
  api.post(`/engagements/${engagementId}/documents/trigger-ingest`, {
    blob_path: blobPath,
    bucket_name: bucketName,
    format,
  });

export const getDocStatus = (engagementId: string) =>
  api.get<DocStatus>(`/engagements/${engagementId}/documents/status`);

// Users directory
export const listUsers = () => api.get<DirectoryUser[]>("/users");
export const getUsers = listUsers;
export const inviteUser = (data: { email: string; name: string }) =>
  api.post<DirectoryUser>("/users/invite", data);

// Memory
export const getMemory = (engagementId: string, search?: string) =>
  api.get<MemoryResponse>(`/engagements/${engagementId}/memory`, {
    params: search ? { search } : {},
  });

export const getMemoryTimeline = (engagementId: string) =>
  api.get<MemoryTimelineResponse>(
    `/engagements/${engagementId}/memory/timeline`,
  );

// Approvals
export const listApprovals = (engagementId?: string) =>
  api.get<ApprovalItem[]>("/approvals", {
    params: engagementId ? { engagement_id: engagementId } : {},
  });

export const getApprovals = (engagementId: string) =>
  listApprovals(engagementId);

export const resolveApproval = (
  itemId: string,
  action: "approve" | "reject" | "retry",
  payload?: Record<string, unknown> | string,
) =>
  api.patch(`/approvals/${itemId}`, {
    action,
    ...(typeof payload === "string" ? { note: payload } : payload),
  });

// Engagement actions
export const deleteEngagement = (id: string) =>
  api.delete(`/engagements/${id}`);

// Engagement members
export const addEngagementMember = (engId: string, userId: string) =>
  api.post(`/engagements/${engId}/members`, { user_id: userId });

export const removeEngagementMember = (engId: string, userId: string) =>
  api.delete(`/engagements/${engId}/members/${userId}`);

export const getEngagementMembers = (engId: string) =>
  api.get<EngagementMember[]>(`/engagements/${engId}/members`);

// Document list & re-analyse
export const getDocuments = (engId: string) =>
  api.get<EngagementDocument[]>(`/engagements/${engId}/documents`);

export const reanalyseDocument = (engId: string) =>
  api.post(`/engagements/${engId}/documents/re-analyse`);

// Schedule dev Q&A (creates Google Calendar event)
export interface ScheduleDevQAResponse {
  event_id: string;
  meet_url: string;
  scheduled_time: string;
}

export const scheduleDevQACall = (
  engId: string,
  data: { scheduled_time: string; duration_minutes: number },
) =>
  api.post<ScheduleDevQAResponse>(
    `/engagements/${engId}/schedule-dev-qa`,
    data,
  );

export const leaveDevQABot = (engId: string, sessionId: string) =>
  api.post(`/engagements/${engId}/calls/${sessionId}/leave-bot`);

export const getRecallBotStatus = (engId: string, sessionId: string) =>
  api.get(`/engagements/${engId}/calls/${sessionId}/bot-status`);
