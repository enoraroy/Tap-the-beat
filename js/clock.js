// Position musicale (en pulsations) calculée à partir de l'horloge audio.
export class Clock {
  constructor() { this.bpm = 80; this.running = false; this.anchorBeat = 0; this.anchorTime = 0; }
  beatAt(time) {
    return this.running ? this.anchorBeat + (time - this.anchorTime) * this.bpm / 60 : this.anchorBeat;
  }
  timeOf(beat) { return this.anchorTime + (beat - this.anchorBeat) * 60 / this.bpm; }
  start(time) { this.anchorTime = time; this.running = true; }
  freeze(time) { this.anchorBeat = this.beatAt(time); this.running = false; }
  seek(beat) { this.anchorBeat = beat; this.running = false; }
  setBpm(bpm, time) {
    if (this.running) { this.anchorBeat = this.beatAt(time); this.anchorTime = time; }
    this.bpm = bpm;
  }
}
