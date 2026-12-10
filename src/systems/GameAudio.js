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
      this.musicBus.gain.value = 0.105;
      this.musicBus.connect(this.master);
    }
    if (this.context.state !== "running" || this.musicTimer !== null) return;
    this.nextMusicStart = this.context.currentTime + 0.12;
    this.scheduleMusicLoop();
  }

  scheduleMusicLoop() {
    if (!this.context || !this.musicBus || this.context.state !== "running") return;
    const ctx = this.context;
    const beat = 60 / 126;
    const loopDuration = beat * 16;
    const startAt = Math.max(this.nextMusicStart, ctx.currentTime + 0.08);

    // Riff original de corrida arcade: baixo pulsante, guitarra sintetizada e bateria.
    const riff = [
      110, 110, 164.81, 220, 164.81, 146.83, 196, 220,
      110, 110, 164.81, 246.94, 220, 196, 164.81, 146.83,
      130.81, 130.81, 196, 261.63, 196, 174.61, 220, 261.63,
      146.83, 146.83, 220, 293.66, 261.63, 220, 196, 164.81,
    ];
    const bass = [55, 73.42, 65.41, 49];
    const lead = [
      440, 0, 523.25, 659.25, 587.33, 0, 523.25, 440,
      493.88, 0, 587.33, 739.99, 659.25, 587.33, 493.88, 0,
      523.25, 0, 659.25, 783.99, 698.46, 0, 659.25, 523.25,
      587.33, 0, 698.46, 880, 783.99, 698.46, 587.33, 0,
    ];

    riff.forEach((frequency, i) => {
      const at = startAt + i * (beat / 2);
      this.playMusicNote(frequency, at, beat * 0.22, 0.075, "sawtooth", 1350);
      if (lead[i]) this.playMusicNote(lead[i], at + beat * 0.08, beat * 0.18, 0.045, "square", 2400);
    });

    for (let bar = 0; bar < 4; bar++) {
      const barAt = startAt + bar * beat * 4;
      for (let step = 0; step < 4; step++) {
        const at = barAt + step * beat;
        this.playMusicNote(bass[bar], at, beat * 0.72, 0.14, "triangle", 320);
        this.playDrum("kick", at, 0.22);
        if (step === 1 || step === 3) this.playDrum("snare", at, 0.105);
      }
      for (let eighth = 0; eighth < 8; eighth++) {
        this.playDrum("hat", barAt + eighth * beat / 2, 0.022);
      }
    }

    this.nextMusicStart = startAt + loopDuration;
    window.clearTimeout(this.musicTimer);
    this.musicTimer = window.setTimeout(() => {
      this.musicTimer = null;
      this.scheduleMusicLoop();
    }, Math.max(100, (loopDuration - 0.65) * 1000));
  }

  playMusicNote(frequency, startAt, duration, volume, type = "triangle", cutoff = 1800) {
    const ctx = this.context;
    if (!ctx || !this.musicBus) return;
    const oscillator = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, startAt);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.55), startAt + duration);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(volume, startAt + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  playDrum(kind, at, volume) {
    const ctx = this.context;
    if (!ctx || !this.musicBus) return;
    if (kind === "kick") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(125, at);
      osc.frequency.exponentialRampToValueAtTime(42, at + 0.13);
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
      osc.connect(gain); gain.connect(this.musicBus);
      osc.start(at); osc.stop(at + 0.19);
      return;
    }
    const duration = kind === "hat" ? 0.045 : 0.13;
    const source = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = kind === "hat" ? 7200 : 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter); filter.connect(gain); gain.connect(this.musicBus);
    source.start(at); source.stop(at + duration);
  }

  noiseBuffer(duration) {
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  playNoise({ duration, frequency, endFrequency = frequency, q = 0.7, volume, type = "bandpass", attack = 0.025 }) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = this.noiseBuffer(duration);
    filter.type = type;
    filter.frequency.setValueAtTime(frequency, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFrequency), ctx.currentTime + duration);
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    source.connect(filter); filter.connect(gain); gain.connect(this.master);
    source.start(); source.stop(ctx.currentTime + duration + 0.02);
  }

  playTone({ frequency, endFrequency = frequency, duration, volume, type = "sine" }) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), ctx.currentTime + duration);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain); gain.connect(this.master);
    oscillator.start(); oscillator.stop(ctx.currentTime + duration + 0.02);
  }

  playMotor(duration = 0.34, volume = 0.025) {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(82, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(118, ctx.currentTime + duration * 0.35);
    osc.frequency.exponentialRampToValueAtTime(72, ctx.currentTime + duration);
    filter.type = "lowpass";
    filter.frequency.value = 260;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    osc.connect(filter); filter.connect(gain); gain.connect(this.master);
    osc.start(); osc.stop(ctx.currentTime + duration + 0.02);
  }

  playWaterSplash() {
    const ctx = this.context;
    if (!ctx || ctx.state !== "running") return;

    const startAt = ctx.currentTime;
    const duration = 0.62;

    // Fluxo principal: ruído filtrado, entrada macia e variação orgânica de volume.
    const flow = ctx.createBufferSource();
    const flowFilter = ctx.createBiquadFilter();
    const flowGain = ctx.createGain();
    flow.buffer = this.noiseBuffer(duration);
    flowFilter.type = "lowpass";
    flowFilter.frequency.setValueAtTime(980, startAt);
    flowFilter.frequency.exponentialRampToValueAtTime(460, startAt + duration);
    flowFilter.Q.value = 0.42;
    flowGain.gain.setValueAtTime(0.0001, startAt);
    flowGain.gain.linearRampToValueAtTime(0.034, startAt + 0.085);
    flowGain.gain.setValueAtTime(0.034, startAt + 0.19);
    flowGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    flow.connect(flowFilter);
    flowFilter.connect(flowGain);
    flowGain.connect(this.master);

    const flowLfo = ctx.createOscillator();
    const flowDepth = ctx.createGain();
    flowLfo.type = "sine";
    flowLfo.frequency.setValueAtTime(3.1, startAt);
    flowDepth.gain.setValueAtTime(0.006, startAt);
    flowLfo.connect(flowDepth);
    flowDepth.connect(flowGain.gain);

    // Respingos suaves sobre a lataria: camada curta, sem transiente percussivo.
    const splash = ctx.createBufferSource();
    const splashFilter = ctx.createBiquadFilter();
    const splashGain = ctx.createGain();
    splash.buffer = this.noiseBuffer(0.34);
    splashFilter.type = "bandpass";
    splashFilter.frequency.setValueAtTime(1450, startAt + 0.025);
    splashFilter.frequency.exponentialRampToValueAtTime(920, startAt + 0.34);
    splashFilter.Q.value = 0.62;
    splashGain.gain.setValueAtTime(0.0001, startAt);
    splashGain.gain.linearRampToValueAtTime(0.012, startAt + 0.075);
    splashGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.34);
    splash.connect(splashFilter);
    splashFilter.connect(splashGain);
    splashGain.connect(this.master);

    flow.start(startAt);
    flow.stop(startAt + duration + 0.02);
    flowLfo.start(startAt);
    flowLfo.stop(startAt + duration);
    splash.start(startAt + 0.015);
    splash.stop(startAt + 0.36);
  }

  playTool(tool) {
    if (!this.enabled || !this.context || this.context.state !== "running") return;
    const now = performance.now();
    const cooldown = tool === "water" || tool === "pressure" ? 180 : 210;
    if (now - (this.lastEffectAt.get(tool) || 0) < cooldown) return;
    this.lastEffectAt.set(tool, now);

    if (tool === "water") {
      this.playWaterSplash();
    } else if (tool === "pressure") {
      // Motor elétrico grave + jato fino e intenso.
      this.playMotor(0.38, 0.035);
      this.playNoise({ duration: 0.4, frequency: 2450, endFrequency: 1450, q: 0.55, volume: 0.095, type: "bandpass" });
    } else if (tool === "soap") {
      // Esguicho viscoso e pequenas bolhas.
      this.playNoise({ duration: 0.2, frequency: 720, endFrequency: 420, q: 1.8, volume: 0.045 });
      this.playTone({ frequency: 310, endFrequency: 190, duration: 0.19, volume: 0.022, type: "sine" });
      window.setTimeout(() => {
        if (this.context?.state === "running") {
          this.playTone({ frequency: 620, endFrequency: 850, duration: 0.07, volume: 0.014, type: "sine" });
          this.playTone({ frequency: 480, endFrequency: 680, duration: 0.09, volume: 0.012, type: "sine" });
        }
      }, 85);
    } else if (tool === "sponge") {
      // Esfregação úmida: duas passadas ásperas e curtas.
      this.playNoise({ duration: 0.22, frequency: 980, endFrequency: 560, q: 2.2, volume: 0.052 });
      window.setTimeout(() => {
        if (this.context?.state === "running") this.playNoise({ duration: 0.19, frequency: 880, endFrequency: 500, q: 2.0, volume: 0.043 });
      }, 105);
    } else if (tool === "brush") {
      // Cerdas secas, mais agudas e granulosas que a bucha.
      this.playNoise({ duration: 0.31, frequency: 1850, endFrequency: 1150, q: 3.4, volume: 0.048, type: "bandpass" });
      this.playNoise({ duration: 0.2, frequency: 3200, endFrequency: 2100, q: 1.6, volume: 0.016, type: "highpass" });
    } else if (tool === "cloth") {
      // Flanela: fricção macia, sem ataque percussivo.
      this.playNoise({ duration: 0.36, frequency: 520, endFrequency: 340, q: 0.9, volume: 0.025, type: "lowpass" });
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
      this.playTone({ frequency: 740, endFrequency: 988, duration: 0.16, volume: 0.075, type: "triangle" });
      window.setTimeout(() => {
        if (this.context?.state === "running") this.playTone({ frequency: 1175, endFrequency: 1397, duration: 0.19, volume: 0.065, type: "sine" });
      }, 115);
      window.setTimeout(() => {
        if (this.context?.state === "running") this.playTone({ frequency: 1568, endFrequency: 1318, duration: 0.12, volume: 0.045, type: "triangle" });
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
