// User-controlled Web Audio API ambient soundscape generator.
// Never autoplays; starts only on explicit user interaction.

export type AmbientPresetId = 'stillness' | 'breath' | 'rain' | 'drone'

class AmbientAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private stopNodes: Array<() => void> = []
  private playing = false

  isPlaying(): boolean {
    return this.playing
  }

  start(preset: AmbientPresetId, volume = 0.14): void {
    if (typeof window === 'undefined') return
    this.stop()

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = this.ctx || new AudioCtx()
    this.ctx = ctx
    if (ctx.state === 'suspended') {
      void ctx.resume()
    }

    const master = ctx.createGain()
    master.gain.setValueAtTime(0.0001, ctx.currentTime)
    master.gain.exponentialRampToValueAtTime(Math.max(0.02, volume), ctx.currentTime + 1.4)
    master.connect(ctx.destination)
    this.masterGain = master

    if (preset === 'rain' || preset === 'breath') {
      const bufferSize = ctx.sampleRate * 2
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let lastOut = 0
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1
        lastOut = (lastOut + 0.02 * white) / 1.02
        data[i] = lastOut * 1.8
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = preset === 'rain' ? 680 : 320

      noise.connect(filter)
      filter.connect(master)
      noise.start()

      this.stopNodes.push(() => {
        try {
          noise.stop()
          noise.disconnect()
          filter.disconnect()
        } catch {
          // Ignore teardown errors
        }
      })
    } else {
      const freqs = preset === 'drone' ? [136.1, 204.15, 272.2] : [174, 261.63, 392]
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = idx === 0 ? 'sine' : 'triangle'
        osc.frequency.value = freq
        gain.gain.value = idx === 0 ? 0.38 : 0.14
        osc.connect(gain)
        gain.connect(master)
        osc.start()
        this.stopNodes.push(() => {
          try {
            osc.stop()
            osc.disconnect()
            gain.disconnect()
          } catch {
            // Ignore teardown errors
          }
        })
      })
    }

    this.playing = true
  }

  stop(): void {
    if (this.ctx && this.masterGain) {
      try {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15)
      } catch {
        // Ignore gain fade errors
      }
    }
    this.stopNodes.forEach(fn => fn())
    this.stopNodes = []
    this.playing = false
  }
}

export const ambientAudio = new AmbientAudioEngine()
