'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

const PERMISSIONS = [
  'Create and update Jira issues',
  'Read Confluence pages (requirement docs)',
  'Write Confluence pages (meeting summaries)',
  'Read your Jira project settings',
]

function ConnectContent() {
  const { token, setAuth } = useAuthStore()
  const searchParams = useSearchParams()
  const router = useRouter()
  const urlToken = searchParams.get('token')
  const [ready, setReady] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)

  useEffect(() => {
    const t = urlToken
    if (!t) { setReady(true); return }
    fetch(`${BASE}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${t}` },
    })
      .then((r) => r.json())
      .then((user) => {
        setAuth(t, user)
        if (user.onboarding_complete) router.replace('/dashboard')
      })
      .finally(() => setReady(true))
  }, [urlToken, setAuth, router])

  async function handleConnect() {
    if (!token) return
    setConnectError(null)
    try {
      const res = await fetch(`${BASE}/api/v1/auth/atlassian`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (data.auth_url) window.location.href = data.auth_url
    } catch {
      setConnectError('Failed to start Atlassian connection. Please try again.')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 w-full max-w-md p-10 text-center">
        <div className="w-12 h-12 bg-[#0052CC] rounded-xl flex items-center justify-center mx-auto mb-6">
          <span className="text-white font-bold text-xl">J</span>
        </div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Connect Atlassian
        </h2>
        <p className="text-sm text-gray-500 mb-8 leading-relaxed">
          SprintVoice needs access to your Jira and Confluence workspace
          to create tickets, track progress, and read requirement documents.
        </p>
        <div className="bg-gray-50 rounded-xl p-4 text-left mb-8 space-y-2">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
            What we'll access
          </p>
          {PERMISSIONS.map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm text-gray-600">
              <span className="text-green-500 font-bold">✓</span>
              {item}
            </div>
          ))}
        </div>
        {!ready ? (
          <div className="w-full bg-[#0052CC] text-white rounded-xl py-3 text-sm font-medium opacity-50 cursor-not-allowed">
            Loading...
          </div>
        ) : (
          <button
            onClick={handleConnect}
            className="block w-full bg-[#0052CC] text-white rounded-xl py-3 text-sm font-medium hover:bg-[#0043A8] transition-colors"
          >
            Connect Atlassian workspace
          </button>
        )}
        {connectError && (
          <p className="mt-3 text-xs text-red-500">{connectError}</p>
        )}
        <p className="mt-4 text-xs text-gray-400">
          You can disconnect at any time from account settings.
        </p>
      </div>
    </div>
  )
}

export default function ConnectAtlassianPage() {
  return (
    <Suspense>
      <ConnectContent />
    </Suspense>
  )
}
