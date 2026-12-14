import { FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Loader2, ShieldCheck, Sparkles } from 'lucide-react'
import { ApiRequestError, completeOnboarding } from '../api/client'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'

const GOAL_OPTIONS = [
  'Manage academic stress',
  'Notice emotional patterns',
  'Build a quiet journaling habit',
  'Practice calming breathwork',
  'Feel less alone',
  'Sleep & unwind more gently',
]

const FOCUS_OPTIONS = [
  'Morning intention',
  'Midday study pause',
  'Evening decompression',
  'Whenever feelings spike',
]

interface OnboardingPageProps {
  onOpenSettings: () => void
}

export function OnboardingPage({ onOpenSettings }: OnboardingPageProps) {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState(user?.display_name || '')
  const [goals, setGoals] = useState<string[]>(user?.wellbeing_goals || [])
  const [focus, setFocus] = useState(user?.preferred_check_in_focus || '')
  const [analyticsConsent, setAnalyticsConsent] = useState(user?.privacy_analytics_consent ?? true)
  const [aiAcknowledged, setAiAcknowledged] = useState(user?.ai_boundary_acknowledged ?? false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const toggleGoal = (goal: string) => {
    setGoals(prev => (prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]))
  }

  const submit = async (skippedOptional: boolean) => {
    setError('')
    if (!aiAcknowledged) {
      setError('Please confirm that you understand MindCare’s non-clinical AI boundaries before entering.')
      return
    }
    setSubmitting(true)
    try {
      const updated = await completeOnboarding({
        display_name: displayName.trim() || user?.display_name,
        wellbeing_goals: skippedOptional ? [] : goals,
        preferred_check_in_focus: skippedOptional ? null : focus || null,
        ai_boundary_acknowledged: aiAcknowledged,
        privacy_analytics_consent: analyticsConsent,
        skipped_optional: skippedOptional,
      })
      updateUser(updated)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to save onboarding preferences.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void submit(false)
  }

  return (
    <AuthLayout
      eyebrow="WELCOME IN · GENTLE ONBOARDING"
      headingLead="Shape your space"
      headingAccent="at your own pace."
      description="Share only what feels helpful right now. Optional questions can always be skipped or changed later in Settings."
      quote="You never need to optimize your emotions. Even a quiet two-minute check-in counts."
      quoteCaption="01 / YOUR PREFERENCES"
      onOpenSettings={onOpenSettings}
    >
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="auth-card-head">
          <span className="eyebrow">PERSONALIZE (OPTIONAL)</span>
          <h2>Before we begin</h2>
          <p>Only minimal preferences are saved—never sensitive personal or medical records.</p>
        </div>

        {user?.is_minor && (
          <div className="auth-safeguard-box" style={{ marginBottom: 16 }}>
            <ShieldCheck size={16} />
            <div>
              <strong>Student safety note (Under 18)</strong>
              <p>
                MindCare is a private reflection tool for students. If things ever feel unsafe or overwhelming, please
                involve a trusted parent, guardian, teacher, or call 112 in an emergency.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="auth-banner error" role="alert">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="onb-name">Display name</label>
            <input
              id="onb-name"
              value={displayName}
              maxLength={64}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="What should we call you?"
              disabled={submitting}
            />
          </div>

          <div className="auth-field">
            <label>Wellbeing goals (optional)</label>
            <div className="goal-chips">
              {GOAL_OPTIONS.map(g => {
                const active = goals.includes(g)
                return (
                  <button
                    key={g}
                    type="button"
                    className={active ? 'goal-chip active' : 'goal-chip'}
                    onClick={() => toggleGoal(g)}
                    aria-pressed={active}
                  >
                    {active && <Check size={12} />} {g}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="auth-field">
            <label>Preferred rhythm (optional)</label>
            <div className="goal-chips">
              {FOCUS_OPTIONS.map(opt => {
                const active = focus === opt
                return (
                  <button
                    key={opt}
                    type="button"
                    className={active ? 'goal-chip active' : 'goal-chip'}
                    onClick={() => setFocus(active ? '' : opt)}
                    aria-pressed={active}
                  >
                    {opt}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="auth-safeguard-box">
            <Sparkles size={16} />
            <div>
              <strong>Understanding AI Companion boundaries</strong>
              <p>
                MindCare’s Companion is an AI reflection assistant—not a doctor, psychologist, licensed therapist,
                diagnostic tool, or crisis service. It will never diagnose conditions or advise stopping prescribed care.
              </p>
            </div>
          </div>

          <label className="auth-checkbox">
            <input
              type="checkbox"
              checked={analyticsConsent}
              onChange={e => setAnalyticsConsent(e.target.checked)}
              disabled={submitting}
            />
            <span>Allow Emotional Echo to summarize patterns from my own saved check-ins (can turn off anytime).</span>
          </label>

          <label className="auth-checkbox">
            <input
              type="checkbox"
              checked={aiAcknowledged}
              onChange={e => setAiAcknowledged(e.target.checked)}
              disabled={submitting}
            />
            <span>I understand MindCare’s AI limitations and privacy boundaries.</span>
          </label>

          <button type="submit" className="primary-btn auth-submit-btn" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spin" /> Entering MindCare...
              </>
            ) : (
              <>
                Save & enter my space <ArrowRight size={15} />
              </>
            )}
          </button>

          <button
            type="button"
            className="auth-secondary-btn"
            disabled={submitting}
            onClick={() => void submit(true)}
          >
            Skip optional questions
          </button>
        </form>
      </motion.div>
    </AuthLayout>
  )
}
