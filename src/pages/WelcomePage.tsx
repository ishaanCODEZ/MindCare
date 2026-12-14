import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

interface WelcomePageProps {
  onOpenSettings: () => void
}

export function WelcomePage({ onOpenSettings }: WelcomePageProps) {
  const { activeTheme } = useTheme()

  return (
    <motion.div className="welcome-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="welcome-grain" />
      <div className="welcome-top">
        <div className="brand">
          <span className="brand-symbol">m</span>
          <span>
            mindcare<small>STUDENT EMOTIONAL WELLBEING</small>
          </span>
        </div>
        <div className="welcome-top-right">
          <span className="welcome-tag">A SPACE THAT LISTENS</span>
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
      </div>

      <div className="welcome-content">
        <motion.div
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="welcome-copy"
        >
          <span className="eyebrow">YOU DON'T HAVE TO HAVE IT FIGURED OUT</span>
          <h1>
            Some days are
            <br />
            heavier than <em>others.</em>
          </h1>
          <p>
            College life can hold a lot. The pressure, the people, the expectations, the things you can't quite explain.
            This is a space to put some of it down.
          </p>
          <div className="welcome-actions">
            <Link to="/login" className="primary-btn auth-link-btn">
              Enter your space <ArrowRight size={16} />
            </Link>
            <Link to="/register" className="welcome-secondary-link">
              Create an account
            </Link>
            <span>
              <LockKeyhole size={13} /> Your space. Your pace. No judgement.
            </span>
          </div>
        </motion.div>

        <motion.div
          className="welcome-art"
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.8 }}
        >
          <div className="orb orb-one" />
          <div className="orb orb-two" />
          <div className="art-caption">
            <span>01 / A MOMENT FOR YOU</span>
            <strong>
              It's okay to
              <br />
              begin here.
            </strong>
          </div>
          <div className="art-ring">✳</div>
        </motion.div>
      </div>

      <div className="welcome-bottom">
        <span>NOTICE · REFLECT · CONNECT</span>
        <span>MADE FOR THE MESSY MIDDLE OF BEING A STUDENT</span>
      </div>
    </motion.div>
  )
}
