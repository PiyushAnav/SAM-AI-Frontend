"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createEngagement } from "@/lib/api";
import { ArrowLeft } from "lucide-react";

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Kolkata",
  "Europe/London",
];
const ENG_TYPES = [
  "AI Build",
  "Salesforce",
  "Custom Dev",
  "Web App",
  "Mobile App",
  "Other",
];

export default function NewEngagementPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    client_name: "",
    client_email: "",
    timezone: "UTC",
    engagement_type: "AI Build",
    estimated_start: "",
    estimated_end: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !form.client_name ||
      !form.client_email ||
      !form.estimated_start ||
      !form.estimated_end
    ) {
      setError("All fields are required");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await createEngagement({
        ...form,
        estimated_start: new Date(form.estimated_start).toISOString(),
        estimated_end: new Date(form.estimated_end).toISOString(),
      });
      router.push(`/dashboard/engagements/${res.data.id}`);
    } catch {
      setError("Failed to create engagement. Please try again.");
      setLoading(false);
    }
  };

  const inputClass = "bru-input";

  return (
    <div className="max-w-xl">
      <button
        onClick={() => router.push("/dashboard")}
        className="flex items-center gap-1.5 text-sm font-bold text-gray-700 hover:text-black mb-6 transition-colors"
      >
        <ArrowLeft size={15} /> Back
      </button>

      <div className="bru-card-lg p-10">
        <h1 className="text-2xl font-black text-gray-900 mb-1 tracking-tight">
          New engagement
        </h1>
        <p className="text-sm font-medium text-gray-500 mb-8">
          Set up a new client project for the AI bot to manage.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              Client name
            </label>
            <input
              type="text"
              value={form.client_name}
              onChange={(e) => set("client_name", e.target.value)}
              className={inputClass}
              placeholder="Acme Corp"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-800 mb-2">
              Client email
            </label>
            <input
              type="email"
              value={form.client_email}
              onChange={(e) => set("client_email", e.target.value)}
              className={inputClass}
              placeholder="pm@acmecorp.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                Timezone
              </label>
              <select
                value={form.timezone}
                onChange={(e) => set("timezone", e.target.value)}
                className={inputClass}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz}>{tz}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                Type
              </label>
              <select
                value={form.engagement_type}
                onChange={(e) => set("engagement_type", e.target.value)}
                className={inputClass}
              >
                {ENG_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                Start date
              </label>
              <input
                type="date"
                value={form.estimated_start}
                onChange={(e) => set("estimated_start", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-800 mb-2">
                End date
              </label>
              <input
                type="date"
                value={form.estimated_end}
                onChange={(e) => set("estimated_end", e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {error && <p className="text-sm font-bold text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="bru-btn bru-btn-primary w-full disabled:opacity-50 mt-2"
          >
            {loading ? "Creating..." : "Create engagement"}
          </button>
        </form>
      </div>
    </div>
  );
}
