import { FormEvent, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { ApiRequestError } from '../api/auth'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'

interface RegisterPageProps {
  onOpenSettings: () => void
}

function getAgeFromDob(dob: string): number | null {
  if (!dob) return null
  const parsed = new Date(`${dob}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return null
  const today = new Date()
  let age = today.getFullYear() - parsed.getFullYear()
  const mDiff = today.getMonth() - parsed.getMonth()
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < parsed.getDate())) {
    age -= 1
  }
  return age
}

export function RegisterPage({ onOpenSettings }: RegisterPageProps) {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [guardianEmail, setGuardianEmail] = useState('')
  const [guardianConsent, setGuardianConsent] = useState(false)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), [])
  const age = useMemo(() => getAgeFromDob(dateOfBirth), [dateOfBirth])
  const isUnder13 = age !== null && age < 13
  const isMinor = age !== null && age >= 13 && age < 18

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!displayName.trim()) {
      setError('Please share what we should call you.')
      return
    }
    if (!email.trim()) {
      setError('Please enter a valid email address.')
      return
    }
    if (!dateOfBirth || age === null || age < 0 || age > 120) {
      setError('Please enter a valid date of birth.')
      return
    }
    if (isUnder13) {
      setError(
        'MindCare accounts require users to be at least 13 years old. Please reach out to a trusted adult or support service if you need care.'
      )
      return
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include both a letter and a number.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (isMinor) {
      if (!guardianEmail.trim()) {
        setError('A parent or legal guardian email is required for users under 18.')
        return
      }
      if (guardianEmail.trim().toLowerCase() === email.trim().toLowerCase()) {
        setError('Guardian email must be different from your own account email.')
        return
      }
      if (!guardianConsent) {
        setError('Please confirm parent or legal guardian consent before continuing.')
        return
      }
    }
    if (!termsAccepted) {
      setError('Please acknowledge MindCare’s privacy and non-clinical care notice.')
      return
    }

    setSubmitting(true)
    try {
      await register({
        display_name: displayName.trim(),
        email: email.trim(),
        password,
        date_of_birth: dateOfBirth,
        terms_accepted: termsAccepted,
        guardian_consent_confirmed: isMinor ? guardianConsent : false,
        guardian_email: isMinor ? guardianEmail.trim() : null,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message)
      } else {
        setError('Unable to create your account right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="BEGIN WITH CARE · CREATE ACCOUNT"
      headingLead="A quiet room"
      headingAccent="made for you."
      description="Create your personal MindCare account to keep your space grounded, thoughtful, and authentically yours."
      quote="You don’t have to have everything figured out before you begin. Starting gently still counts."
      quoteCaption="02 / SAFE BOUNDARIES"
      onOpenSettings={onOpenSettings}
    >
      <div className="auth-card-head">
        <span className="eyebrow">CREATE ACCOUNT</span>
        <h2>Create your space</h2>
        <p>Age verification and safeguarding consent help keep student spaces responsible.</p>
      </div>

      {error && (
        <div className="auth-banner error" role="alert">
          {error}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-form-row">
          <div className="auth-field">
            <label htmlFor="reg-name">What should we call you?</label>
            <input
              id="reg-name"
              type="text"
              autoComplete="given-name"
              maxLength={64}
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Ishaan"
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-dob">Date of birth</label>
            <input
              id="reg-dob"
              type="date"
              max={todayIso}
              value={dateOfBirth}
              onChange={e => setDateOfBirth(e.target.value)}
              disabled={submitting}
              required
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="reg-email">Email address</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@university.edu"
            disabled={submitting}
            required
          />
        </div>

        <div className="auth-form-row">
          <div className="auth-field">
            <label htmlFor="reg-password">Password</label>
            <div className="auth-password-wrap">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="8+ chars, letter & number"
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="auth-eye-btn"
                onClick={() => setShowPassword(s => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="reg-confirm-password">Confirm password</label>
            <input
              id="reg-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              disabled={submitting}
              required
            />
          </div>
        </div>

        {isUnder13 && (
          <div className="auth-safeguard-box danger" role="status">
            <AlertTriangle size={16} />
            <div>
              <strong>Age requirement notice</strong>
              <p>
                MindCare accounts are designed for ages 13 and older. If you are under 13 and feeling overwhelmed,
                please talk with a parent, guardian, school counsellor, or call emergency services (112 in India) if
                you need immediate help.
              </p>
            </div>
          </div>
        )}

        {isMinor && (
          <div className="auth-safeguard-box" role="region" aria-label="Under-18 safeguarding consent">
            <ShieldCheck size={16} />
            <div className="auth-safeguard-body">
              <strong>Under-18 safeguarding & guardian consent</strong>
              <p>
                Because you are under 18, please confirm a parent or legal guardian is aware of your MindCare account.
                Remember that MindCare does not replace a trusted adult or professional care.
              </p>

              <div className="auth-field compact">
                <label htmlFor="reg-guardian-email">Parent or legal guardian email</label>
                <input
                  id="reg-guardian-email"
                  type="email"
                  value={guardianEmail}
                  onChange={e => setGuardianEmail(e.target.value)}
                  placeholder="parent.or.guardian@example.com"
                  disabled={submitting}
                  required={isMinor}
                />
              </div>

              <label className="auth-checkbox">
                <input
                  type="checkbox"
                  checked={guardianConsent}
                  onChange={e => setGuardianConsent(e.target.checked)}
                  disabled={submitting}
                />
                <span>
                  I confirm my parent or legal guardian consents to my creating this MindCare account.
                </span>
              </label>
            </div>
          </div>
        )}

        <label className="auth-checkbox">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={e => setTermsAccepted(e.target.checked)}
            disabled={submitting}
          />
          <span>
            I understand MindCare is a personal emotional wellbeing tool, not therapy, diagnosis, or a crisis service.
          </span>
        </label>

        <button
          type="submit"
          className="primary-btn auth-submit-btn"
          disabled={submitting || isUnder13}
        >
          {submitting ? (
            <>
              <Loader2 size={15} className="spin" /> Creating your space...
            </>
          ) : (
            <>
              Create account <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div className="auth-card-foot">
        <p>
          Already have an account?{' '}
          <Link to="/login" className="auth-inline-link strong">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
