"use client";
import { useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getUploadUrl,
  uploadToStorage,
  triggerIngest,
  getDocuments,
  reanalyseDocument,
  getApprovals,
} from "@/lib/api";
import type { EngagementDocument, ApprovalItem } from "@/types";
import { Upload, FileText, CheckCircle, AlertCircle, Loader } from "lucide-react";
import { clsx } from "clsx";

// ── Helpers ────────────────────────────────────────────────────
function detectFormat(filename: string): "pdf" | "docx" | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".docx")) return "docx";
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// ── Doc tile ────────────────────────────────────────────────────
function DocTile({
  doc,
  engagementId,
  pendingCount,
  onRetry,
}: {
  doc: EngagementDocument;
  engagementId: string;
  pendingCount: number;
  onRetry: (docId: string) => void;
}) {
  const router = useRouter();

  const fileIcon =
    doc.format === "pdf" ? (
      <div
        style={{
          width: "44px",
          height: "52px",
          background: "#FEE2E2",
          border: "var(--border)",
          borderRadius: "6px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: "10px", fontWeight: 800, color: "#991B1B" }}>
          PDF
        </span>
      </div>
    ) : (
      <div
        style={{
          width: "44px",
          height: "52px",
          background: "#DBEAFE",
          border: "var(--border)",
          borderRadius: "6px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <span style={{ fontSize: "10px", fontWeight: 800, color: "#1E40AF" }}>
          DOC
        </span>
      </div>
    );

  const statusStyle =
    doc.status === "COMPLETE"
      ? { background: "#DCFCE7", color: "#166534", borderColor: "#16A34A" }
      : doc.status === "FAILED"
        ? { background: "#FEE2E2", color: "#991B1B", borderColor: "#DC2626" }
        : { background: "#FEF9C3", color: "#854D0E", borderColor: "#CA8A04" };

  return (
    <div
      onClick={() =>
        router.push(`/dashboard/engagements/${engagementId}/analysis`)
      }
      style={{
        display: "flex",
        alignItems: "center",
        gap: "14px",
        padding: "14px 16px",
        border: "var(--border)",
        borderRadius: "8px",
        background: "white",
        boxShadow: "var(--shadow)",
        cursor: "pointer",
        position: "relative",
        transition: "transform 0.1s, box-shadow 0.1s",
        marginBottom: "8px",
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
      {fileIcon}

      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "#0A0A0A",
            margin: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {doc.filename}
        </p>
        <p style={{ fontSize: "11px", color: "#6B7280", margin: "3px 0 0" }}>
          {doc.format.toUpperCase()}
          {doc.chunks_written > 0 && ` · ${doc.chunks_written} memory chunks`}
          {" · "}
          {new Date(doc.created_at).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
        {doc.project_name && doc.project_name !== "Unknown" && (
          <p
            style={{
              fontSize: "11px",
              color: "var(--brand)",
              margin: "3px 0 0",
              fontWeight: 600,
            }}
          >
            {doc.project_name}
          </p>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: "6px",
        }}
      >
        <span
          style={{
            fontSize: "10px",
            fontWeight: 700,
            padding: "3px 8px",
            borderRadius: "4px",
            border: `1.5px solid ${statusStyle.borderColor}`,
            background: statusStyle.background,
            color: statusStyle.color,
          }}
        >
          {doc.status === "COMPLETE"
            ? "✓ Analysed"
            : doc.status === "FAILED"
              ? "✗ Failed"
              : "⟳ Processing"}
        </span>

        {doc.status === "COMPLETE" && pendingCount > 0 && (
          <span
            style={{
              fontSize: "10px",
              fontWeight: 700,
              padding: "3px 8px",
              background: "#FEE2E2",
              color: "#991B1B",
              border: "1.5px solid #DC2626",
              borderRadius: "4px",
            }}
          >
            {pendingCount} pending approval{pendingCount > 1 ? "s" : ""}
          </span>
        )}

        {doc.status === "COMPLETE" && (
          <span
            style={{ fontSize: "11px", color: "var(--brand)", fontWeight: 600 }}
          >
            View analysis →
          </span>
        )}

        {doc.status === "FAILED" && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRetry(doc.id);
            }}
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "4px 10px",
              background: "var(--brand)",
              color: "white",
              border: "1.5px solid var(--line-orange)",
              borderRadius: "4px",
              boxShadow: "2px 2px 0 var(--line-orange)",
              cursor: "pointer",
            }}
          >
            ↻ Retry
          </button>
        )}
      </div>
    </div>
  );
}

// ── Back button ──────────────────────────────────────────────────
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

// ── Main page ───────────────────────────────────────────────────
export default function UploadPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: docs = [], error: docsError } = useQuery<EngagementDocument[]>({
    queryKey: ["documents", id],
    queryFn: async () => {
      const res = await getDocuments(id);
      console.log("Documents response:", res.data);
      return res.data;
    },
    staleTime: 10_000,
    refetchInterval: 5000,
  });

  const { data: approvals = [] } = useQuery<ApprovalItem[]>({
    queryKey: ["approvals", id],
    queryFn: () => getApprovals(id).then((r) => r.data),
    staleTime: 30_000,
  });

  const pendingCount = approvals.filter((a) => a.status === "PENDING").length;

  const handleFile = (f: File) => {
    const fmt = detectFormat(f.name);
    if (!fmt) {
      setError("Only PDF and DOCX files are supported.");
      setFile(null);
      return;
    }
    setError("");
    setFile(f);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    const format = detectFormat(file.name);
    if (!format) {
      setError("Only PDF and DOCX files are supported.");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const { data: urlData } = await getUploadUrl(id, format, file.name);
      if (!urlData.upload_url) throw new Error("No upload URL returned");
      await uploadToStorage(urlData.upload_url, file);
      await triggerIngest(id, urlData.blob_path, `documents-${id}`, format);
      setUploaded(true);
      queryClient.invalidateQueries({ queryKey: ["documents", id] });
    } catch {
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleRetry = async (_docId: string) => {
    try {
      await reanalyseDocument(id);
      queryClient.invalidateQueries({ queryKey: ["documents", id] });
    } catch {
      alert("Failed to trigger re-analysis. Please try again.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <BackButton />

      {/* Upload section */}
      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <FileText size={18} className="text-[var(--brand)]" />
          <h3 className="text-base font-semibold text-gray-900">
            Upload Requirement Document
          </h3>
        </div>
        <p className="text-sm text-gray-400 mb-5">
          Upload your client's project brief. The AI will extract goals, scope,
          constraints, and open questions automatically.
        </p>

        <div className="flex gap-2 mb-5">
          {["PDF", "DOCX"].map((fmt) => (
            <span
              key={fmt}
              className="text-xs px-2.5 py-1 bg-gray-100 text-gray-500 rounded-full font-medium"
            >
              {fmt}
            </span>
          ))}
        </div>

        {!uploaded ? (
          <div className="flex flex-col gap-4">
            <div
              onDrop={onDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onClick={() => fileRef.current?.click()}
              className={clsx(
                "border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors",
                isDragging
                  ? "border-[var(--brand)]/40 bg-[var(--brand)]/5"
                  : "border-gray-200 hover:border-gray-300",
              )}
            >
              <Upload size={28} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm font-medium text-gray-500">
                {file
                  ? file.name
                  : "Drop your document here or click to browse"}
              </p>
              {file && (
                <p className="text-xs text-gray-400 mt-1">
                  {formatBytes(file.size)} ·{" "}
                  {(detectFormat(file.name) ?? "").toUpperCase()}
                </p>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 p-3 bg-red-50 rounded-xl">
                <AlertCircle size={15} />
                {error}
              </div>
            )}

            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="flex items-center justify-center gap-2 bg-[var(--brand)] text-white rounded-xl py-2.5 text-sm font-medium hover:bg-[var(--brand-dark)] disabled:opacity-40 transition-colors"
            >
              {uploading ? (
                <>
                  <Loader size={15} className="animate-spin" /> Uploading...
                </>
              ) : (
                <>
                  <Upload size={15} /> Upload & Analyse
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-100 text-green-700">
            <CheckCircle size={18} className="flex-shrink-0" />
            <div>
              <p className="text-sm font-medium">
                Document uploaded successfully
              </p>
              <p className="text-xs text-green-600 mt-0.5">
                AI analysis is running. Results will appear below in ~30
                seconds.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Uploaded documents section */}
      <div>
        <h3
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "#0A0A0A",
            margin: "0 0 12px",
          }}
        >
          Uploaded documents
        </h3>

        {docsError && (
          <p style={{ color: '#DC2626', fontSize: '12px', padding: '8px' }}>
            Error loading documents: {(docsError as Error).message}
          </p>
        )}
        {docs.length === 0 ? (
          <div
            style={{
              padding: "24px",
              textAlign: "center",
              border: "2px dashed #D1D5DB",
              borderRadius: "8px",
              color: "#9CA3AF",
              fontSize: "13px",
            }}
          >
            No documents uploaded yet.
          </div>
        ) : (
          docs.map((doc) => (
            <DocTile
              key={doc.id}
              doc={doc}
              engagementId={id}
              pendingCount={pendingCount}
              onRetry={handleRetry}
            />
          ))
        )}
      </div>
    </div>
  );
}
