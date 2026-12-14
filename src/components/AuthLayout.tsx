import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

interface AuthLayoutProps {
  eyebrow: string
  headingLead: string
  headingAccent: string
  description: string
  quote: string
  quoteCaption: string
  onOpenSettings: () => void
  children: React.ReactNode
}

export function AuthLayout({
  eyebrow,
  headingLead,
  headingAccent,
  description,
  quote,
  quoteCaption,
  onOpenSettings,
  children,
}: AuthLayoutProps) {
  const { activeTheme } = useTheme()

  return (
    <div className="auth-screen">
      <div className="welcome-grain" />

      <header className="auth-topbar">
        <Link to="/" className="brand auth-brand-link" aria-label="Back to MindCare welcome">
          <span className="brand-symbol">m</span>
          <span>
            mindcare<small>STUDENT EMOTIONAL WELLBEING</small>
          </span>
        </Link>

        <div className="auth-topbar-actions">
          <Link to="/" className="auth-back-link">
            <ArrowLeft size={14} /> Welcome
          </Link>
          <button
            type="button"
            className="theme-pill-btn"
            onClick={onOpenSettings}
            aria-label="Theme settings"
          >
            <span className="theme-pill-dot" />
            <span className="theme-pill-label">{activeTheme.name}</span>
          </button>
        </div>
      </header>

      <div className="auth-grid">
        <motion.aside
          className="auth-aside"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="auth-aside-copy">
            <span className="eyebrow">{eyebrow}</span>
            <h1>
              {headingLead}
              <br />
              <em>{headingAccent}</em>
            </h1>
            <p>{description}</p>
          </div>

          <div className="auth-sanctuary-card">
            <div className="auth-orb-mini" />
            <div className="auth-sanctuary-inner">
              <span className="eyebrow">{quoteCaption}</span>
              <blockquote>“{quote}”</blockquote>
              <div className="auth-trust-row">
                <span>
                  <LockKeyhole size={12} /> HTTP-only session cookies
                </span>
                <span>
                  <ShieldCheck size={12} /> Private by design
                </span>
              </div>
            </div>
          </div>
        </motion.aside>

        <motion.section
          className="auth-card"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
        >
          {children}
        </motion.section>
      </div>

      <footer className="auth-bottom">
        <span>MINDCARE · A QUIET SPACE THAT LISTENS</span>
        <span>NOT A CRISIS OR CLINICAL SERVICE · EMERGENCY: 112</span>
      </footer>
    </div>
  )
}
