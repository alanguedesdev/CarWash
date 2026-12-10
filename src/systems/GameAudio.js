export default class GameAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.ambientGain = null;
    this.ambientNodes = [];
    this.enabled = true;
    this.lastEffectAt = new Map();
  }

  start() {
    if (!this.enabled) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.context) {
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0.72;
      this.master.connect(this.context.destination);
      this.startAmbient();
    }

    if (this.context.state === "suspended") this.context.resume().catch(() => {});
  }

  startAmbient() {
    if (!this.context || this.ambientNodes.length) return;
    const ctx = this.context;
    const bus = ctx.createGain();
    bus.gain.value = 0.045;
    bus.connect(this.master);
    this.ambientGain = bus;

    // Ambiência original sintetizada: um pad harmônico discreto e contínuo,
    // sem melodia ou batida, para não competir com os efeitos da lavagem.
    [110, 164.81, 220].forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.value = [0.32, 0.2, 0.11][index];
      oscillator.connect(gain);
      gain.connect(bus);
      oscillator.start();
      this.ambientNodes.push(oscillator, gain);
    });

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(bus.gain);
    lfo.start();
    this.ambientNodes.push(lfo, lfoGain);
  }

  noiseBuffer(duration) {
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  playNoise({ duration, frequency, q = 0.7, volume, type = "bandpass" }) {
    const ctx = this.context;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noiseBuffer(duration);
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    source.stop(ctx.currentTime + duration + 0.02);
  }

  playTone({ frequency, endFrequency = frequency, duration, volume, type = "sine" }) {
    const ctx = this.context;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), ctx.currentTime + duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration + 0.025);
  }

  playTool(tool) {
    if (!this.enabled || !this.context || this.context.state !== "running") return;
    const now = performance.now();
    const cooldown = tool === "water" || tool === "pressure" ? 260 : 320;
    if (now - (this.lastEffectAt.get(tool) || 0) < cooldown) return;
    this.lastEffectAt.set(tool, now);

    if (tool === "water" || tool === "pressure") {
      this.playNoise({
        duration: tool === "pressure" ? 0.48 : 0.38,
        frequency: tool === "pressure" ? 1450 : 980,
        q: 0.45,
        volume: tool === "pressure" ? 0.105 : 0.075,
        type: "lowpass",
      });
    } else if (tool === "soap") {
      this.playTone({ frequency: 520, endFrequency: 330, duration: 0.16, volume: 0.045, type: "sine" });
      window.setTimeout(() => {
        if (this.context?.state === "running") this.playTone({ frequency: 680, endFrequency: 420, duration: 0.13, volume: 0.026, type: "sine" });
      }, 95);
    } else if (tool === "sponge" || tool === "brush") {
      this.playNoise({ duration: 0.32, frequency: 680, q: 1.2, volume: 0.055 });
    } else if (tool === "cloth") {
      this.playNoise({ duration: 0.24, frequency: 1150, q: 0.8, volume: 0.032, type: "highpass" });
    }
  }

  playUi(kind) {
    if (!this.enabled || !this.context || this.context.state !== "running") return;
    if (kind === "complete") {
      this.playTone({ frequency: 523, endFrequency: 659, duration: 0.18, volume: 0.055 });
      window.setTimeout(() => this.playTone({ frequency: 659, endFrequency: 784, duration: 0.22, volume: 0.05 }), 130);
    } else if (kind === "reward") {
      this.playTone({ frequency: 660, endFrequency: 880, duration: 0.16, volume: 0.045 });
    }
  }
}
