import { create } from 'zustand'
import type { Engagement } from '@/types'

interface EngagementState {
  engagements: Engagement[]
  activeEngagement: Engagement | null
  setEngagements: (engagements: Engagement[]) => void
  setActiveEngagement: (engagement: Engagement | null) => void
}

export const useEngagementStore = create<EngagementState>((set) => ({
  engagements: [],
  activeEngagement: null,
  setEngagements: (engagements) => set({ engagements }),
  setActiveEngagement: (engagement) => set({ activeEngagement: engagement }),
}))
