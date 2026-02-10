let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

export class AudioHelper {
  /**
   * Play a pleasant "plink" sound effect
   * Short high-pitched tone using sine wave with quick envelope
   */
  playPlink(): void {
    const ctx = getAudioContext();

    // Handle browser autoplay policies
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    // Frequency around 800-1200Hz for pleasant plink sound
    const baseFreq = 880 + Math.random() * 200 - 100;
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

    // Quick attack, quick decay envelope
    const now = ctx.currentTime;
    const duration = 0.1;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.01); // Quick attack
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration); // Quick decay

    osc.start(now);
    osc.stop(now + duration);
  }
}

export const audio = new AudioHelper();
