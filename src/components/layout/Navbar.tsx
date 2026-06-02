'use client'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'
import { LogOut } from 'lucide-react'

export function Navbar() {
  const { user, logout } = useAuthStore()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  const initials = user?.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? 'PM'

  return (
    <nav className="bg-white border-b-2 border-[var(--line-orange)] px-6 py-3 flex items-center justify-between">
      <span className="text-lg font-black text-[#0A0A0A] tracking-tight">
        SprintVoice
      </span>
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold text-[#0A0A0A] hidden sm:block">{user?.name}</span>
        <div className="w-8 h-8 rounded-full bg-[var(--brand)] border-2 border-[var(--line-orange)] text-white text-xs font-bold flex items-center justify-center shadow-[1px_1px_0px_var(--line-orange)]">
          {initials}
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-xs font-bold text-[#0A0A0A] bg-white border-[1.5px] border-[var(--line-orange)] rounded-[4px] px-3 py-1.5 shadow-[2px_2px_0px_var(--line-orange)] hover:bg-[#F5F4F0] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_var(--line-orange)] transition-all cursor-pointer"
        >
          <LogOut size={13} />
          <span className="hidden sm:block">Sign out</span>
        </button>
      </div>
    </nav>
  )
}
