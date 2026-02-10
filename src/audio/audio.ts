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

  /**
   * Play a short, gentle tick sound for UI interactions
   * Subtle click sound using sine wave with quick envelope
   */
  playTick(): void {
    const ctx = getAudioContext();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    // Higher frequency for crisp tick sound (1200-1500Hz)
    const freq = 1200 + Math.random() * 300;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const now = ctx.currentTime;
    const duration = 0.05;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.005); // Quick attack
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration); // Quick decay

    osc.start(now);
    osc.stop(now + duration);
  }

  /**
   * Play a softer, lower-pitched sound for menu open
   * Gentle swell using sine wave with softer envelope
   */
  playMenuOpen(): void {
    const ctx = getAudioContext();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    // Lower frequency for softer menu sound (400-500Hz)
    const freq = 400 + Math.random() * 100;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const now = ctx.currentTime;
    const duration = 0.1;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02); // Softer attack
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration); // Smooth decay

    osc.start(now);
    osc.stop(now + duration);
  }

  /**
   * Play a duller, lower-pitched sound for stone gathering
   * Lower frequency with quicker decay for stone/clack sound
   */
  playStoneGather(): void {
    const ctx = getAudioContext();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'square';
    // Lower frequency for stone sound (200-350Hz)
    const freq = 250 + Math.random() * 100;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const now = ctx.currentTime;
    const duration = 0.08;

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.01); // Quick attack
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration); // Quick decay

    osc.start(now);
    osc.stop(now + duration);
  }
}

export const audio = new AudioHelper();
