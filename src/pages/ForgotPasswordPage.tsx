import { FormEvent, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import { ApiRequestError, confirmPasswordReset, requestPasswordReset } from '../api/auth'
import { AuthLayout } from '../components/AuthLayout'

interface ForgotPasswordPageProps {
  onOpenSettings: () => void
}

export function ForgotPasswordPage({ onOpenSettings }: ForgotPasswordPageProps) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const urlToken = searchParams.get('token') || ''

  const [mode, setMode] = useState<'request' | 'reset'>(urlToken ? 'reset' : 'request')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState(urlToken)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [requestStatus, setRequestStatus] = useState<{
    message: string
    emailConfigured: boolean
  } | null>(null)

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setRequestStatus(null)

    if (!email.trim()) {
      setError('Please enter the email address associated with your account.')
      return
    }

    setSubmitting(true)
    try {
      const res = await requestPasswordReset(email.trim())
      setRequestStatus({
        message: res.message,
        emailConfigured: Boolean(res.email_delivery_configured),
      })
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message)
      } else {
        setError('Unable to reach the recovery service right now.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!token.trim()) {
      setError('Please enter your single-use recovery token.')
      return
    }
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('New password must be at least 8 characters and include a letter and a number.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const res = await confirmPasswordReset(token.trim(), newPassword)
      navigate('/login', {
        replace: true,
        state: { message: res.message },
      })
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message)
      } else {
        setError('Unable to reset password right now.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY · SECURE SINGLE-USE TOKENS"
      headingLead="Find your way"
      headingAccent="back gently."
      description="Password recovery uses short-lived, single-use tokens stored only as cryptographic digests and revokes active sessions upon reset."
      quote="It is always okay to pause, reset, and pick back up from where you are."
      quoteCaption="03 / ACCOUNT SECURITY"
      onOpenSettings={onOpenSettings}
    >
      <div className="auth-card-head">
        <span className="eyebrow">PASSWORD RECOVERY</span>
        <h2>{mode === 'request' ? 'Reset your password' : 'Choose a new password'}</h2>
        <p>
          {mode === 'request'
            ? 'Enter your email address to initiate a time-limited single-use reset token.'
            : 'Paste your single-use reset token and set a fresh password for your account.'}
        </p>
      </div>

      {error && (
        <div className="auth-banner error" role="alert">
          {error}
        </div>
      )}

      {requestStatus && (
        <div className={requestStatus.emailConfigured ? 'auth-banner success' : 'auth-banner info'} role="status">
          <CheckCircle2 size={15} />
          <div>
            <strong>{requestStatus.emailConfigured ? 'Check your inbox' : 'Email delivery not configured'}</strong>
            <p>{requestStatus.message}</p>
          </div>
        </div>
      )}

      {mode === 'request' ? (
        <form className="auth-form" onSubmit={handleRequestSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="forgot-email">Account email</label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@university.edu"
              disabled={submitting}
              required
            />
          </div>

          <button type="submit" className="primary-btn auth-submit-btn" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spin" /> Creating recovery request...
              </>
            ) : (
              <>
                Request recovery link <ArrowRight size={15} />
              </>
            )}
          </button>

          <button
            type="button"
            className="auth-secondary-btn"
            onClick={() => {
              setError('')
              setMode('reset')
            }}
          >
            <KeyRound size={14} /> I already have a reset token
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleResetSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="reset-token">Single-use recovery token</label>
            <input
              id="reset-token"
              type="text"
              value={token}
              onChange={e => setToken(e.target.value)}
              placeholder="Paste your reset token"
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reset-password">New password</label>
            <div className="auth-password-wrap">
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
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
            <label htmlFor="reset-confirm-password">Confirm new password</label>
            <input
              id="reset-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              disabled={submitting}
              required
            />
          </div>

          <button type="submit" className="primary-btn auth-submit-btn" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spin" /> Updating password...
              </>
            ) : (
              <>
                Update password <ArrowRight size={15} />
              </>
            )}
          </button>

          <button
            type="button"
            className="auth-secondary-btn"
            onClick={() => {
              setError('')
              setMode('request')
            }}
          >
            Back to email request
          </button>
        </form>
      )}

      <div className="auth-card-foot">
        <p>
          Remembered your password?{' '}
          <Link to="/login" className="auth-inline-link strong">
            Back to sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
