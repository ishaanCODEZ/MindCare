import { FormEvent, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Compass,
  Download,
  KeyRound,
  LockKeyhole,
  Palette,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react'
import {
  ApiRequestError,
  changeMyPassword,
  deleteMyAccount,
  exportMyData,
  updateMyProfile,
} from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { THEMES, ThemePreference, getThemeConfig, resolveThemeId } from '../themes'

interface SettingsModalProps {
  open: boolean
  onClose: () => void
  onNotify?: (msg: string) => void
}

type SettingsTab = 'appearance' | 'profile' | 'privacy' | 'security'

const GOAL_CHOICES = [
  'Manage academic stress',
  'Notice emotional patterns',
  'Build a quiet journaling habit',
  'Practice calming breathwork',
  'Feel less alone',
  'Sleep & unwind more gently',
]

export function SettingsModal({ open, onClose, onNotify }: SettingsModalProps) {
  const { user, updateUser, setAuthNotice, refreshUser } = useAuth()
  const { themePref, systemDark, setThemePref } = useTheme()
  const navigate = useNavigate()

  const [tab, setTab] = useState<SettingsTab>('appearance')
  const [displayName, setDisplayName] = useState(user?.display_name || '')
  const [goals, setGoals] = useState<string[]>(user?.wellbeing_goals || [])
  const [focus, setFocus] = useState(user?.preferred_check_in_focus || '')
  const [analyticsConsent, setAnalyticsConsent] = useState(user?.privacy_analytics_consent ?? true)
  const [counsellorConsent, setCounsellorConsent] = useState(user?.counsellor_share_consent ?? false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deletePhrase, setDeletePhrase] = useState('')

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setTab('appearance')
    setError('')
    if (user) {
      setDisplayName(user.display_name)
      setGoals(user.wellbeing_goals || [])
      setFocus(user.preferred_check_in_focus || '')
      setAnalyticsConsent(user.privacy_analytics_consent)
      setCounsellorConsent(user.counsellor_share_consent)
    }
  }, [open, user])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const selectTheme = async (pref: ThemePreference) => {
    setThemePref(pref)
    const resolved = getThemeConfig(resolveThemeId(pref, systemDark))
    onNotify?.(
      pref === 'system'
        ? `Matching device appearance (${resolved.name}).`
        : `Theme set to ${resolved.name}.`
    )
    if (user) {
      try {
        const updated = await updateMyProfile({ theme_preference: pref })
        updateUser(updated)
      } catch {
        // Keep local UI responsive even if offline
      }
    }
  }

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setBusy(true)
    try {
      const updated = await updateMyProfile({
        display_name: displayName.trim() || user.display_name,
        wellbeing_goals: goals,
        preferred_check_in_focus: focus.trim() || null,
      })
      updateUser(updated)
      onNotify?.('Profile preferences updated.')
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to save profile.')
    } finally {
      setBusy(false)
    }
  }

  const savePrivacy = async (nextAnalytics: boolean, nextCounsellor: boolean) => {
    if (!user) return
    setError('')
    setBusy(true)
    try {
      const updated = await updateMyProfile({
        privacy_analytics_consent: nextAnalytics,
        counsellor_share_consent: nextCounsellor,
      })
      updateUser(updated)
      setAnalyticsConsent(updated.privacy_analytics_consent)
      setCounsellorConsent(updated.counsellor_share_consent)
      onNotify?.('Privacy settings saved.')
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to save privacy settings.')
    } finally {
      setBusy(false)
    }
  }

  const handleExportAll = async () => {
    if (!user) return
    setError('')
    setBusy(true)
    try {
      const bundle = await exportMyData()
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mindcare-export-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      onNotify?.('Personal data archive downloaded.')
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to export data.')
    } finally {
      setBusy(false)
    }
  }

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await changeMyPassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      onNotify?.(res.message)
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to update password.')
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await deleteMyAccount(deletePassword, deletePhrase)
      await refreshUser()
      setAuthNotice('Your MindCare account and stored data have been permanently deleted.')
      onClose()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to delete account.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="settings-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="settings-content"
            initial={{ y: 18, scale: 0.98, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, scale: 0.98, opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="settings-head">
              <div>
                <span className="eyebrow">APPEARANCE & SETTINGS</span>
                <h2 id="settings-modal-title" className="settings-title">
                  Your <em>preferences.</em>
                </h2>
                <p className="settings-subtitle">
                  Customize atmosphere, profile, privacy consent, and account security.
                </p>
              </div>
              <button
                type="button"
                className="settings-close-icon"
                aria-label="Close settings"
                onClick={onClose}
              >
                <X size={16} />
              </button>
            </div>

            {user && (
              <div className="settings-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'appearance'}
                  className={tab === 'appearance' ? 'settings-tab active' : 'settings-tab'}
                  onClick={() => {
                    setError('')
                    setTab('appearance')
                  }}
                >
                  <Palette size={13} /> Themes
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'profile'}
                  className={tab === 'profile' ? 'settings-tab active' : 'settings-tab'}
                  onClick={() => {
                    setError('')
                    setTab('profile')
                  }}
                >
                  <UserIcon size={13} /> Profile
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'privacy'}
                  className={tab === 'privacy' ? 'settings-tab active' : 'settings-tab'}
                  onClick={() => {
                    setError('')
                    setTab('privacy')
                  }}
                >
                  <ShieldCheck size={13} /> Privacy
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'security'}
                  className={tab === 'security' ? 'settings-tab active' : 'settings-tab'}
                  onClick={() => {
                    setError('')
                    setTab('security')
                  }}
                >
                  <KeyRound size={13} /> Security
                </button>
              </div>
            )}

            {error && (
              <div className="auth-banner error" role="alert">
                {error}
              </div>
            )}

            {tab === 'appearance' && (
              <>
                <button
                  type="button"
                  className={themePref === 'system' ? 'system-toggle active' : 'system-toggle'}
                  onClick={() => void selectTheme('system')}
                >
                  <div className="system-toggle-info">
                    <Compass size={17} />
                    <div>
                      <strong>Match system appearance</strong>
                      <small>
                        Uses {systemDark ? 'Ember (dark)' : 'Soft Paper (light)'} based on your device setting
                      </small>
                    </div>
                  </div>
                  <span className="system-badge">{themePref === 'system' ? 'Active' : 'Auto'}</span>
                </button>

                <div className="theme-grid">
                  {THEMES.map(t => {
                    const isSelected = themePref === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={isSelected ? 'theme-card active' : 'theme-card'}
                        onClick={() => void selectTheme(t.id)}
                        aria-pressed={isSelected}
                      >
                        <div className="theme-preview" style={{ background: t.swatches.bg }}>
                          <div className="theme-preview-top">
                            <span className="theme-preview-bar" style={{ background: t.swatches.secondary }} />
                            <span className="theme-preview-dot" style={{ background: t.swatches.accent }} />
                          </div>
                          <div className="theme-preview-chips">
                            <span className="theme-swatch-chip" style={{ background: t.swatches.panel }} />
                            <span className="theme-swatch-chip" style={{ background: t.swatches.accent }} />
                            <span className="theme-swatch-chip" style={{ background: t.swatches.secondary }} />
                            <span className="theme-preview-card" style={{ background: t.swatches.panel }} />
                          </div>
                        </div>
                        <div className="theme-meta">
                          <div>
                            <span className="theme-label">{t.name}</span>
                            <span className="theme-desc">{t.description}</span>
                          </div>
                          {isSelected && (
                            <span className="theme-check">
                              <Check size={12} />
                            </span>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            {tab === 'profile' && user && (
              <form className="auth-form" onSubmit={saveProfile}>
                <div className="auth-field">
                  <label htmlFor="settings-display-name">Display name</label>
                  <input
                    id="settings-display-name"
                    value={displayName}
                    maxLength={64}
                    onChange={e => setDisplayName(e.target.value)}
                    disabled={busy}
                  />
                </div>
                <div className="auth-field">
                  <label htmlFor="settings-focus">Preferred check-in rhythm (optional)</label>
                  <input
                    id="settings-focus"
                    value={focus}
                    maxLength={64}
                    onChange={e => setFocus(e.target.value)}
                    placeholder="e.g. Evening decompression"
                    disabled={busy}
                  />
                </div>
                <div className="auth-field">
                  <label>Wellbeing goals</label>
                  <div className="goal-chips">
                    {GOAL_CHOICES.map(g => {
                      const active = goals.includes(g)
                      return (
                        <button
                          key={g}
                          type="button"
                          className={active ? 'goal-chip active' : 'goal-chip'}
                          onClick={() =>
                            setGoals(prev => (prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]))
                          }
                        >
                          {g}
                        </button>
                      )
                    })}
                  </div>
                </div>
                <button type="submit" className="primary-btn" disabled={busy}>
                  Save profile changes
                </button>
              </form>
            )}

            {tab === 'privacy' && user && (
              <div className="auth-form">
                <label className="auth-checkbox">
                  <input
                    type="checkbox"
                    checked={analyticsConsent}
                    disabled={busy}
                    onChange={e => void savePrivacy(e.target.checked, counsellorConsent)}
                  />
                  <span>
                    <strong>Emotional Echo analytics</strong> — Allow MindCare to summarize your own check-in trends
                    and word frequencies.
                  </span>
                </label>

                <label className="auth-checkbox">
                  <input
                    type="checkbox"
                    checked={counsellorConsent}
                    disabled={busy}
                    onChange={e => void savePrivacy(analyticsConsent, e.target.checked)}
                  />
                  <span>
                    <strong>Future counsellor sharing consent (revoked by default)</strong> — Currently no external
                    counsellor portal is linked; journals remain strictly private to your account.
                  </span>
                </label>

                <div className="settings-divider-box">
                  <div>
                    <strong>Export all my personal data</strong>
                    <p>Download a JSON archive of your account, check-ins, journals, conversations, and Inner Atlas.</p>
                  </div>
                  <button
                    type="button"
                    className="auth-secondary-btn"
                    style={{ width: 'auto' }}
                    disabled={busy}
                    onClick={() => void handleExportAll()}
                  >
                    <Download size={14} /> Export JSON
                  </button>
                </div>
              </div>
            )}

            {tab === 'security' && user && (
              <div className="settings-security-stack">
                <form className="auth-form" onSubmit={handlePasswordChange}>
                  <strong className="settings-section-title">Change password</strong>
                  <div className="auth-form-row">
                    <div className="auth-field">
                      <label htmlFor="cur-pw">Current password</label>
                      <input
                        id="cur-pw"
                        type="password"
                        value={currentPassword}
                        onChange={e => setCurrentPassword(e.target.value)}
                        required
                        disabled={busy}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="new-pw">New password</label>
                      <input
                        id="new-pw"
                        type="password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        placeholder="8+ chars, letter & number"
                        required
                        disabled={busy}
                      />
                    </div>
                  </div>
                  <button type="submit" className="auth-secondary-btn" disabled={busy}>
                    Update password
                  </button>
                </form>

                <form className="auth-form settings-danger-zone" onSubmit={handleDeleteAccount}>
                  <strong className="settings-section-title danger">
                    <Trash2 size={14} /> Permanently delete account
                  </strong>
                  <p className="settings-subtitle">
                    This permanently deletes your account, check-ins, journals, conversations, and Inner Atlas data.
                  </p>
                  <div className="auth-form-row">
                    <div className="auth-field">
                      <label htmlFor="del-pw">Confirm password</label>
                      <input
                        id="del-pw"
                        type="password"
                        value={deletePassword}
                        onChange={e => setDeletePassword(e.target.value)}
                        required
                        disabled={busy}
                      />
                    </div>
                    <div className="auth-field">
                      <label htmlFor="del-phrase">Type DELETE</label>
                      <input
                        id="del-phrase"
                        value={deletePhrase}
                        onChange={e => setDeletePhrase(e.target.value)}
                        placeholder="DELETE"
                        required
                        disabled={busy}
                      />
                    </div>
                  </div>
                  <button type="submit" className="danger-btn" disabled={busy}>
                    Permanently delete my account
                  </button>
                </form>
              </div>
            )}

            <div className="settings-footer">
              <span className="settings-note">
                <LockKeyhole size={12} />{' '}
                {user ? 'Preferences synced with your account.' : 'Theme saved locally in this browser.'}
              </span>
              <button type="button" className="primary-btn" onClick={onClose}>
                Done <Check size={15} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
