export default class GameAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicBus = null;
    this.musicTimer = null;
    this.nextMusicStart = 0;
    this.enabled = true;
    this.lastEffectAt = new Map();
    this.musicEnabled = true;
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
      this.context.addEventListener("statechange", () => {
        if (this.context?.state === "running") this.startMusic();
      });
    }

    if (this.context.state === "suspended") {
      this.context.resume().then(() => this.startMusic()).catch(() => {});
    } else {
      this.startMusic();
    }
  }

  startMusic() {
    if (!this.context || !this.musicEnabled) return;

    if (!this.musicBus) {
      this.musicBus = this.context.createGain();
      this.musicBus.gain.value = 0.13;
      this.musicBus.connect(this.master);
    }
    if (this.context.state !== "running" || this.musicTimer !== null) return;

    // Trilha original em estilo arcade/gerenciamento: alegre, leve e cíclica.
    // A sequência é sintetizada localmente, sem depender de arquivos externos.
    const ctx = this.context;
    this.nextMusicStart = ctx.currentTime + 0.12;
    this.scheduleMusicLoop();
  }

  scheduleMusicLoop() {
    if (!this.context || !this.musicBus || this.context.state !== "running") return;

    const ctx = this.context;
    const beat = 60 / 112;
    const loopDuration = beat * 16;
    const startAt = Math.max(this.nextMusicStart, ctx.currentTime + 0.08);
    const melody = [
      392, 494, 587, 494, 440, 494, 659, 587,
      392, 494, 587, 659, 587, 494, 440, 392,
      330, 392, 494, 587, 494, 392, 440, 494,
      587, 659, 784, 659, 587, 494, 440, 494,
    ];
    const roots = [98, 73.42, 82.41, 87.31];
    const chords = [
      [392, 494, 587],
      [293.66, 369.99, 440],
      [329.63, 392, 493.88],
      [349.23, 440, 523.25],
    ];

    melody.forEach((frequency, index) => {
      const at = startAt + index * (beat / 2);
      this.playMusicNote(frequency, at, beat * 0.34, 0.17, "triangle");
    });

    for (let bar = 0; bar < 4; bar++) {
      const barAt = startAt + bar * beat * 4;
      const chordGain = 0.045;
      chords[bar].forEach((frequency) => {
        this.playMusicNote(frequency, barAt, beat * 3.5, chordGain, "sine");
      });

      for (let step = 0; step < 4; step++) {
        const at = barAt + step * beat;
        this.playMusicNote(roots[bar], at, beat * 0.65, 0.2, "triangle");
      }
    }

    this.nextMusicStart = startAt + loopDuration;
    window.clearTimeout(this.musicTimer);
    this.musicTimer = window.setTimeout(
      () => {
        this.musicTimer = null;
        this.scheduleMusicLoop();
      },
      Math.max(100, (loopDuration - 0.8) * 1000)
    );
  }

  playMusicNote(frequency, startAt, duration, volume, type) {
    const ctx = this.context;
    if (!ctx || !this.musicBus) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    filter.type = "lowpass";
    filter.frequency.value = type === "triangle" ? 1800 : 1100;

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(volume, startAt + 0.018);
    gain.gain.setValueAtTime(volume * 0.72, startAt + Math.max(0.025, duration * 0.55));
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.03);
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
    } else if (kind === "purchase") {
      // "Cha-ching": subida brilhante seguida por duas moedas curtas.
      this.playTone({ frequency: 740, endFrequency: 988, duration: 0.16, volume: 0.075, type: "triangle" });
      window.setTimeout(() => {
        if (this.context?.state !== "running") return;
        this.playTone({ frequency: 1175, endFrequency: 1397, duration: 0.19, volume: 0.065, type: "sine" });
      }, 115);
      window.setTimeout(() => {
        if (this.context?.state !== "running") return;
        this.playTone({ frequency: 1568, endFrequency: 1318, duration: 0.12, volume: 0.045, type: "triangle" });
      }, 245);
    }
  }

  dispose() {
    window.clearTimeout(this.musicTimer);
    this.musicTimer = null;
    this.musicBus = null;
    if (this.context && this.context.state !== "closed") this.context.close().catch(() => {});
    this.context = null;
  }
}
