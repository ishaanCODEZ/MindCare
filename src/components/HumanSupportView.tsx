import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Copy, Heart, PhoneCall, ShieldCheck } from 'lucide-react'
import { SupportResourcesData, fetchSupportResources } from '../api/client'

interface HumanSupportViewProps {
  onNotify: (msg: string) => void
}

const FALLBACK_SUPPORT: SupportResourcesData = {
  ai_vs_human_notice:
    'MindCare tools and the AI Companion are self-reflection aids, not clinicians. For ongoing distress, connecting with a qualified human professional or trusted person matters.',
  emergency_guidance:
    'If you may be in immediate danger, call 112 (India) or local emergency services, or go to the nearest hospital emergency department.',
  resources: [
    {
      id: 'india-112',
      category: 'emergency',
      title: 'Immediate Emergency Response (India)',
      description: '24/7 national emergency number for urgent safety or medical assistance.',
      contact_label: 'Call 112',
      phone_or_action: 'tel:112',
      verified_scope: 'National emergency helpline (India)',
    },
    {
      id: 'campus-counselling',
      category: 'institutional',
      title: 'Your University Counselling & Student Wellness Office',
      description:
        'Check your university student portal or student affairs office for official confidential appointments. MindCare does not display fabricated availability.',
      contact_label: 'Copy outreach email draft',
      phone_or_action: null,
      verified_scope: 'Institutional guidance',
    },
    {
      id: 'trusted-circle',
      category: 'trusted_circle',
      title: 'Someone You Trust',
      description: 'A friend, family member, mentor, or resident advisor can be a safe first bridge.',
      contact_label: 'Copy conversation starter',
      phone_or_action: null,
      verified_scope: 'Personal support circle',
    },
  ],
}

export function HumanSupportView({ onNotify }: HumanSupportViewProps) {
  const [data, setData] = useState<SupportResourcesData>(FALLBACK_SUPPORT)
  const [showReferralGuide, setShowReferralGuide] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await fetchSupportResources()
        if (active) setData(res)
      } catch {
        // Keep verified static fallback
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      onNotify(`${label} copied to clipboard.`)
    } catch {
      onNotify('Clipboard access unavailable — you can copy the wording manually.')
    }
  }

  return (
    <motion.div key="support" className="page" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="page-intro compact">
        <div>
          <span className="eyebrow">HUMAN SUPPORT · CONNECTION MATTERS</span>
          <h2>
            You don't have to
            <br />
            <em>figure it out alone.</em>
          </h2>
          <p>{data.ai_vs_human_notice}</p>
        </div>
      </div>

      <div className="support-grid">
        <div className="support-feature">
          <span className="eyebrow">A GOOD PLACE TO BEGIN</span>
          <h3>
            Talk to someone
            <br />
            who can listen.
          </h3>
          <p>
            Reach out to your university’s official counselling or student support office to verify real appointment
            availability and confidentiality policies. MindCare never fabricates counsellor schedules.
          </p>
          <div className="row-actions" style={{ flexWrap: 'wrap', marginTop: 14 }}>
            <button
              type="button"
              className="light-btn"
              onClick={() =>
                void copyText(
                  'Hello Student Counselling Team,\nI would like to ask about booking a confidential student wellbeing appointment and current availability.\nThank you.',
                  'Counselling outreach draft'
                )
              }
            >
              <Copy size={14} /> Copy outreach email draft
            </button>
          </div>
        </div>

        <div className="surface support-tile">
          <Heart size={20} />
          <h3>Someone you trust</h3>
          <p>A friend, family member, mentor or teacher may be a helpful first person to talk with.</p>
          <button
            type="button"
            className="text-link"
            onClick={() =>
              void copyText(
                "Hey, I've had a lot on my mind lately. Would you have some time to talk?",
                'Conversation starter'
              )
            }
          >
            Copy a conversation starter <ArrowRight size={14} />
          </button>
        </div>

        <div className="surface support-tile">
          <ShieldCheck size={20} />
          <h3>Professional support & referrals</h3>
          <p>
            A qualified psychologist, counsellor, or doctor can help explore persistent distress safely—unlike an AI
            reflection tool.
          </p>
          <button type="button" className="text-link" onClick={() => setShowReferralGuide(v => !v)}>
            {showReferralGuide ? 'Hide referral checklist' : 'Prepare referral questions'} <ArrowRight size={14} />
          </button>
          {showReferralGuide && (
            <ul className="referral-checklist">
              <li>Ask about confidentiality rules and student fee waivers.</li>
              <li>Note how long stress, sleep changes, or low mood have lasted.</li>
              <li>Mention if you already have a doctor or therapist you coordinate with.</li>
            </ul>
          )}
        </div>
      </div>

      <div className="crisis-note">
        <div className="crisis-note-row">
          <div>
            <strong>If you may be in immediate danger</strong>
            <p>{data.emergency_guidance}</p>
          </div>
          <a href="tel:112" className="primary-btn auth-link-btn" style={{ whiteSpace: 'nowrap' }}>
            <PhoneCall size={14} /> Call 112 (India)
          </a>
        </div>
      </div>
    </motion.div>
  )
}
