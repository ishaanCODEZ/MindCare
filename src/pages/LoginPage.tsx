import { FormEvent, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole } from 'lucide-react'
import { ApiRequestError } from '../api/auth'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'

interface LoginPageProps {
  onOpenSettings: () => void
}

export function LoginPage({ onOpenSettings }: LoginPageProps) {
  const { login, authNotice, setAuthNotice } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectState = location.state as { from?: { pathname?: string }; message?: string } | null

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const infoBanner = redirectState?.message || authNotice

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setAuthNotice(null)

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }

    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      const target = redirectState?.from?.pathname || '/dashboard'
      navigate(target, { replace: true })
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message)
      } else {
        setError('Unable to sign in right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="WELCOME BACK · YOUR QUIET SPACE"
      headingLead="Step back into"
      headingAccent="your own pace."
      description="Take a breath. Your reflections, check-ins, and calm corner wait for you without judgement or urgency."
      quote="You do not have to carry everything in silence. Even naming what feels heavy is a meaningful beginning."
      quoteCaption="01 / A GENTLE RETURN"
      onOpenSettings={onOpenSettings}
    >
      <div className="auth-card-head">
        <span className="eyebrow">SIGN IN</span>
        <h2>Enter your space</h2>
        <p>Sign in with the email and password for your MindCare account.</p>
      </div>

      {infoBanner && <div className="auth-banner info">{infoBanner}</div>}
      {error && (
        <div className="auth-banner error" role="alert">
          {error}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@university.edu"
            disabled={submitting}
            required
          />
        </div>

        <div className="auth-field">
          <div className="auth-label-row">
            <label htmlFor="login-password">Password</label>
            <Link to="/forgot-password" className="auth-inline-link">
              Forgot password?
            </Link>
          </div>
          <div className="auth-password-wrap">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter your password"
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

        <button type="submit" className="primary-btn auth-submit-btn" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={15} className="spin" /> Signing in...
            </>
          ) : (
            <>
              Sign in to MindCare <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div className="auth-card-foot">
        <p>
          New to MindCare?{' '}
          <Link to="/register" className="auth-inline-link strong">
            Create your space
          </Link>
        </p>
        <span className="auth-cookie-note">
          <LockKeyhole size={12} /> Protected with Argon2 hashing & HTTP-only session cookies.
        </span>
      </div>
    </AuthLayout>
  )
}
