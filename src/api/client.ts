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


// Public demo mode: the showcase works entirely in this browser and does not require
// Render, PostgreSQL, SMTP, or paid AI services. Do not use this mode for sensitive data.
const DEMO_MODE = true
const DEMO_DATA_KEY = 'mindcare_demo_data_v1'

type DemoStore = Record<string, any>
function readDemoStore(): DemoStore {
  try { return JSON.parse(localStorage.getItem(DEMO_DATA_KEY) || '{}') as DemoStore } catch { return {} }
}
function writeDemoStore(store: DemoStore) {
  try { localStorage.setItem(DEMO_DATA_KEY, JSON.stringify(store)) } catch { /* storage may be unavailable */ }
}
function demoId() { return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}` }
function demoNow() { return new Date().toISOString() }
function demoUser(): AuthUser {
  try {
    const value = localStorage.getItem('mindcare_demo_user')
    if (value) return JSON.parse(value) as AuthUser
  } catch { /* ignore */ }
  return {
    id: 'demo-guest', email: 'guest@mindcare.demo', display_name: 'Guest', is_minor: false,
    theme_preference: 'ember', onboarding_completed: true, wellbeing_goals: [],
    preferred_check_in_focus: null, ai_boundary_acknowledged: true,
    privacy_analytics_consent: false, counsellor_share_consent: false, created_at: demoNow(),
  }
}
function localReflection(message: string) {
  const text = message.toLowerCase()
  if (/(suicid|kill myself|self harm|hurt myself)/.test(text)) {
    return 'I’m really glad you told me. I’m a local reflection demo, not an emergency service. If you may be in immediate danger, contact local emergency services (112 in India) and reach out to someone you trust right now.'
  }
  if (/(anxious|anxiety|panic|stress|overwhelm)/.test(text)) {
    return 'That sounds like a lot to hold. Try taking one slow breath, then name just one thing that feels most important right now. What is one small next step that feels manageable?'
  }
  if (/(sad|lonely|low|upset|tired)/.test(text)) {
    return 'Thank you for putting that feeling into words. You do not need to solve everything at once. Would it help to write down what has been weighing on you today?'
  }
  return 'Thanks for sharing that with me. Take a moment to notice what you are feeling without judging it. What feels like the kindest next step you could take for yourself?'
}
function demoApi<T>(path: string, init: RequestInit = {}): T {
  const method = (init.method || 'GET').toUpperCase()
  const body = init.body ? JSON.parse(String(init.body)) : {}
  const store = readDemoStore()
  const list = (key: string) => (store[key] || []) as any[]
  const saveList = (key: string, value: any[]) => { store[key] = value; writeDemoStore(store) }
  let result: any = {}
  if (path === '/api/users/me' && method === 'DELETE') {
    localStorage.removeItem('mindcare_demo_user')
    localStorage.removeItem(DEMO_DATA_KEY)
    result = { message: 'Demo data cleared.' }
  } else if (path === '/api/auth/me' || path === '/api/users/me') {
    result = demoUser()
    if (method === 'PATCH') {
      result = { ...result, ...body }; localStorage.setItem('mindcare_demo_user', JSON.stringify(result))
    }
  } else if (path === '/api/users/me/onboarding') {
    result = { ...demoUser(), ...body, onboarding_completed: true }
    localStorage.setItem('mindcare_demo_user', JSON.stringify(result))
  } else if (path === '/api/users/me/export') {
    result = { exported_at: demoNow(), profile: demoUser(), checkins: list('checkins'), journal: list('journal') }
  } else if (path.startsWith('/api/checkins')) {
    const id = path.split('/')[3]
    if (method === 'GET') result = list('checkins')
    else if (method === 'POST') {
      const item = { id: demoId(), ...body, note: body.note ?? null, recorded_at: body.recorded_at || demoNow(), created_at: demoNow(), updated_at: demoNow() }
      result = item; saveList('checkins', [item, ...list('checkins')])
    } else if (method === 'PATCH') {
      const items = list('checkins').map(x => x.id === id ? { ...x, ...body, updated_at: demoNow() } : x)
      saveList('checkins', items); result = items.find(x => x.id === id)
    } else if (method === 'DELETE') { saveList('checkins', list('checkins').filter(x => x.id !== id)); result = undefined }
  } else if (path.startsWith('/api/journal')) {
    const id = path.split('/')[3]
    if (path.endsWith('/export')) result = { exported_at: demoNow(), entries: list('journal') }
    else if (method === 'GET') {
      const params = new URLSearchParams(path.split('?')[1] || '')
      result = list('journal').filter(x => (!params.get('q') || `${x.title} ${x.content}`.toLowerCase().includes(params.get('q')!.toLowerCase())) && (!params.get('mood_tag') || x.mood_tag === params.get('mood_tag')))
    } else if (method === 'POST') {
      const item = { id: demoId(), title: body.title ?? null, content: body.content, mood_tag: body.mood_tag ?? null, is_private: true, created_at: demoNow(), updated_at: demoNow() }
      result = item; saveList('journal', [item, ...list('journal')])
    } else if (method === 'PATCH') {
      const items = list('journal').map(x => x.id === id ? { ...x, ...body, updated_at: demoNow() } : x)
      saveList('journal', items); result = items.find(x => x.id === id)
    } else if (method === 'DELETE') { saveList('journal', list('journal').filter(x => x.id !== id)); result = undefined }
  } else if (path.startsWith('/api/insights')) {
    const items = list('checkins')
    const counts: Record<string, number> = {}
    items.forEach(x => { counts[x.mood_id] = (counts[x.mood_id] || 0) + 1 })
    const total = items.length
    result = { range: path.includes('30d') ? '30d' : '7d', analytics_consent_enabled: true, total_checkins: total, range_checkins: total,
      most_common_mood: Object.keys(counts).sort((a,b) => counts[b]-counts[a])[0] || null,
      average_intensity: total ? items.reduce((s,x) => s + Number(x.intensity || 0),0)/total : null,
      last_checkin_at: items[0]?.recorded_at || null, insufficient_data: total < 2,
      summary_note: 'A descriptive view of the reflections saved in this browser. It is not a diagnosis.',
      daily_trend: [], mood_distribution: Object.entries(counts).map(([mood_id,count]) => ({ mood_id, count, percentage: total ? Math.round(count/total*100) : 0 })),
      recurring_themes: [], recent_reflections: items.slice(0,5) }
  } else if (path === '/api/companion/status') {
    result = { configured: true, mode: 'local_reflection', status_label: 'Local reflection demo', provider: 'local_reflection_mode', model: null, boundary_notice: 'Rule-based local reflections; not a human or clinical service.' }
  } else if (path.startsWith('/api/companion/conversations')) {
    const parts = path.split('/')
    const id = parts[4]
    if (method === 'GET' && !id) result = list('conversations')
    else if (method === 'POST' && !id) {
      const item = { id: demoId(), title: body.title || 'A gentle conversation', created_at: demoNow(), updated_at: demoNow() }
      result = item; saveList('conversations', [item, ...list('conversations')])
    } else if (method === 'GET' && id) result = { conversation: list('conversations').find(x => x.id === id), messages: list(`messages_${id}`) }
    else if (method === 'DELETE' && id) { saveList('conversations', list('conversations').filter(x => x.id !== id)); result = undefined }
    else if (method === 'POST' && parts[5] === 'messages') {
      const messages = list(`messages_${id}`)
      const userMessage = { id: demoId(), conversation_id: id, role: 'user', content: body.content, safety_flagged: false, provider: 'local_reflection_mode', created_at: demoNow() }
      const assistantMessage = { id: demoId(), conversation_id: id, role: 'assistant', content: localReflection(body.content), safety_flagged: false, provider: 'local_reflection_mode', created_at: demoNow() }
      saveList(`messages_${id}`, [...messages, userMessage, assistantMessage])
      result = { user_message: userMessage, assistant_message: assistantMessage }
    }
  } else if (path.startsWith('/api/recovery/sessions')) {
    if (method === 'GET') { const sessions = list('recovery'); result = { total_sessions: sessions.length, total_minutes: Math.round(sessions.reduce((s,x) => s + x.duration_seconds,0)/60), sessions } }
    else if (method === 'POST') { const item = { id: demoId(), ...body, notes: body.notes ?? null, completed_at: demoNow() }; result = item; saveList('recovery',[item,...list('recovery')]) }
  } else if (path === '/api/support/resources') {
    result = { ai_vs_human_notice: 'MindCare is a reflection tool, not a substitute for professional support.', emergency_guidance: 'If you are in immediate danger, contact local emergency services.', resources: [
      { id:'emergency-112', category:'emergency', title:'Emergency services (India)', description:'For immediate emergencies.', contact_label:'Call 112', phone_or_action:'112', verified_scope:'India' },
      { id:'trusted-person', category:'trusted_circle', title:'Reach someone you trust', description:'Contact a trusted friend, family member, or counsellor.', contact_label:'Personal support', phone_or_action:null, verified_scope:'General guidance' }
    ] }
  } else if (path.startsWith('/api/inner-space')) {
    const data = store.innerSpace || { last_chapter_id:'', completed_chapters:[], audio_enabled:false, audio_preset:'calm', seven_min_sessions:0, gratitude_items:[], reflections:[], updated_at:demoNow() }
    if (path.includes('/reflections') && method === 'POST') {
      const item = { id:demoId(), ...body, created_at:demoNow(), updated_at:demoNow() }; data.reflections.push(item); result=item
    } else if (path.includes('/reflections/') && method === 'DELETE') {
      const rid = path.split('/').pop(); data.reflections = data.reflections.filter((x:any) => x.id !== rid); result=undefined
    } else if (method === 'PATCH') {
      Object.assign(data, body); if (body.increment_seven_min) data.seven_min_sessions += 1; result=data
    } else result=data
    store.innerSpace=data; writeDemoStore(store)
  } else if (path.includes('/change-password') || path.includes('/forgot-password') || path.includes('/reset-password')) {
    result = { message: 'Password recovery is not enabled in public demo mode.', email_delivery_configured: false }
  } else {
    result = {}
  }
  return result as T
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
  if (DEMO_MODE) return demoApi<T>(path, init)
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
