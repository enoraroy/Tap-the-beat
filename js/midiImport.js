// Lecture seule d'un fichier MIDI : aucun évènement n'est créé ni déplacé.
const SAME_HIT = .01; // s : deux notes plus proches ne font qu'une frappe
// Numéros General MIDI -> membre proposé par défaut.
const GUESS = { rf: [35, 36], lh: [37, 38, 40], rh: [42, 46, 49, 51, 53, 57, 59], lf: [44] };
const DRUM_NAMES = { 35: 'Grosse caisse', 36: 'Grosse caisse', 37: 'Rimshot', 38: 'Caisse claire', 39: 'Clap',
  40: 'Caisse claire', 42: 'Charleston fermé', 44: 'Pédale charleston', 46: 'Charleston ouvert', 49: 'Crash', 51: 'Ride' };

export function parseMidi(midi) {
  let tracks = midi.tracks.filter(t => t.notes.length).map((t, i) => ({ name: t.name || `Piste ${i + 1}`, notes: t.notes }));
  let split = false;
  // Une seule piste de batterie : on la sépare par instrument.
  if (tracks.length === 1) {
    const byNote = new Map();
    for (const n of tracks[0].notes) {
      if (!byNote.has(n.midi)) byNote.set(n.midi, []);
      byNote.get(n.midi).push(n);
    }
    if (byNote.size > 1) {
      split = true;
      tracks = [...byNote].sort((a, b) => a[0] - b[0])
        .map(([note, notes]) => ({ name: DRUM_NAMES[note] || `Note ${note}`, notes }));
    }
  }
  if (!tracks.length) throw new Error('Ce fichier ne contient aucune note.');
  const bpm = midi.header.tempos[0]?.bpm || 120;
  const duration = Math.max(...tracks.map(t => t.notes.at(-1).time));
  return { midi, tracks, split, bpm: Math.round(bpm), baseBpm: bpm, duration,
           variableTempo: midi.header.tempos.some(t => Math.abs(t.bpm - bpm) > .5) };
}

// Instrument d'une piste : d'abord son nom, sinon sa note General MIDI la plus fréquente.
const BY_NAME = [
  [/kick|bass ?drum|grosse caisse|\bbd\b/i, 'kick'], [/clap/i, 'clap'], [/snare|caisse claire|rim/i, 'snare'],
  [/pedal|pédale/i, 'pedal'], [/open.*hat|hat.*open|charleston ouvert/i, 'openhat'],
  [/hats?\b|hi-?hat|charley|charleston|\bhh\b/i, 'hihat'], [/ride/i, 'ride'], [/crash/i, 'crash'], [/\btoms?\b/i, 'tom'],
];
const BY_NOTE = { kick: [35, 36], snare: [37, 38, 40], clap: [39], hihat: [42], pedal: [44], openhat: [46],
  tom: [41, 43, 45, 47, 48, 50], crash: [49, 52, 55, 57], ride: [51, 53, 59] };

export function pieceFor(track) {
  const count = new Map();
  for (const n of track.notes) count.set(n.midi, (count.get(n.midi) || 0) + 1);
  const note = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const byNote = Object.keys(BY_NOTE).find(piece => BY_NOTE[piece].includes(note));
  const byName = BY_NAME.find(([pattern]) => pattern.test(track.name))?.[1];
  // « Hats » reste un charleston, mais la note précise s'il est ouvert ou joué au pied.
  if (byName === 'hihat' && ['openhat', 'pedal'].includes(byNote)) return byNote;
  return byName || byNote || null;
}

// Propose un membre par piste (null = ignorée).
export function suggest(tracks) {
  const result = tracks.map(() => null), free = new Set(['rf', 'lh', 'rh', 'lf']);
  tracks.forEach((t, i) => {
    const limb = [...free].find(id => GUESS[id].includes(t.notes[0].midi));
    if (limb) { result[i] = limb; free.delete(limb); }
  });
  tracks.forEach((t, i) => {
    if (!result[i] && free.size) { result[i] = free.values().next().value; free.delete(result[i]); }
  });
  return result;
}

export function toChart(parsed, assignment, name) {
  const { midi, baseBpm } = parsed, { header } = midi;
  // Pulsations « au tempo initial » : les changements de tempo restent proportionnels.
  const toBeat = seconds => seconds * baseBpm / 60;
  const events = [];
  parsed.tracks.forEach((track, i) => {
    const limb = assignment[i];
    if (!limb) return;
    let last = -Infinity;
    for (const n of track.notes) {
      if (n.time - last < SAME_HIT) continue;
      last = n.time;
      events.push(Object.freeze({ limb, beat: toBeat(n.time) }));
    }
  });
  events.sort((a, b) => a.beat - b.beat);

  // Grille du métronome, jusqu'à la fin de la mesure de la dernière note.
  const lastTick = Math.max(...parsed.tracks.map(t => t.notes.at(-1).ticks));
  const signatures = header.timeSignatures;
  const grid = [];
  let tick = 0;
  while (tick <= lastTick && grid.length < 20000) {
    const [num, den] = signatures.filter(s => s.ticks <= tick).at(-1)?.timeSignature || [4, 4];
    const step = header.ppq * 4 / den;
    for (let i = 0; i < num; i++, tick += step)
      grid.push({ beat: toBeat(header.ticksToSeconds(tick)), accent: i === 0 });
  }
  return Object.freeze({ name, bpm: parsed.bpm, length: toBeat(header.ticksToSeconds(tick)),
                         events: Object.freeze(events), grid });
}
