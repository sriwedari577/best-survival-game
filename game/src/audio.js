// createAudio: every sound in Embervale is synthesised with WebAudio —
// short oscillator bleeps and filtered noise, no audio files, no network.
// The context starts on the first key or click, so browsers never autoplay.
export function createAudio() {
  const audio = { ctx: null, master: null, muted: false, started: false };
  function ensureAudioContext() {
    if (audio.started) return true;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.16;
      audio.master.connect(audio.ctx.destination);
      audio.started = true;
      return true;
    } catch {
      return false;
    }
  }
  function playTone(freq, dur, type, slideTo, volume) {
    if (audio.muted || !ensureAudioContext()) return;
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    const now = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    gain.gain.setValueAtTime(volume || 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  function playNoiseBurst(dur, volume) {
    if (audio.muted || !ensureAudioContext()) return;
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    const now = audio.ctx.currentTime;
    const len = Math.floor(audio.ctx.sampleRate * dur);
    const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.ctx.createBufferSource();
    const gain = audio.ctx.createGain();
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.value = volume || 0.4;
    src.buffer = buffer;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(now);
  }
  return {
    get muted() { return audio.muted; },
    toggleMute() { audio.muted = !audio.muted; return audio.muted; },
    unlock() { ensureAudioContext(); },
    playChop() { playTone(190, 0.09, 'square', 90, 0.35); playNoiseBurst(0.05, 0.25); },
    playPickup() { playTone(660, 0.1, 'sine', 990, 0.4); },
    playEat() { playTone(320, 0.12, 'sine', 520, 0.4); },
    playHurt() { playTone(140, 0.22, 'sawtooth', 60, 0.5); },
    playWolfHit() { playTone(240, 0.12, 'square', 110, 0.4); },
    playCraft() { playTone(440, 0.09, 'triangle', 660, 0.4); playTone(660, 0.12, 'triangle', 880, 0.35); },
    playHowl() { playTone(520, 0.7, 'sine', 760, 0.22); playTone(780, 0.5, 'sine', 620, 0.12); },
    playWin() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.25, 'triangle', f, 0.4), i * 130)); },
    playDawnChime() { playTone(880, 0.3, 'sine', 880, 0.3); setTimeout(() => playTone(1174, 0.35, 'sine', 1174, 0.28), 160); },
    playRainTick() { playNoiseBurst(0.03, 0.05); },
  };
}
