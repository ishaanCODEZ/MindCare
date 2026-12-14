import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowRight,
  BookHeart,
  Compass,
  Heart,
  Home,
  LockKeyhole,
  LogOut,
  MessageCircle,
  MoreHorizontal,
  Settings2,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react'
import { ApiRequestError, CheckInItem, listCheckIns } from '../api/client'
import { MOODS, MoodDefinition, getMoodById } from '../data/moods'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { EmotionStudioView } from '../components/EmotionStudioView'
import { PrivateJournalView } from '../components/PrivateJournalView'
import { CompanionView } from '../components/CompanionView'
import { EmotionalEchoView } from '../components/EmotionalEchoView'
import { RecoveryRoomView } from '../components/RecoveryRoomView'
import { HumanSupportView } from '../components/HumanSupportView'
import { InnerSpacePage } from './InnerSpacePage'

const nav = [
  { id: 'home', label: 'My space', icon: Home },
  { id: 'feel', label: 'Emotion studio', icon: Sparkles },
  { id: 'companion', label: 'Companion', icon: MessageCircle },
  { id: 'journal', label: 'Journal', icon: BookHeart },
  { id: 'insights', label: 'Emotional Echo', icon: Activity },
  { id: 'inner-space', label: 'Inner Space', icon: Compass },
  { id: 'recovery', label: 'Recovery room', icon: Wind },
  { id: 'support', label: 'Find support', icon: Heart },
]

interface DashboardPageProps {
  onOpenSettings: () => void
  toast: string
  notify: (msg: string) => void
  initialTab?: string
}

export function DashboardPage({
  onOpenSettings,
  toast,
  notify,
  initialTab = 'home',
}: DashboardPageProps) {
  const { user, logout } = useAuth()
  const { activeTheme } = useTheme()
  const navigate = useNavigate()

  const [page, setPage] = useState(initialTab)
  const [entries, setEntries] = useState<CheckInItem[]>([])
  const [entriesLoading, setEntriesLoading] = useState(true)
  const [entriesError, setEntriesError] = useState('')
  const [prefilledMood, setPrefilledMood] = useState<MoodDefinition | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const loadEntries = useCallback(async () => {
    setEntriesLoading(true)
    setEntriesError('')
    try {
      const rows = await listCheckIns()
      if (mounted.current) setEntries(rows)
    } catch (err) {
      if (mounted.current) {
        setEntriesError(err instanceof ApiRequestError ? err.message : 'Unable to load check-ins.')
      }
    } finally {
      if (mounted.current) setEntriesLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadEntries()
  }, [loadEntries])

  const displayName = user?.display_name || 'Student'
  const initialLetter = displayName.slice(0, 1).toUpperCase()

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logout()
      navigate('/login', { replace: true, state: { message: 'You have been signed out safely.' } })
    } finally {
      if (mounted.current) setSigningOut(false)
    }
  }

  const pageTitle = nav.find(n => n.id === page)?.label || 'My space'

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-symbol">m</span>
          <span>
            mindcare<small>STUDENT EMOTIONAL WELLBEING</small>
          </span>
        </div>
        <div className="side-label">YOUR SPACE</div>
        <nav aria-label="Main navigation">
          {nav.map(n => (
            <button
              key={n.id}
              type="button"
              className={page === n.id ? 'nav-item active' : 'nav-item'}
              aria-current={page === n.id ? 'page' : undefined}
              onClick={() => setPage(n.id)}
            >
              <n.icon size={17} />
              <span>{n.label}</span>
              {n.id === 'companion' && <i className="live-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card">
            <ShieldCheck size={17} />
            <strong>Private account active.</strong>
            <p>
              Protected by HTTP-only session cookies and per-user PostgreSQL ownership checks.
            </p>
          </div>
          <div className="profile">
            <div className="profile-avatar">{initialLetter}</div>
            <div className="profile-meta">
              <strong>{displayName}</strong>
              <small>{user?.email || 'Student space'}</small>
            </div>
            <button
              type="button"
              aria-label="Open settings and themes"
              title="Settings & themes"
              onClick={onOpenSettings}
            >
              <Settings2 size={16} />
            </button>
            <button
              type="button"
              aria-label="Sign out"
              title="Sign out"
              disabled={signingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="crumb">MINDCARE</span>
            <span className="crumb-slash">/</span>
            <span className="crumb-current">{pageTitle}</span>
          </div>
          <div className="topbar-right">
            <span className="today-label">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
            <button
              type="button"
              className="theme-pill-btn"
              onClick={onOpenSettings}
              aria-label="Theme settings"
              title="Appearance & theme settings"
            >
              <span className="theme-pill-dot" />
              <span className="theme-pill-label">{activeTheme.name}</span>
              <Settings2 size={13} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Sign out"
              title="Sign out"
              disabled={signingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut size={17} />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Check status"
              onClick={() => notify('You are all caught up.')}
            >
              <MoreHorizontal size={19} />
            </button>
            <div className="mini-avatar" title={displayName}>
              {initialLetter}
            </div>
          </div>
        </header>

        <div className="content-wrap">
          {page === 'home' && (
            <motion.div key="home" className="page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <div className="page-intro">
                <div>
                  <span className="eyebrow">
                    YOUR EMOTIONAL SPACE ·{' '}
                    {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' }).toUpperCase()}
                  </span>
                  <h2>
                    Hey {displayName},
                    <br />
                    <em>how are you really?</em>
                  </h2>
                  <p>You don't have to make it sound okay here. Start wherever you are.</p>
                </div>
                <button type="button" className="streak-note inner-cta-pill" onClick={() => setPage('inner-space')}>
                  <span className="streak-spark">✳</span>
                  <div style={{ textAlign: 'left' }}>
                    <strong>Enter Inner Space</strong>
                    <small>Seven Inner Worlds & stillness</small>
                  </div>
                </button>
              </div>
              <div className="home-grid">
                <section className="checkin-card">
                  <div className="card-top">
                    <span className="eyebrow">A QUICK CHECK-IN</span>
                    <span className="card-index">01 — 03</span>
                  </div>
                  <h3>
                    What feels closest
                    <br />
                    to you right now?
                  </h3>
                  <p>Pick the feeling that comes closest. Mixed feelings are welcome, too.</p>
                  <div className="mood-grid">
                    {MOODS.slice(0, 6).map(m => (
                      <button
                        key={m.id}
                        type="button"
                        className="mood-tile"
                        onClick={() => {
                          setPrefilledMood(m)
                          setPage('feel')
                        }}
                      >
                        <span style={{ color: m.color }}>{m.emoji}</span>
                        <small>{m.label}</small>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => {
                      setPrefilledMood(null)
                      setPage('feel')
                    }}
                  >
                    Explore all emotions <ArrowRight size={14} />
                  </button>
                </section>
                <section className="companion-card">
                  <div className="companion-glow" />
                  <div className="card-top">
                    <span className="eyebrow">AI REFLECTION COMPANION</span>
                    <span className="online-pill">
                      <i /> HERE WITH YOU
                    </span>
                  </div>
                  <div className="companion-mark">
                    <Sparkles size={22} />
                  </div>
                  <h3>
                    A conversation
                    <br />
                    without the pressure.
                  </h3>
                  <p>No perfect words needed. Start with what's on your mind, and take it one thought at a time.</p>
                  <button type="button" className="light-btn" onClick={() => setPage('companion')}>
                    Come as you are <ArrowRight size={15} />
                  </button>
                  <span className="companion-foot">AI REFLECTION ASSISTANT · NOT A THERAPIST</span>
                </section>
              </div>
              <div className="lower-grid">
                <section className="surface">
                  <div className="surface-head">
                    <div>
                      <span className="eyebrow">YOUR RECENT MOMENTS</span>
                      <h3>A little emotional history.</h3>
                    </div>
                    <button type="button" className="text-link" onClick={() => setPage('insights')}>
                      See Emotional Echo <ArrowRight size={14} />
                    </button>
                  </div>
                  {entriesLoading ? (
                    <p className="conv-empty">Loading check-ins...</p>
                  ) : entriesError ? (
                    <p className="conv-empty">{entriesError}</p>
                  ) : entries.length === 0 ? (
                    <p className="conv-empty">No check-ins recorded yet. Pick a mood above to begin.</p>
                  ) : (
                    entries.slice(0, 3).map(e => {
                      const mood = getMoodById(e.mood_id)
                      return (
                        <div className="history-row" key={e.id}>
                          <span className="history-emoji" style={{ color: mood.color }}>
                            {mood.emoji}
                          </span>
                          <div>
                            <strong>
                              {mood.label} · {e.intensity}/5
                            </strong>
                            <small>{e.note || 'A check-in with yourself'}</small>
                          </div>
                          <time>
                            {new Date(e.recorded_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </time>
                        </div>
                      )
                    })
                  )}
                </section>
                <section className="quote-card">
                  <span className="eyebrow">A THOUGHT TO KEEP</span>
                  <div className="quote-mark">“</div>
                  <blockquote>You are allowed to be a work in progress and still be worthy of kindness.</blockquote>
                  <span className="quote-author">A NOTE FROM MINDCARE</span>
                </section>
              </div>
            </motion.div>
          )}

          {page === 'feel' && (
            <EmotionStudioView
              entries={entries}
              loading={entriesLoading}
              error={entriesError}
              initialMood={prefilledMood}
              onRefresh={loadEntries}
              onSavedNavigateHome={() => {
                setPrefilledMood(null)
                setPage('home')
              }}
              onNotify={notify}
            />
          )}

          {page === 'companion' && <CompanionView onNotify={notify} />}

          {page === 'journal' && <PrivateJournalView onNotify={notify} />}

          {page === 'insights' && <EmotionalEchoView />}

          {page === 'inner-space' && <InnerSpacePage onNotify={notify} />}

          {page === 'recovery' && <RecoveryRoomView onNotify={notify} />}

          {page === 'support' && <HumanSupportView onNotify={notify} />}
        </div>

        <footer className="app-footer">
          <span>© MINDCARE · A SPACE THAT LISTENS</span>
          <span>
            <LockKeyhole size={12} /> ACCOUNT DATA PROTECTED VIA HTTP-ONLY SESSIONS
          </span>
        </footer>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 10, opacity: 0 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
