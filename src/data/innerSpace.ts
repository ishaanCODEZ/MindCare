export interface InnerWorldChapter {
  id: string
  index: string
  sanskritName: string
  title: string
  subtitle: string
  traditionColor: string
  auraGlow: string
  silhouetteY: number // percentage Y on SVG human silhouette
  symbolism: string
  historicalContext: string
  educationalExplanation: string
  scienceLens: string
  reflectionPrompt: string
  guidedPracticeTitle: string
  guidedPracticeSteps: string[]
}

export const INNER_WORLD_CHAPTERS: InnerWorldChapter[] = [
  {
    id: 'muladhara',
    index: '01',
    sanskritName: 'Muladhara',
    title: 'Root & Grounding',
    subtitle: 'Safety, steadiness, and returning to the body',
    traditionColor: '#d96b4f',
    auraGlow: 'rgba(217, 107, 79, 0.34)',
    silhouetteY: 74,
    symbolism: 'Traditionally associated with earth, stability, and a four-petalled lotus motif.',
    historicalContext:
      'In classical Tantric and Hathayogic texts (such as the Shat-Chakra-Nirupana), Muladhara symbolizes the base of embodied awareness and steadiness.',
    educationalExplanation:
      'Used contemplatively, "grounding" invites you to notice physical contact with the floor or chair when thoughts race toward future uncertainty.',
    scienceLens:
      'Chakras are symbolic concepts from yogic traditions rather than scientifically measurable anatomical organs or energy centers. However, somatic grounding—shifting attention to tactile pressure and slow posture—reduces threat-focused rumination and supports parasympathetic settling.',
    reflectionPrompt: 'What physical support or daily routine helps you feel steadiest when life feels uncertain?',
    guidedPracticeTitle: 'Weighted Grounding Pause (90 seconds)',
    guidedPracticeSteps: [
      'Press both feet gently into the floor and notice the weight of your legs.',
      'Soften your knees and let your shoulders drop away from your ears.',
      'Take three slow exhales while silently naming three solid objects near you.',
    ],
  },
  {
    id: 'svadhisthana',
    index: '02',
    sanskritName: 'Svadhisthana',
    title: 'Flow & Emotion',
    subtitle: 'Allowing feelings to move without judgement',
    traditionColor: '#e59a54',
    auraGlow: 'rgba(229, 154, 84, 0.34)',
    silhouetteY: 64,
    symbolism: 'Traditionally linked to water, adaptability, and a six-petalled lotus.',
    historicalContext:
      'Yogic philosophy uses water imagery here to describe emotional fluidity, creativity, and non-rigid response to change.',
    educationalExplanation:
      'Rather than forcing yourself to feel upbeat, this chapter explores letting emotional waves rise and pass without labelling them as failures.',
    scienceLens:
      'While "sacral energy" is a traditional metaphor rather than a biological structure, affective neuroscience shows that affect labelling—putting feelings into gentle words—lowers amygdala reactivity and improves emotional regulation.',
    reflectionPrompt: 'Which emotion have you been trying to resist lately, and what happens if you let it simply exist for a minute?',
    guidedPracticeTitle: 'Emotional Weather Observation',
    guidedPracticeSteps: [
      'Rest one hand lightly over your lower abdomen and notice the rise and fall of breath.',
      'Describe your current mood as weather ("passing rain", "quiet fog") rather than a verdict.',
      'Remind yourself: feelings are temporary signals, not permanent identity.',
    ],
  },
  {
    id: 'manipura',
    index: '03',
    sanskritName: 'Manipura',
    title: 'Agency & Boundaries',
    subtitle: 'Self-respect, quiet steadiness, and pacing',
    traditionColor: '#e8c564',
    auraGlow: 'rgba(232, 197, 100, 0.34)',
    silhouetteY: 54,
    symbolism: 'Traditionally represented by fire, warmth, and a ten-petalled lotus.',
    historicalContext:
      'In yogic treatises, Manipura represents resolve (sankalpa) and inner steadiness amid competing demands.',
    educationalExplanation:
      'Healthy agency does not mean pushing yourself to burnout; it means choosing what genuinely matters today and setting kind boundaries.',
    scienceLens:
      'Psychologically, perceived autonomy and realistic goal-chunking reduce helplessness under academic stress. Diaphragmatic breathing around the solar-plexus region stimulates vagal afferents without invoking literal subtle-body fire.',
    reflectionPrompt: 'What is one expectation you can soften or boundary you need to honour this week?',
    guidedPracticeTitle: 'Diaphragmatic Steadiness Breath',
    guidedPracticeSteps: [
      'Sit upright without stiffness so your ribcage has room to expand.',
      'Inhale gently for 4 counts, feeling your upper belly widen.',
      'Exhale smoothly for 6 counts, releasing clenched abdominal tension.',
    ],
  },
  {
    id: 'anahata',
    index: '04',
    sanskritName: 'Anahata',
    title: 'Compassion & Connection',
    subtitle: 'Softening self-criticism and remembering belonging',
    traditionColor: '#7eb89a',
    auraGlow: 'rgba(126, 184, 154, 0.32)',
    silhouetteY: 43,
    symbolism: 'Traditionally pictured as an unstruck sound and a twelve-petalled lotus at the chest.',
    historicalContext:
      'Classical contemplative traditions associate the heart center with karuna (compassion) and maitri (friendliness) toward self and others.',
    educationalExplanation:
      'College and early adulthood can bring sharp self-criticism. This world invites speaking to yourself with the warmth you would offer a close friend.',
    scienceLens:
      'Compassion-focused and loving-kindness (metta) practices are studied in clinical psychology for reducing shame and social isolation, activating caregiving-related neural circuits and calming heart-rate variability.',
    reflectionPrompt: 'If a friend felt exactly how you feel today, what gentle thing would you say to them?',
    guidedPracticeTitle: 'Hand-on-Chest Kindness Anchor',
    guidedPracticeSteps: [
      'Place a warm palm over the center of your chest if comfortable.',
      'Notice the steady beat or rise of your breathing underneath your hand.',
      'Silently offer one sentence: "May I meet this moment with patience rather than harshness."',
    ],
  },
  {
    id: 'vishuddha',
    index: '05',
    sanskritName: 'Vishuddha',
    title: 'Voice & Honesty',
    subtitle: 'Unspoken thoughts and authentic expression',
    traditionColor: '#6ca8db',
    auraGlow: 'rgba(108, 168, 219, 0.34)',
    silhouetteY: 32,
    symbolism: 'Traditionally linked to space (akasha), clarity, and a sixteen-petalled lotus.',
    historicalContext:
      'In yogic symbolism, Vishuddha represents clear speech, listening, and purifying communication of inner experience.',
    educationalExplanation:
      'Holding everything unspoken can tighten the jaw and throat. Honest expression—on paper or with someone safe—creates psychological breathing room.',
    scienceLens:
      'Expressive writing research (Pennebaker paradigm) and vocal-exhale practices (like humming/Bhramari) show measurable benefits for emotional processing and throat/jaw muscle relaxation, independent of metaphysical energy models.',
    reflectionPrompt: 'What is something you wish you could say plainly without worrying about disappointing anyone?',
    guidedPracticeTitle: 'Jaw Unclench & Humming Exhale',
    guidedPracticeSteps: [
      'Let your teeth part slightly and allow your tongue to rest softly behind your lower teeth.',
      'Take a comfortable breath in through your nose.',
      'Hum softly as you exhale, noticing gentle vibration around your lips and throat.',
    ],
  },
  {
    id: 'ajna',
    index: '06',
    sanskritName: 'Ajna',
    title: 'Clarity & Perspective',
    subtitle: 'Stepping back from racing thoughts',
    traditionColor: '#8d82eb',
    auraGlow: 'rgba(141, 130, 235, 0.36)',
    silhouetteY: 20,
    symbolism: 'Traditionally depicted as a two-petalled lotus symbolizing discernment and witness awareness.',
    historicalContext:
      'In Patanjali’s Yoga Sutras and later Vedantic commentary, cultivating drashta (the calm observer) helps disentangle identity from passing thoughts.',
    educationalExplanation:
      'When overthinking spirals, stepping back to notice "I am having the thought that..." reduces the urgency of anxious predictions.',
    scienceLens:
      'Cognitive defusion and metacognitive awareness are core mechanisms in Acceptance and Commitment Therapy (ACT) and mindfulness research, helping disengage the Default Mode Network from repetitive rumination.',
    reflectionPrompt: 'What story is your mind repeating today, and how does it look when viewed as just one thought among many?',
    guidedPracticeTitle: 'Soft-Gaze Observer Reset',
    guidedPracticeSteps: [
      'Let your eyes rest on a calm spot or soften your gaze slightly.',
      'For 30 seconds, mentally label thoughts simply as "planning", "worrying", or "remembering".',
      'Return attention once to the sensation of air entering and leaving your nostrils.',
    ],
  },
  {
    id: 'sahasrara',
    index: '07',
    sanskritName: 'Sahasrara',
    title: 'Stillness & Meaning',
    subtitle: 'Quiet perspective, gratitude, and wholeness',
    traditionColor: '#d9b8f5',
    auraGlow: 'rgba(217, 184, 245, 0.36)',
    silhouetteY: 10,
    symbolism: 'Traditionally envisioned as a thousand-petalled lotus above the crown representing spaciousness.',
    historicalContext:
      'In Indian contemplative history, Sahasrara points poetically toward stillness beyond restless striving and a sense of interconnectedness.',
    educationalExplanation:
      'You do not have to earn rest by finishing every task. This final world closes with quiet spaciousness, gratitude, and gentle intention.',
    scienceLens:
      'Studies on awe, gratitude journaling, and quiet rest show improved mood resilience and reduced cortisol reactivity when people periodically step out of productivity-only framing.',
    reflectionPrompt: 'Even in a complicated week, what small ordinary detail still feels quietly worthwhile?',
    guidedPracticeTitle: 'Spacious Stillness Closing',
    guidedPracticeSteps: [
      'Lift the crown of your head gently as if creating a fraction more space along your spine.',
      'Sit in unhurried silence for 4 slow breaths with nothing to optimize.',
      'Choose one kind intention to carry into the next hour.',
    ],
  },
]

export const YOGA_SEQUENCES = [
  {
    id: 'childs-rest',
    name: 'Supported Child’s Pose (Balasana)',
    duration: '2–3 min',
    focus: 'Soothing lower back and sensory overload',
    steps: [
      'Kneel comfortably with big toes touching and knees as wide as feels easy.',
      'Fold forward over a cushion or folded blanket, resting your forehead down.',
      'Let your arms rest forward or beside your legs and breathe slowly into your back ribs.',
    ],
  },
  {
    id: 'legs-wall',
    name: 'Legs Up the Wall (Viparita Karani)',
    duration: '3–5 min',
    focus: 'Post-study decompression and tired legs',
    steps: [
      'Sit sideways near a clear wall and gently swing your legs up as you lie back.',
      'Rest a small pillow under your head or hips if your hamstrings feel tight.',
      'Place hands on your belly or open to the sides and let gravity do the work.',
    ],
  },
  {
    id: 'seated-twist',
    name: 'Gentle Seated Spine Twist',
    duration: '90 sec',
    focus: 'Releasing desk and laptop stiffness',
    steps: [
      'Sit tall in a chair or cross-legged with both sit bones balanced.',
      'Inhale to lengthen your spine; exhale to turn softly to the right without forcing.',
      'Hold for 4 slow breaths, return to center, and repeat smoothly to the left.',
    ],
  },
]

export const PRANAYAMA_PRACTICES = [
  {
    id: 'nadi-shodhana',
    name: 'Nadi Shodhana (Alternate-Nostril Awareness)',
    pace: 'Gentle · No breath holds required',
    description:
      'Traditional balancing breath using slow alternating inhales and exhales. Keep the breath light, silent, and effortless—stop immediately if dizzy.',
  },
  {
    id: 'bhramari',
    name: 'Bhramari (Soft Humming Breath)',
    pace: '4s in · 6–8s gentle hum out',
    description:
      'Produces a soothing low vibration around the face and throat while naturally lengthening the exhale.',
  },
  {
    id: 'vagal-46',
    name: '4–6 Coherent Exhale',
    pace: '4s inhale · 6s exhale',
    description:
      'An accessible paced-breathing rhythm shown to support parasympathetic slowing during acute overwhelm.',
  },
]

export const MEDITATION_MODES = [
  {
    id: 'open-awareness',
    title: 'Open Awareness',
    durationMinutes: 3,
    guidance: 'Notice sounds, sensations, and thoughts passing through awareness like clouds across a wide sky.',
  },
  {
    id: 'body-scan',
    title: 'Gentle Body Scan',
    durationMinutes: 4,
    guidance: 'Move attention unhurriedly from forehead, jaw, shoulders, and hands down to the soles of your feet.',
  },
  {
    id: 'metta',
    title: 'Quiet Kindness (Metta)',
    durationMinutes: 3,
    guidance: 'Silently wish yourself steadiness, ease, and patience before extending the same wish outward.',
  },
]

export const WISDOM_LIBRARY = [
  {
    id: 'gita-equanimity',
    tradition: 'Yogic Tradition · Samatvam',
    quote: 'Steadiness of mind (samatva) begins not by controlling every outcome, but by meeting each moment with balance.',
    context: 'Classical Indian contemplative philosophy emphasizes steadiness amid shifting circumstances rather than rigid perfectionism.',
  },
  {
    id: 'stoic-circle',
    tradition: 'Stoic Reflection · Epictetus',
    quote: 'Make the best use of what is in your power, and take the rest as it happens.',
    context: 'Separating controllable daily actions from uncontrollable future outcomes reduces wasted mental strain.',
  },
  {
    id: 'mindfulness-rain',
    tradition: 'Contemplative Mindfulness',
    quote: 'You cannot stop the waves, yet you can learn how to float without fighting the water.',
    context: 'Modern mindfulness approaches highlight non-struggle and curiosity toward passing emotional states.',
  },
]

export const SCIENCE_PILLARS = [
  {
    title: 'Breath Pace & Vagal Tone',
    detail:
      'Longer, unhurried exhalations engage baroreceptor and vagal pathways that nudge heart rate downward and temper fight-or-flight arousal.',
  },
  {
    title: 'Interoception & Affect Labelling',
    detail:
      'Naming bodily sensations ("tight jaw, warm chest") and specific emotions recruits prefrontal regions that quiet limbic alarm.',
  },
  {
    title: 'Default Mode Network & Rumination',
    detail:
      'Present-moment sensory anchors interrupt repetitive self-referential worry loops common during academic stress and isolation.',
  },
  {
    title: 'Tradition vs. Clinical Science',
    detail:
      'MindCare honours traditional yogic and contemplative heritage as cultural and philosophical frameworks—never presenting symbolic chakras as literal medical anatomy.',
  },
]

export const SEVEN_MINUTE_STEPS = [
  { id: 'emotions', title: 'Notice Emotions', minutes: 1, instruction: 'Name whatever feeling is most present right now without trying to fix it.' },
  { id: 'breathing', title: 'Gentle Breathing', minutes: 2, instruction: 'Follow an unhurried 4-second inhale and 6-second exhale.' },
  { id: 'meditation', title: 'Quiet Meditation', minutes: 2, instruction: 'Rest attention lightly on the sensation of stillness or breath.' },
  { id: 'wisdom', title: 'Wisdom Reflection', minutes: 1, instruction: 'Hold one grounding perspective or reading gently in mind.' },
  { id: 'intention', title: 'Kind Intention', minutes: 1, instruction: 'Choose one small, realistic care step for the next hour.' },
]
