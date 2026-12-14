import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Edit3, Loader2, LockKeyhole, Trash2, X } from 'lucide-react'
import {
  ApiRequestError,
  CheckInItem,
  createCheckIn,
  deleteCheckIn,
  updateCheckIn,
} from '../api/client'
import { MOODS, MoodDefinition, getMoodById } from '../data/moods'

interface EmotionStudioViewProps {
  entries: CheckInItem[]
  loading: boolean
  error: string
  initialMood: MoodDefinition | null
  onRefresh: () => Promise<void>
  onSavedNavigateHome: () => void
  onNotify: (msg: string) => void
}

export function EmotionStudioView({
  entries,
  loading,
  error,
  initialMood,
  onRefresh,
  onSavedNavigateHome,
  onNotify,
}: EmotionStudioViewProps) {
  const [selected, setSelected] = useState<MoodDefinition | null>(initialMood)
  const [intensity, setIntensity] = useState(3)
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editMoodId, setEditMoodId] = useState<string>('calm')
  const [editIntensity, setEditIntensity] = useState(3)
  const [editNote, setEditNote] = useState('')

  const saveMood = async () => {
    setFormError('')
    if (!selected) {
      onNotify('Choose the feeling that comes closest.')
      return
    }
    setSubmitting(true)
    try {
      await createCheckIn({
        mood_id: selected.id,
        intensity,
        note: note.trim() || null,
      })
      setSelected(null)
      setNote('')
      setIntensity(3)
      await onRefresh()
      onNotify('Your check-in has been saved to your account.')
      onSavedNavigateHome()
    } catch (err) {
      setFormError(err instanceof ApiRequestError ? err.message : 'Could not save check-in.')
    } finally {
      setSubmitting(false)
    }
  }

  const startEdit = (item: CheckInItem) => {
    setEditingId(item.id)
    setEditMoodId(item.mood_id)
    setEditIntensity(item.intensity)
    setEditNote(item.note || '')
  }

  const saveEdit = async (id: string) => {
    setSubmitting(true)
    try {
      await updateCheckIn(id, {
        mood_id: editMoodId,
        intensity: editIntensity,
        note: editNote.trim() || null,
      })
      setEditingId(null)
      await onRefresh()
      onNotify('Check-in updated.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to update check-in.')
    } finally {
      setSubmitting(false)
    }
  }

  const removeCheckIn = async (id: string) => {
    setSubmitting(true)
    try {
      await deleteCheckIn(id)
      await onRefresh()
      onNotify('Check-in deleted.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to delete check-in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <motion.div key="feel" className="page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-intro compact">
        <div>
          <span className="eyebrow">EMOTION STUDIO · NOTICE WITHOUT JUDGEMENT</span>
          <h2>
            Give the feeling
            <br />
            <em>a little room.</em>
          </h2>
          <p>There isn't a right answer. Choose what resonates, even if more than one thing is true.</p>
        </div>
      </div>

      <div className="emotion-layout">
        <section className="surface emotion-picker">
          <span className="eyebrow">01 / WHAT'S PRESENT?</span>
          {formError && (
            <div className="auth-banner error" style={{ marginTop: 14 }}>
              {formError}
            </div>
          )}
          <div className="emotion-options">
            {MOODS.map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelected(m)}
                className={selected?.id === m.id ? 'emotion-option chosen' : 'emotion-option'}
              >
                <span style={{ color: m.color }}>{m.emoji}</span>
                <strong>{m.label}</strong>
                {selected?.id === m.id && <Check size={15} />}
              </button>
            ))}
          </div>
          <div className="intensity-block">
            <div className="intensity-head">
              <strong>How intense does it feel?</strong>
              <span>{['A little', 'Noticeable', 'In the background', 'Strong', 'Overwhelming'][intensity - 1]}</span>
            </div>
            <input
              type="range"
              min="1"
              max="5"
              value={intensity}
              onChange={e => setIntensity(+e.target.value)}
              aria-label="Emotion intensity"
            />
          </div>
          <label className="field-label" htmlFor="emotion-note">
            Anything you'd like to add? <span>OPTIONAL</span>
          </label>
          <textarea
            id="emotion-note"
            className="note-input"
            rows={4}
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="A thought, a moment, a little context..."
          />
          <button type="button" className="primary-btn save-btn" disabled={submitting} onClick={() => void saveMood()}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spin" /> Saving...
              </>
            ) : (
              <>
                Save this moment <ArrowRight size={16} />
              </>
            )}
          </button>
        </section>

        <aside className="emotion-side">
          <div className="prompt-panel">
            <span className="eyebrow">A QUESTION TO SIT WITH</span>
            <h3>{selected ? selected.prompt : 'What might your emotion be trying to tell you?'}</h3>
            <p>Emotions aren't problems to solve. Sometimes they're signals asking to be heard.</p>
          </div>
          <div className="privacy-panel">
            <LockKeyhole size={18} />
            <strong>Private account storage</strong>
            <p>
              Check-ins are stored in your PostgreSQL account space and scoped strictly to your authenticated session.
            </p>
          </div>
        </aside>
      </div>

      <section className="surface" style={{ marginTop: 18 }}>
        <div className="surface-head">
          <div>
            <span className="eyebrow">YOUR CHECK-IN HISTORY</span>
            <h3>Moments you've recorded.</h3>
          </div>
          <span className="chart-note">{entries.length} total</span>
        </div>

        {loading && (
          <div className="empty-state">
            <Loader2 size={22} className="spin" />
            <span>Loading your check-ins...</span>
          </div>
        )}
        {!loading && error && <div className="auth-banner error">{error}</div>}
        {!loading && !error && entries.length === 0 && (
          <div className="empty-state">
            <strong>No check-ins yet.</strong>
            <span>Your saved emotional moments will appear here.</span>
          </div>
        )}
        {!loading &&
          !error &&
          entries.map(item => {
            const mood = getMoodById(item.mood_id)
            const isEditing = editingId === item.id
            return (
              <div className="history-row history-row-extended" key={item.id}>
                <span className="history-emoji" style={{ color: mood.color }}>
                  {mood.emoji}
                </span>
                {isEditing ? (
                  <div className="inline-edit-box">
                    <div className="inline-edit-controls">
                      <select
                        aria-label="Edit mood"
                        value={editMoodId}
                        onChange={e => setEditMoodId(e.target.value)}
                      >
                        {MOODS.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="range"
                        min="1"
                        max="5"
                        value={editIntensity}
                        onChange={e => setEditIntensity(+e.target.value)}
                        aria-label="Edit intensity"
                      />
                      <span>Intensity {editIntensity}/5</span>
                    </div>
                    <input
                      className="inline-edit-input"
                      value={editNote}
                      onChange={e => setEditNote(e.target.value)}
                      placeholder="Optional reflection"
                    />
                    <div className="inline-edit-actions">
                      <button type="button" className="text-link" onClick={() => void saveEdit(item.id)}>
                        <Check size={13} /> Save
                      </button>
                      <button type="button" className="text-link" onClick={() => setEditingId(null)}>
                        <X size={13} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>
                        {mood.label} · Intensity {item.intensity}/5
                      </strong>
                      <small>{item.note || 'A check-in with yourself'}</small>
                    </div>
                    <time>{new Date(item.recorded_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</time>
                    <div className="row-actions">
                      <button type="button" className="icon-btn" aria-label="Edit check-in" onClick={() => startEdit(item)}>
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete check-in"
                        onClick={() => void removeCheckIn(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            )
          })}
      </section>
    </motion.div>
  )
}
