import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ApiRequestError, InsightsData, fetchInsights } from '../api/client'
import { getMoodById } from '../data/moods'
import { useTheme } from '../context/ThemeContext'

export function EmotionalEchoView() {
  const { activeTheme, activeThemeId } = useTheme()
  const [range, setRange] = useState<'7d' | '30d'>('7d')
  const [data, setData] = useState<InsightsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchInsights(range)
      setData(res)
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Unable to load Emotional Echo analytics.')
    } finally {
      setLoading(false)
    }
  }, [range])

  useEffect(() => {
    void load()
  }, [load])

  const gradientId = `fillAccent-${activeThemeId}`
  const mostCommonMood = data?.most_common_mood ? getMoodById(data.most_common_mood) : null

  return (
    <motion.div
      key="insights"
      className="page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="page-intro compact">
        <div>
          <span className="eyebrow">EMOTIONAL ECHO · PATTERNS, NOT SCORES</span>
          <h2>
            Notice the patterns.
            <br />
            <em>Not a performance.</em>
          </h2>
          <p>
            Your emotions are not grades. Emotional Echo summarizes only what you chose to log—never diagnosing or
            claiming cause and effect.
          </p>
        </div>
        <div className="segmented">
          <button type="button" className={range === '7d' ? 'selected' : ''} onClick={() => setRange('7d')}>
            7 days
          </button>
          <button type="button" className={range === '30d' ? 'selected' : ''} onClick={() => setRange('30d')}>
            30 days
          </button>
        </div>
      </div>

      {loading ? (
        <div className="surface empty-state">
          <Loader2 size={22} className="spin" />
          <span>Summarizing your Emotional Echo...</span>
        </div>
      ) : error ? (
        <div className="auth-banner error">{error}</div>
      ) : data && !data.analytics_consent_enabled ? (
        <div className="surface empty-state">
          <strong>Emotional Echo is paused</strong>
          <span>{data.summary_note}</span>
        </div>
      ) : data ? (
        <>
          <div className="insight-stats">
            <div className="surface stat">
              <span className="eyebrow">CHECK-INS ({range === '7d' ? '7D' : '30D'})</span>
              <strong>{data.range_checkins}</strong>
              <small>{data.total_checkins} total recorded overall</small>
            </div>
            <div className="surface stat">
              <span className="eyebrow">MOST RECORDED</span>
              <strong>{mostCommonMood ? mostCommonMood.label : '—'}</strong>
              <small>Observed frequency, not a label</small>
            </div>
            <div className="surface stat">
              <span className="eyebrow">AVERAGE INTENSITY</span>
              <strong>{data.average_intensity !== null ? `${data.average_intensity}/5` : '—'}</strong>
              <small>
                {data.last_checkin_at
                  ? `Last: ${new Date(data.last_checkin_at).toLocaleDateString()}`
                  : 'No check-ins yet'}
              </small>
            </div>
          </div>

          <section className="surface chart-surface">
            <div className="surface-head">
              <div>
                <span className="eyebrow">YOUR RECENT RHYTHM</span>
                <h3>Emotional intensity over time</h3>
              </div>
              <span className="chart-note">{data.summary_note}</span>
            </div>

            {data.daily_trend.length > 0 ? (
              <div className="chart" role="img" aria-label="Emotional intensity trend chart over selected period">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.daily_trend}>
                    <defs>
                      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={activeTheme.chart.gradientStart} stopOpacity={0.32} />
                        <stop offset="95%" stopColor={activeTheme.chart.gradientStart} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={activeTheme.chart.grid} />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: activeTheme.chart.axis, fontSize: 11 }}
                    />
                    <YAxis hide domain={[0, 5]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: activeTheme.chart.tooltipBg,
                        border: `1px solid ${activeTheme.chart.tooltipBorder}`,
                        borderRadius: 12,
                        fontSize: 12,
                        color: activeTheme.chart.tooltipText,
                      }}
                      itemStyle={{ color: activeTheme.chart.tooltipText }}
                      labelStyle={{ color: activeTheme.chart.axis }}
                    />
                    <Area
                      type="monotone"
                      dataKey="average_intensity"
                      name="Avg intensity (1–5)"
                      stroke={activeTheme.chart.stroke}
                      strokeWidth={2.5}
                      fill={`url(#${gradientId})`}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state">
                <strong>Waiting for your first reflections in this window.</strong>
                <span>Log check-ins in Emotion Studio to see your rhythm visualized here.</span>
              </div>
            )}
          </section>

          <div className="lower-grid" style={{ marginTop: 16 }}>
            <section className="surface">
              <div className="surface-head">
                <div>
                  <span className="eyebrow">MOOD DISTRIBUTION</span>
                  <h3>What showed up most.</h3>
                </div>
              </div>
              {data.mood_distribution.length === 0 ? (
                <p className="conv-empty">No check-ins in this period yet.</p>
              ) : (
                <div className="distribution-list">
                  {data.mood_distribution.map(item => {
                    const mood = getMoodById(item.mood_id)
                    return (
                      <div key={item.mood_id} className="distribution-row">
                        <div className="distribution-label">
                          <span style={{ color: mood.color }}>{mood.emoji}</span>
                          <strong>{mood.label}</strong>
                          <small>
                            {item.count} ({item.percentage}%)
                          </small>
                        </div>
                        <div className="distribution-track">
                          <div
                            className="distribution-fill"
                            style={{ width: `${item.percentage}%`, background: mood.color }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="surface">
              <div className="surface-head">
                <div>
                  <span className="eyebrow">OBSERVED RECURRING THEMES</span>
                  <h3>Words from your notes.</h3>
                </div>
              </div>
              {data.insufficient_data || data.recurring_themes.length === 0 ? (
                <p className="conv-empty">
                  {data.insufficient_data
                    ? 'Insufficient data yet — at least 3 check-ins with reflections are needed before recurring themes appear.'
                    : 'No repeated theme words stood out across your notes in this window.'}
                </p>
              ) : (
                <div className="theme-tag-list">
                  {data.recurring_themes.map(t => (
                    <div key={t.theme} className="echo-theme-pill">
                      <strong>#{t.theme}</strong>
                      <span>{t.mentions} notes</span>
                    </div>
                  ))}
                  <p className="conv-empty" style={{ marginTop: 10 }}>
                    {data.recurring_themes[0]?.disclaimer}
                  </p>
                </div>
              )}
            </section>
          </div>

          {data.recent_reflections.length > 0 && (
            <section className="surface" style={{ marginTop: 16 }}>
              <div className="surface-head">
                <div>
                  <span className="eyebrow">REFLECTION HISTORY</span>
                  <h3>Recent notes you added.</h3>
                </div>
              </div>
              {data.recent_reflections.map(item => {
                const mood = getMoodById(item.mood_id)
                return (
                  <div className="history-row" key={item.id}>
                    <span className="history-emoji" style={{ color: mood.color }}>
                      {mood.emoji}
                    </span>
                    <div>
                      <strong>
                        {mood.label} · {item.intensity}/5
                      </strong>
                      <small>{item.note}</small>
                    </div>
                    <time>{new Date(item.recorded_at).toLocaleDateString()}</time>
                  </div>
                )
              })}
            </section>
          )}

          <p className="disclaimer">
            Emotional Echo presents descriptive summaries of your own logs only. Correlations are never presented as
            proven causes, and MindCare does not diagnose mental health conditions.
          </p>
        </>
      ) : null}
    </motion.div>
  )
}
