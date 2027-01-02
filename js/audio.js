// Tous les sons sont synthétisés : aucun échantillon, donc aucun droit à gérer.
export class Sound {
  constructor() { this.ctx = null; this.volume = .7; this.pending = new Set(); }

  async unlock() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.setVolume(this.volume);
    }
    await this.ctx.resume();
  }
  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }
  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  get latency() { return this.ctx ? (this.ctx.outputLatency || this.ctx.baseLatency || 0) : 0; }

  // Instant du signal réellement entendu à l'instant `perf` (horloge de performance.now()).
  heardAt(perf = performance.now()) {
    if (!this.ctx) return 0;
    const ts = this.ctx.getOutputTimestamp?.();
    if (ts?.performanceTime) {
      const t = ts.contextTime + (perf - ts.performanceTime) / 1000;
      if (Math.abs(t - this.ctx.currentTime) < .6) return t;
    }
    return this.ctx.currentTime - this.latency - (performance.now() - perf) / 1000;
  }

  cancel() {
    for (const src of this.pending) { try { src.stop(); } catch {} src.disconnect(); }
    this.pending.clear();
  }

  envelope(t, peak, dur) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    g.connect(this.master);
    return g;
  }
  run(src, t, dur) {
    this.pending.add(src);
    src.onended = () => this.pending.delete(src);
    src.start(t);
    src.stop(t + dur);
  }
  tone(t, from, to, peak, dur, type = 'sine') {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    o.connect(this.envelope(t, peak, dur));
    this.run(o, t, dur);
  }
  hiss(t, filter, freq, peak, dur) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    s.connect(f);
    f.connect(this.envelope(t, peak, dur));
    this.run(s, t, dur);
  }

  click(t, accent) { this.tone(t, accent ? 1600 : 1100, accent ? 1600 : 1100, .25, .04, 'square'); }

  drum(piece, t) {
    switch (piece) {
      case 'kick':  this.tone(t, 150, 45, 1, .28); break;
      case 'snare': this.hiss(t, 'highpass', 1500, .5, .18); this.tone(t, 190, 140, .4, .1, 'triangle'); break;
      case 'ride':  this.hiss(t, 'bandpass', 6000, .35, .5); this.tone(t, 3100, 3000, .08, .4, 'square'); break;
      case 'hihat': this.hiss(t, 'highpass', 8000, .3, .06); break;
      case 'pedal': this.hiss(t, 'highpass', 5000, .35, .04); break;
      case 'tom':   this.tone(t, 180, 90, .7, .3); break;
      case 'openhat': this.hiss(t, 'highpass', 7000, .3, .35); break;
      case 'clap':  for (const d of [0, .012, .024]) this.hiss(t + d, 'bandpass', 1300, .6, .09); break;
      case 'crash': this.hiss(t, 'highpass', 3500, .4, 1.1); break;
    }
  }
}
