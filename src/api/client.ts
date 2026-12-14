export interface AuthUser {
  id: string
  email: string
  display_name: string
  is_minor: boolean
  theme_preference: string
  onboarding_completed: boolean
  wellbeing_goals: string[]
  preferred_check_in_focus: string | null
  ai_boundary_acknowledged: boolean
  privacy_analytics_consent: boolean
  counsellor_share_consent: boolean
  created_at: string
}

export interface RegisterPayload {
  display_name: string
  email: string
  password: string
  date_of_birth: string
  terms_accepted: boolean
  guardian_consent_confirmed: boolean
  guardian_email: string | null
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ProfileUpdatePayload {
  display_name?: string
  theme_preference?: string
  wellbeing_goals?: string[]
  preferred_check_in_focus?: string | null
  privacy_analytics_consent?: boolean
  counsellor_share_consent?: boolean
}

export interface OnboardingPayload {
  display_name?: string
  wellbeing_goals: string[]
  preferred_check_in_focus?: string | null
  ai_boundary_acknowledged: boolean
  privacy_analytics_consent: boolean
  skipped_optional: boolean
}

export interface AuthMessageResponse {
  message: string
  email_delivery_configured?: boolean | null
}

export interface CheckInItem {
  id: string
  mood_id: string
  intensity: number
  note: string | null
  recorded_at: string
  created_at: string
  updated_at: string
}

export interface JournalItem {
  id: string
  title: string | null
  content: string
  mood_tag: string | null
  is_private: boolean
  created_at: string
  updated_at: string
}

export interface InsightsData {
  range: '7d' | '30d'
  analytics_consent_enabled: boolean
  total_checkins: number
  range_checkins: number
  most_common_mood: string | null
  average_intensity: number | null
  last_checkin_at: string | null
  insufficient_data: boolean
  summary_note: string
  daily_trend: Array<{
    label: string
    date: string
    average_intensity: number
    count: number
  }>
  mood_distribution: Array<{
    mood_id: string
    count: number
    percentage: number
  }>
  recurring_themes: Array<{
    theme: string
    mentions: number
    disclaimer: string
  }>
  recent_reflections: CheckInItem[]
}

export interface CompanionStatus {
  configured: boolean
  mode: 'ai_provider' | 'local_reflection'
  status_label: string
  provider: string | null
  model: string | null
  boundary_notice: string
}

export interface ConversationItem {
  id: string
  title: string
  created_at: string
  updated_at: string
}

export interface CompanionMessageItem {
  id: string
  conversation_id: string
  role: 'user' | 'assistant'
  content: string
  safety_flagged: boolean
  provider: string | null
  created_at: string
}

export interface RecoverySessionItem {
  id: string
  activity_type: 'breathing' | 'grounding' | 'relaxation' | 'unclench'
  technique_name: string
  duration_seconds: number
  notes: string | null
  completed_at: string
}

export interface RecoverySummary {
  total_sessions: number
  total_minutes: number
  sessions: RecoverySessionItem[]
}

export interface SupportResourceItem {
  id: string
  category: 'emergency' | 'institutional' | 'trusted_circle' | 'clinical_guidance'
  title: string
  description: string
  contact_label: string
  phone_or_action: string | null
  verified_scope: string
}

export interface SupportResourcesData {
  ai_vs_human_notice: string
  emergency_guidance: string
  resources: SupportResourceItem[]
}

export interface GratitudeNote {
  id: string
  text: string
  kind: 'gratitude' | 'purpose' | 'intention'
  created_at: string
}

export interface InnerSpaceReflectionItem {
  id: string
  chapter_id: string
  prompt_question: string
  reflection_text: string
  created_at: string
  updated_at: string
}

export interface InnerSpaceData {
  last_chapter_id: string
  completed_chapters: string[]
  audio_enabled: boolean
  audio_preset: string
  seven_min_sessions: number
  gratitude_items: GratitudeNote[]
  reflections: InnerSpaceReflectionItem[]
  updated_at: string
}

export class ApiRequestError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || ''
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
let inMemoryCsrfToken: string | null = null

function getCsrfToken(): string | null {
  if (inMemoryCsrfToken) return inMemoryCsrfToken
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)mindcare_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const record = payload as Record<string, unknown>
  const detail = record.detail
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as Record<string, unknown> | undefined
    if (first && typeof first.msg === 'string') {
      return first.msg.replace(/^Value error,\s*/i, '')
    }
  }
  if (typeof record.message === 'string' && record.message.trim()) {
    return record.message
  }
  return fallback
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase()
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (UNSAFE_METHODS.has(method)) {
    const csrf = getCsrfToken()
    if (csrf) {
      headers.set('X-CSRF-Token', csrf)
    }
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      method,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new ApiRequestError(
      'Unable to reach the MindCare server. Please check that the backend API is running.',
      0
    )
  }

  const headerCsrf = response.headers.get('X-CSRF-Token')
  if (headerCsrf) {
    inMemoryCsrfToken = headerCsrf
  }

  if (response.status === 204) {
    return undefined as T
  }

  let data: unknown = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    throw new ApiRequestError(
      extractErrorMessage(data, `Request failed (${response.status}).`),
      response.status
    )
  }

  return data as T
}

// Auth
export const fetchCurrentUser = () => apiRequest<AuthUser>('/api/auth/me')
export const registerAccount = (payload: RegisterPayload) =>
  apiRequest<AuthUser>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) })
export const loginAccount = (payload: LoginPayload) =>
  apiRequest<AuthUser>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) })
export const logoutAccount = async () => {
  try {
    return await apiRequest<AuthMessageResponse>('/api/auth/logout', { method: 'POST' })
  } finally {
    inMemoryCsrfToken = null
  }
}
export const requestPasswordReset = (email: string) =>
  apiRequest<AuthMessageResponse>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
export const confirmPasswordReset = (token: string, newPassword: string) =>
  apiRequest<AuthMessageResponse>('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, new_password: newPassword }),
  })

// Users & Privacy
export const updateMyProfile = (payload: ProfileUpdatePayload) =>
  apiRequest<AuthUser>('/api/users/me', { method: 'PATCH', body: JSON.stringify(payload) })
export const completeOnboarding = (payload: OnboardingPayload) =>
  apiRequest<AuthUser>('/api/users/me/onboarding', { method: 'POST', body: JSON.stringify(payload) })
export const changeMyPassword = (currentPassword: string, newPassword: string) =>
  apiRequest<AuthMessageResponse>('/api/users/me/change-password', {
    method: 'POST',
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  })
export const exportMyData = () => apiRequest<Record<string, unknown>>('/api/users/me/export')
export const deleteMyAccount = (password: string, confirmPhrase: string) =>
  apiRequest<AuthMessageResponse>('/api/users/me', {
    method: 'DELETE',
    body: JSON.stringify({ password, confirm_phrase: confirmPhrase }),
  })

// Emotion Studio
export const listCheckIns = (days?: number) =>
  apiRequest<CheckInItem[]>(days ? `/api/checkins?days=${days}` : '/api/checkins')
export const createCheckIn = (payload: {
  mood_id: string
  intensity: number
  note?: string | null
  recorded_at?: string
}) => apiRequest<CheckInItem>('/api/checkins', { method: 'POST', body: JSON.stringify(payload) })
export const updateCheckIn = (
  id: string,
  payload: { mood_id?: string; intensity?: number; note?: string | null }
) =>
  apiRequest<CheckInItem>(`/api/checkins/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
export const deleteCheckIn = (id: string) =>
  apiRequest<void>(`/api/checkins/${id}`, { method: 'DELETE' })

// Private Journal
export const listJournalEntries = (q?: string, moodTag?: string) => {
  const params = new URLSearchParams()
  if (q && q.trim()) params.set('q', q.trim())
  if (moodTag && moodTag.trim()) params.set('mood_tag', moodTag.trim())
  const qs = params.toString()
  return apiRequest<JournalItem[]>(qs ? `/api/journal?${qs}` : '/api/journal')
}
export const createJournalEntry = (payload: {
  title?: string | null
  content: string
  mood_tag?: string | null
}) => apiRequest<JournalItem>('/api/journal', { method: 'POST', body: JSON.stringify(payload) })
export const updateJournalEntry = (
  id: string,
  payload: { title?: string | null; content?: string; mood_tag?: string | null }
) =>
  apiRequest<JournalItem>(`/api/journal/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
export const deleteJournalEntry = (id: string) =>
  apiRequest<void>(`/api/journal/${id}`, { method: 'DELETE' })
export const exportJournalEntries = () =>
  apiRequest<{ exported_at: string; entries: JournalItem[] }>('/api/journal/export')

// Emotional Echo
export const fetchInsights = (range: '7d' | '30d') =>
  apiRequest<InsightsData>(`/api/insights?range=${range}`)

// AI Companion
export const fetchCompanionStatus = () => apiRequest<CompanionStatus>('/api/companion/status')
export const listConversations = () => apiRequest<ConversationItem[]>('/api/companion/conversations')
export const createConversation = (title?: string) =>
  apiRequest<ConversationItem>('/api/companion/conversations', {
    method: 'POST',
    body: JSON.stringify(title ? { title } : {}),
  })
export const getConversation = (id: string) =>
  apiRequest<{ conversation: ConversationItem; messages: CompanionMessageItem[] }>(
    `/api/companion/conversations/${id}`
  )
export const deleteConversation = (id: string) =>
  apiRequest<void>(`/api/companion/conversations/${id}`, { method: 'DELETE' })
export const sendCompanionMessage = (conversationId: string, content: string) =>
  apiRequest<{ user_message: CompanionMessageItem; assistant_message: CompanionMessageItem }>(
    `/api/companion/conversations/${conversationId}/messages`,
    { method: 'POST', body: JSON.stringify({ content }) }
  )

// Recovery & Support
export const listRecoverySessions = () => apiRequest<RecoverySummary>('/api/recovery/sessions')
export const logRecoverySession = (payload: {
  activity_type: 'breathing' | 'grounding' | 'relaxation' | 'unclench'
  technique_name: string
  duration_seconds: number
  notes?: string | null
}) =>
  apiRequest<RecoverySessionItem>('/api/recovery/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
export const fetchSupportResources = () => apiRequest<SupportResourcesData>('/api/support/resources')

// Inner Space
export const fetchInnerSpace = () => apiRequest<InnerSpaceData>('/api/inner-space')
export const updateInnerSpace = (payload: {
  last_chapter_id?: string
  completed_chapters?: string[]
  audio_enabled?: boolean
  audio_preset?: string
  increment_seven_min?: boolean
  gratitude_items?: GratitudeNote[]
}) =>
  apiRequest<InnerSpaceData>('/api/inner-space', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
export const createInnerSpaceReflection = (payload: {
  chapter_id: string
  prompt_question: string
  reflection_text: string
}) =>
  apiRequest<InnerSpaceReflectionItem>('/api/inner-space/reflections', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
export const deleteInnerSpaceReflection = (id: string) =>
  apiRequest<void>(`/api/inner-space/reflections/${id}`, { method: 'DELETE' })
