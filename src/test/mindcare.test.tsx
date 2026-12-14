import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppRoutes, AppShellProviders } from '../App'
import { AuthUser } from '../api/client'

const DEMO_USER: AuthUser = {
  id: 'u-1',
  email: 'ishaan@example.com',
  display_name: 'Ishaan',
  is_minor: false,
  theme_preference: 'ember',
  onboarding_completed: true,
  wellbeing_goals: ['Manage academic stress'],
  preferred_check_in_focus: 'Evening pause',
  ai_boundary_acknowledged: true,
  privacy_analytics_consent: true,
  counsellor_share_consent: false,
  created_at: '2026-12-14T00:00:00Z',
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderApp(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AppShellProviders>
        <AppRoutes />
      </AppShellProviders>
    </MemoryRouter>
  )
}

describe('MindCare Frontend Integration Flows', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('redirects unauthenticated access to /dashboard back to /login and supports login', async () => {
    let signedIn = false
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      if (url.endsWith('/api/auth/me')) {
        return signedIn ? jsonResponse(DEMO_USER) : jsonResponse({ detail: 'Authentication required.' }, 401)
      }
      if (url.endsWith('/api/auth/login') && init?.method === 'POST') {
        signedIn = true
        return jsonResponse(DEMO_USER)
      }
      if (url.endsWith('/api/checkins')) {
        return jsonResponse([])
      }
      return jsonResponse({})
    })

    renderApp('/dashboard')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /enter your space/i })).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'ishaan@example.com' } })
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'StrongPassword1' } })
    fireEvent.click(screen.getByRole('button', { name: /sign in to mindcare/i }))

    await waitFor(() => {
      expect(screen.getByText(/hey ishaan/i)).toBeInTheDocument()
    })
  })

  it('enforces under-13 blocking and reveals under-18 guardian consent on /register', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ detail: 'Authentication required.' }, 401))

    renderApp('/register')

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /create your space/i })).toBeInTheDocument()
    })

    const dobInput = screen.getByLabelText(/date of birth/i)
    const todayYear = new Date().getFullYear()

    // Under 13 shows age warning and disables submit
    fireEvent.change(dobInput, { target: { value: `${todayYear - 10}-01-15` } })
    expect(screen.getByText(/designed for ages 13 and older/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /create account/i })).toBeDisabled()

    // 15 years old reveals guardian email + consent checkbox
    fireEvent.change(dobInput, { target: { value: `${todayYear - 15}-01-15` } })
    expect(screen.getByText(/under-18 safeguarding & guardian consent/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/parent or legal guardian email/i)).toBeInTheDocument()
  })

  it('navigates across Emotion Studio, Journal, Inner Space, and switches theme cleanly', async () => {
    const checkins: Array<Record<string, unknown>> = []
    const journals: Array<Record<string, unknown>> = []

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      const method = init?.method || 'GET'

      if (url.endsWith('/api/auth/me')) return jsonResponse(DEMO_USER)
      if (url.endsWith('/api/users/me') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body || '{}'))
        return jsonResponse({ ...DEMO_USER, ...body })
      }
      if (url.includes('/api/checkins')) {
        if (method === 'POST') {
          const body = JSON.parse(String(init?.body || '{}'))
          const created = {
            id: 'c-1',
            mood_id: body.mood_id,
            intensity: body.intensity,
            note: body.note ?? null,
            recorded_at: '2026-12-14T10:00:00Z',
            created_at: '2026-12-14T10:00:00Z',
            updated_at: '2026-12-14T10:00:00Z',
          }
          checkins.unshift(created)
          return jsonResponse(created, 201)
        }
        return jsonResponse(checkins)
      }
      if (url.includes('/api/journal')) {
        if (method === 'POST') {
          const body = JSON.parse(String(init?.body || '{}'))
          const created = {
            id: 'j-1',
            title: body.title ?? null,
            content: body.content,
            mood_tag: body.mood_tag ?? null,
            is_private: true,
            created_at: '2026-12-14T10:00:00Z',
            updated_at: '2026-12-14T10:00:00Z',
          }
          journals.unshift(created)
          return jsonResponse(created, 201)
        }
        return jsonResponse(journals)
      }
      if (url.endsWith('/api/inner-space')) {
        return jsonResponse({
          last_chapter_id: 'muladhara',
          completed_chapters: [],
          audio_enabled: false,
          audio_preset: 'stillness',
          seven_min_sessions: 0,
          gratitude_items: [],
          reflections: [],
          updated_at: '2026-12-14T10:00:00Z',
        })
      }
      return jsonResponse({})
    })

    renderApp('/dashboard')

    await waitFor(() => {
      expect(screen.getByText(/hey ishaan/i)).toBeInTheDocument()
    })

    // Open Emotion Studio, select Calm, and save check-in
    fireEvent.click(screen.getByRole('button', { name: /emotion studio/i }))
    fireEvent.click(screen.getByRole('button', { name: /calm/i }))
    fireEvent.change(screen.getByPlaceholderText(/a thought, a moment/i), {
      target: { value: 'Quiet morning tea' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save this moment/i }))

    await waitFor(() => {
      expect(checkins).toHaveLength(1)
    })

    // Navigate to Journal and save a private reflection
    fireEvent.click(screen.getByRole('button', { name: /^journal$/i }))
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/start anywhere/i)).toBeInTheDocument()
    })
    fireEvent.change(screen.getByPlaceholderText(/start anywhere/i), {
      target: { value: 'Finished my lab report without panicking.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save reflection/i }))

    await waitFor(() => {
      expect(screen.getByText(/finished my lab report without panicking/i)).toBeInTheDocument()
    })

    // Navigate to Inner Space and verify Science Lens + opening line + non-autoplay audio
    fireEvent.click(screen.getByRole('button', { name: /^inner space$/i }))
    await waitFor(() => {
      expect(screen.getByText(/leave the noise behind\. enter the inner space\./i)).toBeInTheDocument()
    })
    expect(screen.getByText(/science lens/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /play ambient sound/i })).toHaveAttribute('aria-pressed', 'false')

    // Switch theme in Settings modal
    fireEvent.click(screen.getByRole('button', { name: /theme settings/i }))
    fireEvent.click(screen.getByRole('button', { name: /lavender dusk/i }))
    expect(document.documentElement.dataset.theme).toBe('lavender')
  })

  it('supports Companion Local reflection mode, Recovery Room, and Logout', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString()
      const method = init?.method || 'GET'
      if (url.endsWith('/api/auth/me')) return jsonResponse(DEMO_USER)
      if (url.endsWith('/api/auth/logout') && method === 'POST') {
        return jsonResponse({ message: 'Signed out successfully.' })
      }
      if (url.endsWith('/api/checkins')) return jsonResponse([])
      if (url.endsWith('/api/companion/status')) {
        return jsonResponse({
          configured: false,
          mode: 'local_reflection',
          status_label: 'Local reflection mode',
          provider: 'local_reflection_mode',
          model: null,
          boundary_notice: 'Local reflection mode active.',
        })
      }
      if (url.endsWith('/api/companion/conversations') && method === 'GET') {
        return jsonResponse([])
      }
      if (url.endsWith('/api/companion/conversations') && method === 'POST') {
        return jsonResponse(
          {
            id: 'conv-1',
            title: 'New conversation',
            created_at: '2026-12-15T00:00:00Z',
            updated_at: '2026-12-15T00:00:00Z',
          },
          201
        )
      }
      if (url.endsWith('/api/companion/conversations/conv-1/messages') && method === 'POST') {
        return jsonResponse(
          {
            user_message: {
              id: 'm-1',
              conversation_id: 'conv-1',
              role: 'user',
              content: 'I feel overwhelmed by deadlines',
              safety_flagged: false,
              provider: null,
              created_at: '2026-12-15T00:00:00Z',
            },
            assistant_message: {
              id: 'm-2',
              conversation_id: 'conv-1',
              role: 'assistant',
              content: 'It sounds like you have a lot of academic weight on your shoulders right now.',
              safety_flagged: false,
              provider: 'local_reflection_mode',
              created_at: '2026-12-15T00:00:01Z',
            },
          },
          201
        )
      }
      if (url.endsWith('/api/recovery/sessions')) {
        return jsonResponse({ total_sessions: 0, total_minutes: 0, sessions: [] })
      }
      return jsonResponse({})
    })

    renderApp('/dashboard')

    await waitFor(() => {
      expect(screen.getByText(/hey ishaan/i)).toBeInTheDocument()
    })

    // Companion Local reflection mode
    fireEvent.click(screen.getByRole('button', { name: /^companion$/i }))
    await waitFor(() => {
      expect(screen.getAllByText(/local reflection mode/i).length).toBeGreaterThan(0)
    })

    fireEvent.change(screen.getByPlaceholderText(/write what’s on your mind/i), {
      target: { value: 'I feel overwhelmed by deadlines' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send message/i }))

    await waitFor(() => {
      expect(screen.getByText(/academic weight on your shoulders/i)).toBeInTheDocument()
    })

    // Recovery Room interactive grounding
    fireEvent.click(screen.getByRole('button', { name: /recovery room/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /start interactive grounding/i })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /start interactive grounding/i }))
    expect(screen.getByText(/step 1 of 5/i)).toBeInTheDocument()

    // Logout
    const logoutButtons = screen.getAllByRole('button', { name: /sign out/i })
    fireEvent.click(logoutButtons[0])
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /enter your space/i })).toBeInTheDocument()
    })
  })
})
