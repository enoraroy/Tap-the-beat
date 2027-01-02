export const VERDICTS = { perfect: '#4ade80', good: '#facc15', miss: '#ef4444', wrong: '#ef4444' };
const PX_PER_BEAT = 110; // la vitesse à l'écran suit donc le BPM

export class Renderer {
  constructor(canvas, limbs) {
    this.canvas = canvas; this.limbs = limbs; this.g = canvas.getContext('2d');
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }
  resize() {
    const r = this.canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    this.w = r.width; this.h = r.height;
    this.canvas.width = Math.round(r.width * d);
    this.canvas.height = Math.round(r.height * d);
    this.g.setTransform(d, 0, 0, d, 0, 0);
  }
  draw(chart, beat, { results, flashes = {}, labels, pressed } = {}) {
    const { g, w, h } = this, col = w / 4, hitY = h - 36;
    const y = b => hitY - (b - beat) * PX_PER_BEAT;
    g.clearRect(0, 0, w, h);

    // Colonne éclairée tant que la touche est enfoncée.
    this.limbs.forEach((l, i) => {
      if (!pressed?.has(l.id)) return;
      const glow = g.createLinearGradient(0, hitY - 170, 0, hitY);
      glow.addColorStop(0, l.color + '00');
      glow.addColorStop(1, l.color + '66');
      g.fillStyle = glow;
      g.fillRect(i * col + 1, hitY - 170, col - 1, 170);
    });
    g.fillStyle = '#262b39';
    for (let i = 1; i < 4; i++) g.fillRect(i * col, 0, 1, h);
    for (const line of chart.grid) {
      const pos = y(line.beat);
      if (pos < 0) break;
      if (pos < h) g.fillRect(0, pos, w, line.accent ? 2 : 1);
    }

    for (const e of chart.events) {
      const pos = y(e.beat);
      if (pos < -20) break;
      if (pos > hitY + 8) continue;
      const i = this.limbs.findIndex(l => l.id === e.limb);
      const verdict = results?.get(e);
      g.globalAlpha = !verdict && e.beat < beat - .05 ? .3 : 1;
      g.fillStyle = verdict ? VERDICTS[verdict] : this.limbs[i].color;
      g.beginPath();
      g.roundRect(i * col + 10, pos - 9, col - 20, 18, 6);
      g.fill();
    }
    g.globalAlpha = 1;

    g.fillStyle = '#e8eaf0';
    g.fillRect(0, hitY - 1.5, w, 3);
    this.limbs.forEach((l, i) => { // bouton enfoncé sur la ligne et sous la colonne
      if (!pressed?.has(l.id)) return;
      g.fillStyle = l.color;
      g.beginPath();
      g.roundRect(i * col + 6, hitY - 11, col - 12, 22, 11);
      g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      g.beginPath();
      g.roundRect(i * col + 4, h - 24, col - 8, 20, 10);
      g.fill();
    });
    const now = performance.now();
    this.limbs.forEach((l, i) => {
      const flash = flashes[l.id];
      if (flash && now - flash.at < 220) {
        g.fillStyle = VERDICTS[flash.verdict];
        g.fillRect(i * col + 4, hitY - 19, col - 8, 6);
      }
    });
    g.textAlign = 'center';
    g.font = '600 13px system-ui, sans-serif';
    this.limbs.forEach((l, i) => { g.fillStyle = pressed?.has(l.id) ? '#fff' : l.color; g.fillText(labels ? `${l.name} ${labels[l.id]}` : l.name, i * col + col / 2, h - 10); });
  }
}
