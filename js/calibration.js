// Mesure le décalage habituel entre un clic entendu et la frappe.
const BEATS = 12, IGNORED = 4, INTERVAL = .7;

export function calibrate(sound, onStatus, onDone) {
  const start = sound.now + .5, offsets = [], used = new Set();
  for (let i = 0; i < BEATS; i++) sound.click(start + i * INTERVAL, i === IGNORED);
  onStatus(`Calibrage : tape n'importe quelle touche sur chaque clic.\nLes ${IGNORED} premiers servent à te caler. Échap pour annuler.`);

  const onKey = e => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === 'Escape') { sound.cancel(); return finish(null); }
    if (e.repeat) return;
    const t = sound.heardAt(e.timeStamp), i = Math.round((t - start) / INTERVAL);
    if (i >= IGNORED && i < BEATS && !used.has(i)) { used.add(i); offsets.push((t - start - i * INTERVAL) * 1000); }
  };
  const timer = setTimeout(() => {
    if (offsets.length < 4) return finish(null);
    offsets.sort((a, b) => a - b);
    const mid = offsets.length / 2; // médiane : insensible à une frappe ratée
    finish(Math.round((offsets[Math.floor(mid)] + offsets[Math.ceil(mid) - 1]) / 2));
  }, (.5 + BEATS * INTERVAL) * 1000);
  function finish(result) {
    clearTimeout(timer);
    window.removeEventListener('keydown', onKey, true);
    onDone(result);
  }
  window.addEventListener('keydown', onKey, true);
  return () => { sound.cancel(); finish(null); };
}
