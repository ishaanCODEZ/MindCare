import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, CheckCircle2, Pause, Play, RotateCcw } from 'lucide-react'
import { ApiRequestError, RecoverySummary, listRecoverySessions, logRecoverySession } from '../api/client'

interface RecoveryRoomViewProps {
  onNotify: (msg: string) => void
}

const BREATH_PATTERNS = [
  { id: 'calm-46', label: '4–6 Calm Exhale', inhale: 4, hold: 0, exhale: 6 },
  { id: 'box-4444', label: '4–4–4 Box Breath', inhale: 4, hold: 4, exhale: 4 },
  { id: 'unwind-478', label: '4–7–8 Deep Unwind', inhale: 4, hold: 7, exhale: 8 },
]

const GROUNDING_STEPS = [
  { count: 5, sense: 'See', prompt: 'Look around slowly and notice 5 ordinary details (colours, light, shapes).' },
  { count: 4, sense: 'Feel', prompt: 'Notice 4 physical sensations—your feet on the floor, fabric on your sleeves, air temperature.' },
  { count: 3, sense: 'Hear', prompt: 'Listen for 3 distinct sounds, near or far, without judging them.' },
  { count: 2, sense: 'Smell', prompt: 'Notice 2 subtle scents in your room or simply the freshness of an inhale.' },
  { count: 1, sense: 'Taste', prompt: 'Notice 1 taste in your mouth, or take a slow sip of water.' },
]

const UNCLENCH_STEPS = [
  'Drop your shoulders two centimetres away from your ears.',
  'Part your back teeth slightly and let your tongue rest softly.',
  'Unfold your fingers and let your hands rest open in your lap.',
  'Notice your belly soften on your next slow exhale.',
]

export function RecoveryRoomView({ onNotify }: RecoveryRoomViewProps) {
  const [patternId, setPatternId] = useState('calm-46')
  const [breathing, setBreathing] = useState(false)
  const [seconds, setSeconds] = useState(0)

  const [groundingStep, setGroundingStep] = useState<number | null>(null)
  const [unclenchStep, setUnclenchStep] = useState<number | null>(null)
  const [summary, setSummary] = useState<RecoverySummary | null>(null)

  const pattern = BREATH_PATTERNS.find(p => p.id === patternId) || BREATH_PATTERNS[0]
  const cycleLen = pattern.inhale + pattern.hold + pattern.exhale
  const cyclePos = seconds % cycleLen
  const phase = !breathing
    ? 'Ready'
    : cyclePos < pattern.inhale
      ? 'Breathe in'
      : cyclePos < pattern.inhale + pattern.hold
        ? 'Hold gently'
        : 'Breathe out'

  const loadSessions = useCallback(async () => {
    try {
      const res = await listRecoverySessions()
      setSummary(res)
    } catch {
      // Keep UI usable even if summary fetch fails
    }
  }, [])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  useEffect(() => {
    if (!breathing) return
    const id = window.setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [breathing])

  const completeBreathing = async () => {
    setBreathing(false)
    if (seconds < 5) {
      setSeconds(0)
      return
    }
    try {
      await logRecoverySession({
        activity_type: 'breathing',
        technique_name: pattern.label,
        duration_seconds: seconds,
      })
      setSeconds(0)
      await loadSessions()
      onNotify('Breathing pause recorded.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to save session.')
    }
  }

  const completeActivity = async (
    activityType: 'grounding' | 'unclench',
    techniqueName: string,
    durationSeconds: number
  ) => {
    try {
      await logRecoverySession({
        activity_type: activityType,
        technique_name: techniqueName,
        duration_seconds: durationSeconds,
      })
      await loadSessions()
      onNotify(`${techniqueName} completed and saved.`)
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Could not log session.')
    }
  }

  return (
    <motion.div
      key="recovery"
      className="page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="page-intro compact">
        <div>
          <span className="eyebrow">RECOVERY ROOM · TAKE A PAUSE</span>
          <h2>
            Come back to
            <br />
            <em>this moment.</em>
          </h2>
          <p>You don't need to fix everything right now. Start by giving your nervous system a little room.</p>
        </div>
        {summary && (
          <div className="streak-note">
            <div>
              <strong>
                {summary.total_sessions} calm session{summary.total_sessions === 1 ? '' : 's'}
              </strong>
              <small>{summary.total_minutes} minutes practiced at your own pace</small>
            </div>
          </div>
        )}
      </div>

      <div className="recovery-layout">
        <section className="breath-panel">
          <div className="surface-head" style={{ marginBottom: 8 }}>
            <span className="eyebrow">01 / GUIDED BREATHING</span>
            <select
              className="recovery-select"
              aria-label="Choose breathing rhythm"
              value={patternId}
              disabled={breathing}
              onChange={e => {
                setPatternId(e.target.value)
                setSeconds(0)
              }}
            >
              {BREATH_PATTERNS.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className={breathing ? 'breath-visual active' : 'breath-visual'}>
            <div className="breath-core">
              <span>{breathing ? phase : 'Breathe'}</span>
              <small>{breathing ? `${pattern.label}` : 'At your own pace'}</small>
            </div>
          </div>

          <div className="breath-controls">
            <span>
              {String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')} elapsed
            </span>
            <div className="row-actions">
              <button
                type="button"
                className="primary-btn"
                onClick={() => setBreathing(b => !b)}
              >
                {breathing ? (
                  <>
                    <Pause size={15} /> Pause
                  </>
                ) : (
                  <>
                    <Play size={15} /> {seconds > 0 ? 'Resume' : 'Begin breathing'}
                  </>
                )}
              </button>
              {seconds >= 5 && (
                <button
                  type="button"
                  className="auth-secondary-btn"
                  style={{ width: 'auto' }}
                  onClick={() => void completeBreathing()}
                >
                  <CheckCircle2 size={14} /> Finish & save
                </button>
              )}
            </div>
          </div>
          <p className="breath-hint">
            Inhale {pattern.inhale}s{pattern.hold ? ` · Hold ${pattern.hold}s` : ''} · Exhale {pattern.exhale}s. Stop if
            dizzy.
          </p>
        </section>

        <section className="recovery-options">
          <div className="surface">
            <span className="eyebrow">02 / 5-4-3-2-1 SENSORY GROUNDING</span>
            {groundingStep === null ? (
              <>
                <h3>Find five things around you.</h3>
                <p>
                  Notice five things you can see, four you can feel, three you can hear, two you can smell, and one you
                  can taste.
                </p>
                <button type="button" className="text-link" onClick={() => setGroundingStep(0)}>
                  Start interactive grounding <ArrowRight size={14} />
                </button>
              </>
            ) : (
              <div className="interactive-exercise">
                <div className="exercise-step-badge">
                  Step {groundingStep + 1} of {GROUNDING_STEPS.length} · {GROUNDING_STEPS[groundingStep].count} things to{' '}
                  {GROUNDING_STEPS[groundingStep].sense}
                </div>
                <p>{GROUNDING_STEPS[groundingStep].prompt}</p>
                <div className="row-actions">
                  {groundingStep > 0 && (
                    <button type="button" className="text-link" onClick={() => setGroundingStep(s => (s ?? 1) - 1)}>
                      <ArrowLeft size={13} /> Back
                    </button>
                  )}
                  {groundingStep < GROUNDING_STEPS.length - 1 ? (
                    <button type="button" className="primary-btn" onClick={() => setGroundingStep(s => (s ?? 0) + 1)}>
                      Next sense <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => {
                        setGroundingStep(null)
                        void completeActivity('grounding', '5-4-3-2-1 Sensory Grounding', 90)
                      }}
                    >
                      Complete grounding <CheckCircle2 size={14} />
                    </button>
                  )}
                  <button type="button" className="icon-btn" aria-label="Reset grounding" onClick={() => setGroundingStep(null)}>
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="surface">
            <span className="eyebrow">03 / SOMATIC UNCLENCH & RELAXATION</span>
            {unclenchStep === null ? (
              <>
                <h3>Release a little tension.</h3>
                <p>Drop your shoulders. Unclench your jaw. Let your hands rest. Walk through four gentle cues.</p>
                <button type="button" className="text-link" onClick={() => setUnclenchStep(0)}>
                  Begin body release <ArrowRight size={14} />
                </button>
              </>
            ) : (
              <div className="interactive-exercise">
                <div className="exercise-step-badge">
                  Cue {unclenchStep + 1} of {UNCLENCH_STEPS.length}
                </div>
                <p>{UNCLENCH_STEPS[unclenchStep]}</p>
                <div className="row-actions">
                  {unclenchStep < UNCLENCH_STEPS.length - 1 ? (
                    <button type="button" className="primary-btn" onClick={() => setUnclenchStep(s => (s ?? 0) + 1)}>
                      Next cue <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => {
                        setUnclenchStep(null)
                        void completeActivity('unclench', 'Guided Body Unclench', 60)
                      }}
                    >
                      Finish release <CheckCircle2 size={14} />
                    </button>
                  )}
                  <button type="button" className="icon-btn" aria-label="Reset body release" onClick={() => setUnclenchStep(null)}>
                    <RotateCcw size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </motion.div>
  )
}
