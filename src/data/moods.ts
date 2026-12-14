export interface MoodDefinition {
  id: string
  label: string
  emoji: string
  color: string
  prompt: string
}

export const MOODS: MoodDefinition[] = [
  {
    id: 'anxious',
    label: 'Anxious',
    emoji: '〰',
    color: '#e79a68',
    prompt: 'What feels uncertain or out of your control right now?',
  },
  {
    id: 'overwhelmed',
    label: 'Overwhelmed',
    emoji: '🌊',
    color: '#d9855d',
    prompt: 'What feels like the most to carry at this moment?',
  },
  {
    id: 'lonely',
    label: 'Lonely',
    emoji: '☾',
    color: '#a998c4',
    prompt: 'What kind of connection would feel good right now?',
  },
  {
    id: 'low',
    label: 'Low',
    emoji: '☁',
    color: '#8799b4',
    prompt: 'What would being gentle with yourself look like today?',
  },
  {
    id: 'frustrated',
    label: 'Frustrated',
    emoji: '⚡',
    color: '#d97852',
    prompt: 'What need or boundary might be asking for attention?',
  },
  {
    id: 'calm',
    label: 'Calm',
    emoji: '✧',
    color: '#8cae9d',
    prompt: 'What is helping you feel grounded today?',
  },
  {
    id: 'hopeful',
    label: 'Hopeful',
    emoji: '☀',
    color: '#e7b76d',
    prompt: 'What small possibility are you looking forward to?',
  },
  {
    id: 'numb',
    label: 'Numb',
    emoji: '◌',
    color: '#a8a19a',
    prompt: 'Would it help to name what happened before this feeling?',
  },
]

export function getMoodById(moodId: string): MoodDefinition {
  return MOODS.find(m => m.id === moodId) || MOODS[0]
}
