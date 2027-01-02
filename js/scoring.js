// Jugement des frappes. Les temps sont en pulsations, les seuils en millisecondes.
export const PERFECT = 45, GOOD = 100;
const MISS_GRACE = 50; // laisse arriver un évènement clavier traité avec un peu de retard

export class Scoring {
  constructor(events) { this.events = events; this.reset(); }
  reset() {
    this.results = new Map(); // évènement -> 'perfect' | 'good' | 'miss'
    this.offsets = [];        // écarts signés des frappes réussies (ms)
    this.hits = [];           // { limb, verdict, offset }
    this.wrong = 0;
    this.points = 0;
  }
  // Associe la frappe à la note libre la plus proche du même membre.
  hit(limb, beat, bpm) {
    let best = null, offset = Infinity;
    for (const e of this.events) {
      if (e.limb !== limb || this.results.has(e)) continue;
      const ms = (beat - e.beat) * 60000 / bpm;
      if (Math.abs(ms) <= GOOD && Math.abs(ms) < Math.abs(offset)) { best = e; offset = ms; }
    }
    if (!best) {
      this.wrong++;
      this.points -= 25;
      return { verdict: 'wrong' };
    }
    const verdict = Math.abs(offset) <= PERFECT ? 'perfect' : 'good';
    this.results.set(best, verdict);
    this.offsets.push(offset);
    this.hits.push({ limb, verdict, offset });
    this.points += verdict === 'perfect' ? 100 : 50;
    return { verdict, offset };
  }
  // Marque les notes dont la fenêtre est dépassée et les renvoie.
  expire(beat, bpm) {
    const missed = this.events.filter(e =>
      !this.results.has(e) && (beat - e.beat) * 60000 / bpm > GOOD + MISS_GRACE);
    for (const e of missed) this.results.set(e, 'miss');
    return missed;
  }
  get stats() {
    const correct = this.offsets.length, n = correct || 1;
    const good = this.hits.filter(h => h.verdict === 'good');
    return {
      perfect: correct - good.length,
      early: good.filter(h => h.offset < 0).length,
      late: good.filter(h => h.offset > 0).length,
      bias: correct ? Math.round(this.offsets.reduce((s, o) => s + o, 0) / n) : null,
      score: Math.max(0, this.points),
      percent: Math.round(100 * correct / (this.events.length || 1)),
      correct,
      missed: [...this.results.values()].filter(v => v === 'miss').length,
      wrong: this.wrong,
      precision: correct ? Math.round(this.offsets.reduce((s, o) => s + Math.abs(o), 0) / n) : null,
    };
  }
}
