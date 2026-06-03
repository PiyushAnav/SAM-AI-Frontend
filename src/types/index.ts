export type UserRole = "INTERNAL_PM" | "INTERNAL_DEV" | "SYSTEM_OWNER";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  onboarding_complete: boolean;
}

export type EngagementStatus =
  | "AWAITING_DOC_UPLOAD"
  | "DOC_ANALYSED"
  | "DOC_APPROVED"
  | "AWAITING_KICKOFF"
  | "DEVS_CONFIRMED"
  | "DISCUSSION_SCHEDULED"
  | "KICKOFF_SCHEDULED"
  | "KICKOFF_COMPLETE"
  | "JIRA_READY"
  | "ACTIVE"
  | "COMPLETE"
  | "DEV_QA_SCHEDULED"
  | "DEV_QA_DONE";

export type DocumentFormat = "pdf" | "docx" | "gdoc" | "confluence" | "text";
export type DocumentStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETE"
  | "FAILED"
  | "AWAITING_UPLOAD";

export interface EngagementDocument {
  id: string;
  engagement_id: string;
  filename: string;
  format: DocumentFormat;
  status: DocumentStatus;
  chunks_written: number;
  created_at: string;
  error_message: string | null;
  project_name?: string | null;
}

export interface EngagementMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  joined_at: string;
}

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface MemoryTimelineEvent {
  date: string;
  call_type: string;
  label: string;
  chunk_count: number;
  preview: string;
}

export interface MemoryTimelineResponse {
  events: MemoryTimelineEvent[];
  total_chunks: number;
}

export interface Engagement {
  id: string;
  client_name: string;
  client_email: string;
  timezone: string;
  engagement_type: string;
  status: EngagementStatus;
  jira_project_id: string | null;
  memory_namespace: string;
  created_at: string;
  updated_at: string;
}

export interface DocAnalysis {
  project_name: string;
  executive_summary: string;
  goals: string[];
  target_users: string[];
  scope_in: string[];
  scope_out: string[];
  constraints: string[];
  integrations: string[];
  timeline: string | null;
  budget_range: string | null;
  success_metrics: string[];
  open_questions: string[];
  key_stakeholders: string[];
}

export interface DocStatus {
  status: "PENDING" | "PROCESSING" | "COMPLETE" | "FAILED";
  doc_analysis: DocAnalysis | null;
  chunks_written: number;
  format: string;
  created_at: string | null;
  error_message: string | null;
}

export interface UploadUrlResponse {
  upload_url: string;
  expires_at: string;
  blob_path: string;
}

export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "AUTO_APPROVED"
  | "REJECTED"
  | "ESCALATED";

export type ApprovalItemType =
  | "REQUIREMENTS_SUMMARY"
  | "JIRA_BATCH"
  | "DEV_QUESTION"
  | "CLIENT_UPDATE"
  | "LOW_CONF_ANSWER"
  | "SCOPE_CHANGE"
  | "DEV_SUGGESTION"
  | "DEV_QA_SUGGESTION"
  | "DEV_QA_COMPLETED"
  | "DEV_NOMINATION_NEEDED";

export interface ApprovalItem {
  id: string;
  engagement_id: string;
  item_type: ApprovalItemType;
  status: ApprovalStatus;
  confidence: number | null;
  payload_json: Record<string, unknown>;
  pm_note: string | null;
  sla_remaining_seconds: number;
  created_at: string;
}

export interface MemoryChunk {
  id: string;
  chunk_text: string;
  call_type: string;
  speaker: string | null;
  similarity: number;
}

export interface MemoryResponse {
  summary: string;
  chunks: MemoryChunk[];
  token_count: number;
}
