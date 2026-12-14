import { FormEvent, useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Feather,
  FlaskConical,
  Heart,
  Loader2,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react'
import {
  ApiRequestError,
  GratitudeNote,
  InnerSpaceData,
  createInnerSpaceReflection,
  deleteInnerSpaceReflection,
  fetchInnerSpace,
  updateInnerSpace,
} from '../api/client'
import {
  INNER_WORLD_CHAPTERS,
  MEDITATION_MODES,
  PRANAYAMA_PRACTICES,
  SCIENCE_PILLARS,
  SEVEN_MINUTE_STEPS,
  WISDOM_LIBRARY,
  YOGA_SEQUENCES,
} from '../data/innerSpace'
import { AmbientPresetId, ambientAudio } from '../utils/ambientAudio'

interface InnerSpacePageProps {
  onNotify: (msg: string) => void
}

type InnerTab = 'worlds' | 'seven-min' | 'yoga-breath' | 'meditation-science' | 'wisdom-gratitude' | 'atlas'

const PARTICLES = [
  { top: '12%', left: '14%', size: 3, delay: 0 },
  { top: '24%', left: '78%', size: 4, delay: 1.2 },
  { top: '48%', left: '88%', size: 2, delay: 0.6 },
  { top: '65%', left: '12%', size: 3, delay: 1.8 },
  { top: '78%', left: '72%', size: 4, delay: 0.9 },
  { top: '18%', left: '48%', size: 2, delay: 1.5 },
  { top: '86%', left: '34%', size: 3, delay: 0.3 },
]

export function InnerSpacePage({ onNotify }: InnerSpacePageProps) {
  const [tab, setTab] = useState<InnerTab>('worlds')
  const [state, setState] = useState<InnerSpaceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activeChapterId, setActiveChapterId] = useState('muladhara')
  const [showScienceLens, setShowScienceLens] = useState(true)
  const [reflectionText, setReflectionText] = useState('')
  const [savingReflection, setSavingReflection] = useState(false)

  // User-controlled audio (never autoplay)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [audioPreset, setAudioPreset] = useState<AmbientPresetId>('stillness')

  // 7-Minute Optional Daily Practice
  const [practiceRunning, setPracticeRunning] = useState(false)
  const [practiceStepIdx, setPracticeStepIdx] = useState(0)
  const [practiceStepSec, setPracticeStepSec] = useState(0)

  // Meditation Sanctuary timer
  const [meditationId, setMeditationId] = useState(MEDITATION_MODES[0].id)
  const [meditationRunning, setMeditationRunning] = useState(false)
  const [meditationSeconds, setMeditationSeconds] = useState(0)

  // Gratitude & Purpose
  const [gratitudeInput, setGratitudeInput] = useState('')
  const [gratitudeKind, setGratitudeKind] = useState<'gratitude' | 'purpose' | 'intention'>('gratitude')

  const loadInnerSpace = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchInnerSpace()
      setState(data)
      setActiveChapterId(data.last_chapter_id || 'muladhara')
      setAudioPreset((data.audio_preset as AmbientPresetId) || 'stillness')
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to load Inner Space.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadInnerSpace()
    return () => {
      ambientAudio.stop()
    }
  }, [loadInnerSpace])

  useEffect(() => {
    if (!practiceRunning) return
    const id = window.setInterval(() => setPracticeStepSec(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [practiceRunning])

  useEffect(() => {
    if (!meditationRunning) return
    const id = window.setInterval(() => setMeditationSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [meditationRunning])

  const activeChapter =
    INNER_WORLD_CHAPTERS.find(c => c.id === activeChapterId) || INNER_WORLD_CHAPTERS[0]
  const isCompleted = state?.completed_chapters.includes(activeChapter.id) || false

  const selectChapter = async (chapterId: string) => {
    setActiveChapterId(chapterId)
    try {
      const updated = await updateInnerSpace({ last_chapter_id: chapterId })
      setState(updated)
    } catch {
      // Keep UI responsive
    }
  }

  const toggleChapterComplete = async () => {
    if (!state) return
    const current = state.completed_chapters
    const next = current.includes(activeChapter.id)
      ? current.filter(id => id !== activeChapter.id)
      : [...current, activeChapter.id]
    try {
      const updated = await updateInnerSpace({ completed_chapters: next })
      setState(updated)
      onNotify(
        next.includes(activeChapter.id)
          ? `${activeChapter.title} added to My Inner Atlas.`
          : `${activeChapter.title} unmarked.`
      )
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Could not update progress.')
    }
  }

  const saveReflection = async (e: FormEvent) => {
    e.preventDefault()
    if (!reflectionText.trim()) {
      onNotify('Write a reflection first.')
      return
    }
    setSavingReflection(true)
    try {
      await createInnerSpaceReflection({
        chapter_id: activeChapter.id,
        prompt_question: activeChapter.reflectionPrompt,
        reflection_text: reflectionText.trim(),
      })
      setReflectionText('')
      await loadInnerSpace()
      onNotify('Reflection saved to My Inner Atlas.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to save reflection.')
    } finally {
      setSavingReflection(false)
    }
  }

  const removeReflection = async (id: string) => {
    try {
      await deleteInnerSpaceReflection(id)
      setState(prev =>
        prev ? { ...prev, reflections: prev.reflections.filter(r => r.id !== id) } : prev
      )
      onNotify('Reflection removed from Inner Atlas.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to delete reflection.')
    }
  }

  const toggleAudio = () => {
    if (audioPlaying) {
      ambientAudio.stop()
      setAudioPlaying(false)
    } else {
      ambientAudio.start(audioPreset)
      setAudioPlaying(true)
    }
  }

  const changeAudioPreset = async (nextPreset: AmbientPresetId) => {
    setAudioPreset(nextPreset)
    if (audioPlaying) {
      ambientAudio.start(nextPreset)
    }
    try {
      const updated = await updateInnerSpace({ audio_preset: nextPreset })
      setState(updated)
    } catch {
      // Ignore silent pref save failure
    }
  }

  const completeSevenMinutePractice = async () => {
    setPracticeRunning(false)
    setPracticeStepIdx(0)
    setPracticeStepSec(0)
    try {
      const updated = await updateInnerSpace({ increment_seven_min: true })
      setState(updated)
      onNotify('Seven-minute quiet practice completed. No streaks—just presence.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Could not record practice.')
    }
  }

  const addGratitude = async (e: FormEvent) => {
    e.preventDefault()
    if (!gratitudeInput.trim() || !state) return
    const nextItem: GratitudeNote = {
      id: `${Date.now()}`,
      text: gratitudeInput.trim(),
      kind: gratitudeKind,
      created_at: new Date().toISOString().slice(0, 10),
    }
    const nextList = [nextItem, ...state.gratitude_items].slice(0, 40)
    try {
      const updated = await updateInnerSpace({ gratitude_items: nextList })
      setState(updated)
      setGratitudeInput('')
      onNotify('Saved in your Gratitude & Purpose space.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to save note.')
    }
  }

  const removeGratitude = async (id: string) => {
    if (!state) return
    const nextList = state.gratitude_items.filter(item => item.id !== id)
    try {
      const updated = await updateInnerSpace({ gratitude_items: nextList })
      setState(updated)
    } catch {
      // Ignore
    }
  }

  return (
    <motion.div
      key="inner-space"
      className="inner-space-root"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="inner-cosmic-bg" aria-hidden="true">
        <div
          className="inner-aura"
          style={{ background: `radial-gradient(circle, ${activeChapter.auraGlow}, transparent 65%)` }}
        />
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="cosmic-particle"
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      <header className="inner-header">
        <div>
          <span className="inner-eyebrow">INNER SPACE · SEVEN INNER WORLDS</span>
          <h1>Leave the noise behind. Enter the Inner Space.</h1>
          <p className="inner-subtitle">
            Contemplative yogic & mindfulness traditions paired transparently with modern physiology and reflection.
          </p>
        </div>

        <div className="inner-audio-bar" role="region" aria-label="Optional ambient soundscape controls">
          <button
            type="button"
            className={audioPlaying ? 'inner-audio-btn active' : 'inner-audio-btn'}
            onClick={toggleAudio}
            aria-pressed={audioPlaying}
          >
            {audioPlaying ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span>{audioPlaying ? 'Pause soundscape' : 'Play ambient sound'}</span>
          </button>
          <select
            className="inner-audio-select"
            aria-label="Select ambient soundscape"
            value={audioPreset}
            onChange={e => void changeAudioPreset(e.target.value as AmbientPresetId)}
          >
            <option value="stillness">Warm Stillness</option>
            <option value="breath">Soft Ocean Breath</option>
            <option value="rain">Gentle Night Rain</option>
            <option value="drone">Contemplative Drone</option>
          </select>
        </div>
      </header>

      <nav className="inner-tabs" aria-label="Inner Space experiences">
        {(
          [
            { id: 'worlds', label: 'Seven Worlds', icon: Sparkles },
            { id: 'seven-min', label: '7-Min Practice', icon: Compass },
            { id: 'yoga-breath', label: 'Yoga & Breath', icon: Wind },
            { id: 'meditation-science', label: 'Meditation & Science', icon: FlaskConical },
            { id: 'wisdom-gratitude', label: 'Wisdom & Gratitude', icon: Heart },
            { id: 'atlas', label: `My Inner Atlas (${state?.reflections.length || 0})`, icon: BookOpen },
          ] as const
        ).map(t => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'inner-tab active' : 'inner-tab'}
            onClick={() => setTab(t.id)}
          >
            <t.icon size={14} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {error && <div className="auth-banner error">{error}</div>}

      {loading ? (
        <div className="inner-panel empty-state">
          <Loader2 size={22} className="spin" />
          <span>Opening Inner Space...</span>
        </div>
      ) : (
        <>
          {tab === 'worlds' && (
            <div className="inner-worlds-grid">
              <aside className="inner-panel inner-silhouette-panel">
                <span className="inner-eyebrow">SELECT A WORLD</span>
                <div className="silhouette-stage">
                  <svg
                    viewBox="0 0 200 320"
                    className="human-silhouette-svg"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="silGlow" cx="50%" cy="45%" r="50%">
                        <stop offset="0%" stopColor={activeChapter.traditionColor} stopOpacity="0.28" />
                        <stop offset="100%" stopColor="transparent" />
                      </radialGradient>
                    </defs>
                    <circle cx="100" cy="150" r="110" fill="url(#silGlow)" />
                    <circle cx="100" cy="150" r="88" stroke="rgba(232,197,116,0.16)" fill="none" strokeDasharray="3 5" />
                    <circle cx="100" cy="150" r="122" stroke="rgba(232,197,116,0.1)" fill="none" />
                    {/* Meditative silhouette */}
                    <path
                      d="M100 30 C113 30 122 40 122 53 C122 65 114 74 107 78 C126 84 142 104 148 134 C153 160 144 188 158 214 C172 238 176 254 156 264 C136 273 116 266 100 266 C84 266 64 273 44 264 C24 254 28 238 42 214 C56 188 47 160 52 134 C58 104 74 84 93 78 C86 74 78 65 78 53 C78 40 87 30 100 30 Z"
                      fill="rgba(247, 240, 230, 0.08)"
                      stroke="rgba(232, 197, 116, 0.34)"
                      strokeWidth="1.2"
                    />
                    <line x1="100" y1="36" x2="100" y2="256" stroke="rgba(232,197,116,0.22)" strokeWidth="1" />
                  </svg>

                  {INNER_WORLD_CHAPTERS.map(ch => {
                    const selected = ch.id === activeChapter.id
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        className={selected ? 'chakra-node active' : 'chakra-node'}
                        style={{
                          top: `${ch.silhouetteY}%`,
                          background: ch.traditionColor,
                          boxShadow: selected
                            ? `0 0 0 5px rgba(247, 240, 230, 0.22), 0 0 22px ${ch.traditionColor}`
                            : `0 0 12px ${ch.traditionColor}`,
                        }}
                        aria-label={`${ch.index} ${ch.sanskritName}: ${ch.title}`}
                        aria-pressed={selected}
                        onClick={() => void selectChapter(ch.id)}
                      />
                    )
                  })}
                </div>

                <div className="chapter-pill-list">
                  {INNER_WORLD_CHAPTERS.map(ch => (
                    <button
                      key={ch.id}
                      type="button"
                      className={ch.id === activeChapter.id ? 'chapter-pill active' : 'chapter-pill'}
                      onClick={() => void selectChapter(ch.id)}
                    >
                      <span className="chapter-dot" style={{ background: ch.traditionColor }} />
                      <span>
                        {ch.index} · {ch.sanskritName}
                      </span>
                      {state?.completed_chapters.includes(ch.id) && <Check size={12} />}
                    </button>
                  ))}
                </div>
              </aside>

              <section className="inner-panel inner-chapter-detail">
                <div className="inner-chapter-head">
                  <div>
                    <span className="inner-eyebrow">
                      CHAPTER {activeChapter.index} · {activeChapter.sanskritName.toUpperCase()}
                    </span>
                    <h2>{activeChapter.title}</h2>
                    <p className="inner-chapter-sub">{activeChapter.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    className={isCompleted ? 'inner-atlas-btn done' : 'inner-atlas-btn'}
                    onClick={() => void toggleChapterComplete()}
                  >
                    <CheckCircle2 size={15} />
                    <span>{isCompleted ? 'Saved in Inner Atlas' : 'Mark chapter explored'}</span>
                  </button>
                </div>

                <div className="inner-tradition-grid">
                  <div className="inner-subcard">
                    <span className="inner-eyebrow">TRADITIONAL SYMBOLISM</span>
                    <p>{activeChapter.symbolism}</p>
                  </div>
                  <div className="inner-subcard">
                    <span className="inner-eyebrow">HISTORICAL & YOGIC CONTEXT</span>
                    <p>{activeChapter.historicalContext}</p>
                  </div>
                </div>

                <div className="inner-subcard" style={{ marginTop: 12 }}>
                  <span className="inner-eyebrow">CONTEMPLATIVE MEANING</span>
                  <p>{activeChapter.educationalExplanation}</p>
                </div>

                <div className="inner-science-card">
                  <div className="inner-science-head">
                    <span className="inner-eyebrow">
                      <FlaskConical size={12} /> SCIENCE LENS · TRADITION VS. EVIDENCE
                    </span>
                    <button
                      type="button"
                      className="inner-toggle-link"
                      onClick={() => setShowScienceLens(v => !v)}
                    >
                      {showScienceLens ? 'Collapse' : 'Read Science Lens'}
                    </button>
                  </div>
                  {showScienceLens && <p>{activeChapter.scienceLens}</p>}
                </div>

                <div className="inner-subcard" style={{ marginTop: 14 }}>
                  <span className="inner-eyebrow">OPTIONAL GUIDED PRACTICE · {activeChapter.guidedPracticeTitle}</span>
                  <ol className="inner-steps-list">
                    {activeChapter.guidedPracticeSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <form className="inner-reflection-form" onSubmit={saveReflection}>
                  <label htmlFor="atlas-reflection">
                    <Feather size={13} /> {activeChapter.reflectionPrompt}
                  </label>
                  <textarea
                    id="atlas-reflection"
                    rows={3}
                    value={reflectionText}
                    onChange={e => setReflectionText(e.target.value)}
                    placeholder="Write a quiet note for My Inner Atlas..."
                  />
                  <button type="submit" className="inner-gold-btn" disabled={savingReflection}>
                    {savingReflection ? 'Saving...' : 'Save to My Inner Atlas'}
                  </button>
                </form>
              </section>
            </div>
          )}

          {tab === 'seven-min' && (
            <section className="inner-panel">
              <div className="inner-chapter-head">
                <div>
                  <span className="inner-eyebrow">OPTIONAL DAILY PRACTICE · NO STREAKS OR PRESSURE</span>
                  <h2>Seven-Minute Stillness Flow</h2>
                  <p className="inner-chapter-sub">
                    1m Emotions · 2m Breath · 2m Meditation · 1m Wisdom · 1m Intention. Pause or skip anytime.
                  </p>
                </div>
                <span className="inner-count-badge">
                  {state?.seven_min_sessions || 0} unhurried session{(state?.seven_min_sessions || 0) === 1 ? '' : 's'}
                </span>
              </div>

              <div className="seven-min-steps">
                {SEVEN_MINUTE_STEPS.map((st, idx) => {
                  const active = idx === practiceStepIdx
                  return (
                    <button
                      key={st.id}
                      type="button"
                      className={active ? 'seven-step active' : 'seven-step'}
                      onClick={() => {
                        setPracticeStepIdx(idx)
                        setPracticeStepSec(0)
                      }}
                    >
                      <span className="inner-eyebrow">{st.minutes} MIN</span>
                      <strong>{st.title}</strong>
                    </button>
                  )
                })}
              </div>

              <div className="inner-subcard seven-active-box">
                <span className="inner-eyebrow">
                  STAGE {practiceStepIdx + 1} OF 5 · {SEVEN_MINUTE_STEPS[practiceStepIdx].minutes} MINUTE(S)
                </span>
                <h3>{SEVEN_MINUTE_STEPS[practiceStepIdx].title}</h3>
                <p>{SEVEN_MINUTE_STEPS[practiceStepIdx].instruction}</p>
                <div className="row-actions" style={{ marginTop: 14, flexWrap: 'wrap' }}>
                  <span className="inner-timer-readout">
                    {String(Math.floor(practiceStepSec / 60)).padStart(2, '0')}:
                    {String(practiceStepSec % 60).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className="inner-gold-btn"
                    onClick={() => setPracticeRunning(r => !r)}
                  >
                    {practiceRunning ? <Pause size={14} /> : <Play size={14} />}
                    {practiceRunning ? 'Pause' : 'Start stage'}
                  </button>
                  {practiceStepIdx < SEVEN_MINUTE_STEPS.length - 1 ? (
                    <button
                      type="button"
                      className="inner-atlas-btn"
                      onClick={() => {
                        setPracticeStepIdx(i => i + 1)
                        setPracticeStepSec(0)
                      }}
                    >
                      Next stage
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="inner-atlas-btn done"
                      onClick={() => void completeSevenMinutePractice()}
                    >
                      <CheckCircle2 size={14} /> Complete 7-min practice
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {tab === 'yoga-breath' && (
            <div className="inner-two-col">
              <section className="inner-panel">
                <span className="inner-eyebrow">YOGA STUDIO · GENTLE SOMATIC CARE</span>
                <h2 style={{ marginBottom: 16 }}>Restorative Postures</h2>
                <div className="inner-stack">
                  {YOGA_SEQUENCES.map(seq => (
                    <div key={seq.id} className="inner-subcard">
                      <div className="inner-card-top">
                        <strong>{seq.name}</strong>
                        <span>{seq.duration}</span>
                      </div>
                      <p className="inner-muted-line">{seq.focus}</p>
                      <ol className="inner-steps-list">
                        {seq.steps.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>
              </section>

              <section className="inner-panel">
                <span className="inner-eyebrow">BREATH & PRANAYAMA</span>
                <h2 style={{ marginBottom: 16 }}>Unhurried Breathwork</h2>
                <div className="inner-stack">
                  {PRANAYAMA_PRACTICES.map(p => (
                    <div key={p.id} className="inner-subcard">
                      <div className="inner-card-top">
                        <strong>{p.name}</strong>
                        <span>{p.pace}</span>
                      </div>
                      <p>{p.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'meditation-science' && (
            <div className="inner-two-col">
              <section className="inner-panel">
                <span className="inner-eyebrow">MEDITATION SANCTUARY</span>
                <h2 style={{ marginBottom: 14 }}>Sit in Stillness</h2>
                <div className="chapter-pill-list" style={{ marginBottom: 16 }}>
                  {MEDITATION_MODES.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      className={meditationId === m.id ? 'chapter-pill active' : 'chapter-pill'}
                      onClick={() => {
                        setMeditationId(m.id)
                        setMeditationRunning(false)
                        setMeditationSeconds(0)
                      }}
                    >
                      {m.title} ({m.durationMinutes}m)
                    </button>
                  ))}
                </div>
                {(() => {
                  const mode = MEDITATION_MODES.find(m => m.id === meditationId) || MEDITATION_MODES[0]
                  return (
                    <div className="inner-subcard">
                      <h3>{mode.title}</h3>
                      <p>{mode.guidance}</p>
                      <div className="row-actions" style={{ marginTop: 14 }}>
                        <span className="inner-timer-readout">
                          {String(Math.floor(meditationSeconds / 60)).padStart(2, '0')}:
                          {String(meditationSeconds % 60).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          className="inner-gold-btn"
                          onClick={() => setMeditationRunning(r => !r)}
                        >
                          {meditationRunning ? <Pause size={14} /> : <Play size={14} />}
                          {meditationRunning ? 'Pause' : 'Begin meditation'}
                        </button>
                      </div>
                    </div>
                  )
                })()}
              </section>

              <section className="inner-panel">
                <span className="inner-eyebrow">SCIENCE BEHIND STILLNESS</span>
                <h2 style={{ marginBottom: 14 }}>How Quiet Practices Help</h2>
                <div className="inner-stack">
                  {SCIENCE_PILLARS.map(item => (
                    <div key={item.title} className="inner-subcard">
                      <strong>{item.title}</strong>
                      <p>{item.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'wisdom-gratitude' && (
            <div className="inner-two-col">
              <section className="inner-panel">
                <span className="inner-eyebrow">WISDOM LIBRARY</span>
                <h2 style={{ marginBottom: 14 }}>Contemplative Perspectives</h2>
                <div className="inner-stack">
                  {WISDOM_LIBRARY.map(w => (
                    <article key={w.id} className="inner-subcard">
                      <span className="inner-eyebrow">{w.tradition}</span>
                      <blockquote className="inner-wisdom-quote">“{w.quote}”</blockquote>
                      <p>{w.context}</p>
                    </article>
                  ))}
                </div>
              </section>

              <section className="inner-panel">
                <span className="inner-eyebrow">GRATITUDE & PURPOSE</span>
                <h2 style={{ marginBottom: 14 }}>Quiet Anchors to Keep</h2>
                <form className="inner-reflection-form" onSubmit={addGratitude}>
                  <div className="chapter-pill-list" style={{ marginBottom: 10 }}>
                    {(['gratitude', 'purpose', 'intention'] as const).map(k => (
                      <button
                        key={k}
                        type="button"
                        className={gratitudeKind === k ? 'chapter-pill active' : 'chapter-pill'}
                        onClick={() => setGratitudeKind(k)}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    value={gratitudeInput}
                    onChange={e => setGratitudeInput(e.target.value)}
                    placeholder="One small gratitude, value, or kind intention..."
                  />
                  <button type="submit" className="inner-gold-btn">
                    Save anchor
                  </button>
                </form>

                <div className="inner-stack" style={{ marginTop: 16 }}>
                  {(state?.gratitude_items || []).length === 0 ? (
                    <p className="inner-muted-line">Your saved gratitude and intention notes will rest here.</p>
                  ) : (
                    state?.gratitude_items.map(item => (
                      <div key={item.id} className="inner-subcard inner-atlas-item">
                        <div>
                          <span className="inner-eyebrow">
                            {item.kind.toUpperCase()} · {item.created_at}
                          </span>
                          <p>{item.text}</p>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Delete gratitude note"
                          onClick={() => void removeGratitude(item.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {tab === 'atlas' && (
            <section className="inner-panel">
              <div className="inner-chapter-head">
                <div>
                  <span className="inner-eyebrow">MY INNER ATLAS</span>
                  <h2>Saved Reflections & Explored Worlds</h2>
                  <p className="inner-chapter-sub">
                    {state?.completed_chapters.length || 0} of 7 worlds explored · {state?.reflections.length || 0} saved
                    reflections
                  </p>
                </div>
              </div>

              {(state?.reflections || []).length === 0 ? (
                <div className="empty-state">
                  <Sparkles size={24} />
                  <strong>Your Inner Atlas is waiting.</strong>
                  <span>Explore any of the Seven Inner Worlds and save a reflection to see it here.</span>
                </div>
              ) : (
                <div className="inner-stack" style={{ marginTop: 16 }}>
                  {state?.reflections.map(ref => {
                    const ch = INNER_WORLD_CHAPTERS.find(c => c.id === ref.chapter_id)
                    return (
                      <article key={ref.id} className="inner-subcard inner-atlas-item">
                        <div>
                          <span className="inner-eyebrow">
                            {ch ? `${ch.sanskritName} · ${ch.title}` : ref.chapter_id} ·{' '}
                            {new Date(ref.created_at).toLocaleDateString()}
                          </span>
                          <strong style={{ display: 'block', margin: '6px 0' }}>{ref.prompt_question}</strong>
                          <p>{ref.reflection_text}</p>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Delete Inner Atlas reflection"
                          onClick={() => void removeReflection(ref.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </motion.div>
  )
}
