import { FormEvent, useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Info,
  Loader2,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  ApiRequestError,
  CompanionMessageItem,
  CompanionStatus,
  ConversationItem,
  createConversation,
  deleteConversation,
  fetchCompanionStatus,
  getConversation,
  listConversations,
  sendCompanionMessage,
} from '../api/client'

interface CompanionViewProps {
  onNotify: (msg: string) => void
}

const SUGGESTED_PROMPTS = [
  'I feel overwhelmed by deadlines right now',
  'I feel disconnected and a bit lonely today',
  'I can’t stop overthinking tonight',
]

export function CompanionView({ onNotify }: CompanionViewProps) {
  const [status, setStatus] = useState<CompanionStatus | null>(null)
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<CompanionMessageItem[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  const loadInitial = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [st, convs] = await Promise.all([fetchCompanionStatus(), listConversations()])
      setStatus(st)
      setConversations(convs)
      if (convs.length > 0) {
        const detail = await getConversation(convs[0].id)
        setActiveId(detail.conversation.id)
        setMessages(detail.messages)
      } else {
        setActiveId(null)
        setMessages([])
      }
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to load Companion.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadInitial()
  }, [loadInitial])

  const openConversation = async (id: string) => {
    setError('')
    try {
      const detail = await getConversation(id)
      setActiveId(detail.conversation.id)
      setMessages(detail.messages)
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not load conversation.')
    }
  }

  const handleNewConversation = async () => {
    setError('')
    try {
      const conv = await createConversation('New conversation')
      setConversations(prev => [conv, ...prev])
      setActiveId(conv.id)
      setMessages([])
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not start conversation.')
    }
  }

  const handleDeleteConversation = async (id: string) => {
    try {
      await deleteConversation(id)
      const next = conversations.filter(c => c.id !== id)
      setConversations(next)
      if (activeId === id) {
        if (next.length > 0) {
          await openConversation(next[0].id)
        } else {
          setActiveId(null)
          setMessages([])
        }
      }
      onNotify('Conversation deleted.')
    } catch (err) {
      onNotify(err instanceof ApiRequestError ? err.message : 'Could not delete conversation.')
    }
  }

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || sending) return
    setError('')
    setSending(true)

    try {
      let targetId = activeId
      if (!targetId) {
        const created = await createConversation('New conversation')
        setConversations(prev => [created, ...prev])
        targetId = created.id
        setActiveId(created.id)
      }

      const exchange = await sendCompanionMessage(targetId, trimmed)
      setInput('')
      setMessages(prev => [...prev, exchange.user_message, exchange.assistant_message])
      const updatedList = await listConversations()
      setConversations(updatedList)
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to send message to AI Companion right now.'
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <motion.div
      key="companion"
      className="page chat-page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="chat-heading">
        <div>
          <span className="eyebrow">
            MINDCARE COMPANION · {status?.mode === 'ai_provider' ? 'AI REFLECTION' : 'LOCAL REFLECTION MODE'}
          </span>
          <h2>
            You can start
            <br />
            <em>mid-sentence.</em>
          </h2>
          <p>
            {status?.boundary_notice ||
              'Supportive reflection assistant—not a doctor, psychologist, licensed therapist, or emergency service.'}
          </p>
        </div>
        <div className="companion-orb">
          <Sparkles size={28} />
        </div>
      </div>

      {status && status.mode === 'local_reflection' && (
        <div className="auth-banner info" style={{ maxWidth: 960, marginBottom: 16 }}>
          <Info size={16} />
          <div>
            <strong>Local reflection mode</strong>
            <p>
              MindCare is using guided, rule-based reflection prompts without a paid external AI model. Responses are
              supportive prompts—not AI-generated clinical advice. Crisis escalation (112) remains active.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="auth-banner error" style={{ maxWidth: 960, marginBottom: 16 }} role="alert">
          {error}
        </div>
      )}

      <div className="companion-workspace">
        <aside className="surface conversation-list">
          <div className="surface-head" style={{ marginBottom: 12 }}>
            <div>
              <span className="eyebrow">CONVERSATIONS</span>
            </div>
            <button type="button" className="text-link" onClick={() => void handleNewConversation()}>
              <MessageSquarePlus size={14} /> New
            </button>
          </div>
          {conversations.length === 0 ? (
            <p className="conv-empty">Your saved threads will appear here.</p>
          ) : (
            <div className="conv-items">
              {conversations.map(c => (
                <div key={c.id} className={activeId === c.id ? 'conv-item active' : 'conv-item'}>
                  <button type="button" className="conv-select" onClick={() => void openConversation(c.id)}>
                    <span>{c.title}</span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Delete conversation"
                    onClick={() => void handleDeleteConversation(c.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        <div className="chat-shell" style={{ maxWidth: '100%' }}>
          <div className="chat-top">
            <div className="chat-avatar">
              <Sparkles size={17} />
            </div>
            <div>
              <strong>Your companion</strong>
              <small>
                <i /> {status?.status_label || 'Local reflection mode'}
              </small>
            </div>
            <span className="chat-safe">
              <ShieldCheck size={14} /> Private account thread
            </span>
          </div>

          <div className="chat-messages">
            {loading ? (
              <div className="empty-state">
                <Loader2 size={20} className="spin" />
                <span>Loading conversation...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="bubble-row ai">
                <div className="chat-avatar tiny">
                  <Sparkles size={13} />
                </div>
                <div className="bubble">
                  Hey. You don't have to organise your thoughts or make them sound okay. What's been taking up space
                  in your mind lately?
                </div>
              </div>
            ) : (
              messages.map(m => (
                <div key={m.id} className={m.role === 'assistant' ? 'bubble-row ai' : 'bubble-row me'}>
                  {m.role === 'assistant' && (
                    <div className="chat-avatar tiny">
                      <Sparkles size={13} />
                    </div>
                  )}
                  <div className={m.safety_flagged && m.role === 'assistant' ? 'bubble safety-bubble' : 'bubble'}>
                    {m.content}
                    {m.role === 'assistant' &&
                      (m.provider === 'local_reflection_mode' || m.provider === 'local_reflection_fallback') && (
                        <span className="bubble-mode-note">Local reflection mode · Rule-based</span>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="suggestions">
            {SUGGESTED_PROMPTS.map(s => (
              <button key={s} type="button" onClick={() => setInput(s)}>
                {s}
              </button>
            ))}
          </div>

          <form className="chat-input" onSubmit={handleSend}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Write what’s on your mind..."
              disabled={sending}
            />
            <button type="submit" aria-label="Send message" disabled={sending || !input.trim()}>
              {sending ? <Loader2 size={15} className="spin" /> : <Send size={17} />}
            </button>
          </form>
        </div>
      </div>

      <p className="disclaimer">
        MindCare Companion is not a therapist, doctor, diagnostic service, or emergency crisis line, and will never
        advise stopping prescribed treatment. In immediate danger, call 112 (India) or local emergency services.
      </p>
    </motion.div>
  )
}
