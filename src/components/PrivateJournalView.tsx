import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BookHeart,
  Check,
  Download,
  Edit3,
  Loader2,
  LockKeyhole,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  ApiRequestError,
  JournalItem,
  createJournalEntry,
  deleteJournalEntry,
  exportJournalEntries,
  listJournalEntries,
  updateJournalEntry,
} from '../api/client'
import { MOODS } from '../data/moods'

interface PrivateJournalViewProps {
  onNotify: (msg: string) => void
}

export function PrivateJournalView({ onNotify }: PrivateJournalViewProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [moodTag, setMoodTag] = useState('')
  const [entries, setEntries] = useState<JournalItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [filterMood, setFilterMood] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const [editMoodTag, setEditMoodTag] = useState('')

  const loadEntries = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const rows = await listJournalEntries(searchQuery, filterMood)
      setEntries(rows)
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to load journal entries.')
    } finally {
      setLoading(false)
    }
  }, [searchQuery, filterMood])

  useEffect(() => {
    void loadEntries()
  }, [loadEntries])

  const handleCreate = async () => {
    if (!content.trim()) {
      onNotify('Write a little something first.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await createJournalEntry({
        title: title.trim() || null,
        content: content.trim(),
        mood_tag: moodTag || null,
      })
      setTitle('')
      setContent('')
      setMoodTag('')
      await loadEntries()
      onNotify('Your private reflection has been saved.')
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to save journal entry.')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (item: JournalItem) => {
    setEditingId(item.id)
    setEditTitle(item.title || '')
    setEditContent(item.content)
    setEditMoodTag(item.mood_tag || '')
  }

  const saveEdit = async (id: string) => {
    if (!editContent.trim()) return
    setSaving(true)
    try {
      await updateJournalEntry(id, {
        title: editTitle.trim() || null,
        content: editContent.trim(),
        mood_tag: editMoodTag || null,
      })
      setEditingId(null)
      await loadEntries()
      onNotify('Reflection updated.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to update entry.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await deleteJournalEntry(id)
      setEntries(prev => prev.filter(item => item.id !== id))
      onNotify('Journal entry deleted.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to delete entry.')
    }
  }

  const handleExport = async () => {
    try {
      const payload = await exportJournalEntries()
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mindcare-journal-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      onNotify('Journal archive downloaded.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Unable to export journal.')
    }
  }

  return (
    <motion.div key="journal" className="page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-intro compact">
        <div>
          <span className="eyebrow">PRIVATE JOURNAL · WRITE WITHOUT EDITING YOURSELF</span>
          <h2>
            Let it out.
            <br />
            <em>It can stay here.</em>
          </h2>
          <p>
            Private by default, tied solely to your account, and never accessible to counsellors without explicit
            consent.
          </p>
        </div>
        <button type="button" className="auth-secondary-btn" style={{ width: 'auto' }} onClick={() => void handleExport()}>
          <Download size={14} /> Export JSON
        </button>
      </div>

      {error && (
        <div className="auth-banner error" style={{ marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div className="journal-layout">
        <section className="surface journal-editor">
          <span className="eyebrow">A PAGE FOR TODAY</span>
          <input
            className="journal-title-input"
            value={title}
            maxLength={140}
            onChange={e => setTitle(e.target.value)}
            placeholder="Optional heading..."
          />
          <textarea
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder="Start anywhere. What happened? What did it bring up? What do you wish someone understood?"
          />
          <div className="journal-meta-row">
            <label htmlFor="journal-mood-tag">Mood tag (optional)</label>
            <select
              id="journal-mood-tag"
              value={moodTag}
              onChange={e => setMoodTag(e.target.value)}
            >
              <option value="">None</option>
              {MOODS.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="editor-foot">
            <span>
              <LockKeyhole size={13} /> Private to your account · Never logged
            </span>
            <button type="button" className="primary-btn" disabled={saving} onClick={() => void handleCreate()}>
              {saving ? 'Saving...' : 'Save reflection'} <ArrowRight size={15} />
            </button>
          </div>
        </section>

        <section className="surface">
          <div className="surface-head">
            <div>
              <span className="eyebrow">YOUR WRITING</span>
              <h3>Pages from your days.</h3>
            </div>
          </div>

          <div className="journal-filters">
            <div className="journal-search-wrap">
              <Search size={13} />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search reflections..."
                aria-label="Search journal entries"
              />
            </div>
            <select
              value={filterMood}
              onChange={e => setFilterMood(e.target.value)}
              aria-label="Filter journal by mood"
            >
              <option value="">All moods</option>
              {MOODS.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="empty-state">
              <Loader2 size={22} className="spin" />
              <span>Loading your private pages...</span>
            </div>
          ) : entries.length ? (
            entries.map(j => (
              <article className="journal-entry" key={j.id}>
                {editingId === j.id ? (
                  <div className="inline-edit-box">
                    <input
                      className="inline-edit-input"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      placeholder="Optional heading"
                    />
                    <textarea
                      className="note-input"
                      rows={4}
                      value={editContent}
                      onChange={e => setEditContent(e.target.value)}
                    />
                    <div className="inline-edit-controls">
                      <select value={editMoodTag} onChange={e => setEditMoodTag(e.target.value)}>
                        <option value="">No mood tag</option>
                        {MOODS.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <button type="button" className="text-link" onClick={() => void saveEdit(j.id)}>
                        <Check size={13} /> Save
                      </button>
                      <button type="button" className="text-link" onClick={() => setEditingId(null)}>
                        <X size={13} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="journal-entry-head">
                      <time>{new Date(j.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</time>
                      {j.mood_tag && <span className="journal-tag">{j.mood_tag}</span>}
                    </div>
                    {j.title && <strong className="journal-entry-title">{j.title}</strong>}
                    <p>{j.content}</p>
                    <div className="journal-entry-actions">
                      <button type="button" className="text-link" onClick={() => startEdit(j)}>
                        <Edit3 size={12} /> Edit
                      </button>
                      <button type="button" className="text-link" onClick={() => void handleDelete(j.id)}>
                        <Trash2 size={12} /> Delete
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))
          ) : (
            <div className="empty-state">
              <BookHeart size={26} />
              <strong>Your pages will live here.</strong>
              <span>Write a little when you're ready.</span>
            </div>
          )}
        </section>
      </div>
    </motion.div>
  )
}
