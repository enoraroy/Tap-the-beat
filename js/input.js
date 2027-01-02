const DEFAULTS = { lf: { code: 'ArrowDown', label: '↓' }, lh: { code: 'ArrowLeft', label: '←' },
                   rh: { code: 'ArrowRight', label: '→' }, rf: { code: 'ArrowUp', label: '↑' } };
const RESERVED = ['Escape', 'Tab', 'Space'];

export class Keys {
  constructor() {
    this.map = structuredClone(DEFAULTS);
    try {
      const saved = JSON.parse(localStorage.getItem('keys')) || {};
      for (const id in this.map)
        if (typeof saved[id]?.code === 'string' && typeof saved[id]?.label === 'string') this.map[id] = saved[id];
    } catch {}
  }
  limbOf(code) { return Object.keys(this.map).find(id => this.map[id].code === code); }
  get labels() { return Object.fromEntries(Object.entries(this.map).map(([id, k]) => [id, k.label])); }
  // Attribue la touche ; si elle servait déjà, les deux membres échangent.
  assign(limb, event) {
    if (RESERVED.includes(event.code)) return false;
    const other = this.limbOf(event.code);
    if (other && other !== limb) this.map[other] = this.map[limb];
    const arrow = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[event.code];
    this.map[limb] = { code: event.code, label: arrow || (event.key.length === 1 ? event.key.toUpperCase() : event.key) };
    this.save();
    return true;
  }
  reset() { this.map = structuredClone(DEFAULTS); this.save(); }
  save() { try { localStorage.setItem('keys', JSON.stringify(this.map)); } catch {} }
}

export function listenKeys(keys, isActive, onDown, onUp) {
  const held = new Map(); // code -> membre, pour relâcher même si les réglages changent
  const release = code => { if (held.has(code)) { onUp(held.get(code)); held.delete(code); } };
  document.addEventListener('keydown', e => {
    const limb = keys.limbOf(e.code);
    if (!limb || !isActive() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('select,input')) return; // réglage au clavier hors lecture
    e.preventDefault();
    if (e.repeat) return;
    held.set(e.code, limb);
    onDown(limb, e.timeStamp);
  });
  document.addEventListener('keyup', e => release(e.code));
  window.addEventListener('blur', () => [...held.keys()].forEach(release));
}
