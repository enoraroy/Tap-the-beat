// Les membres, de gauche à droite à l'écran.
export const LIMBS = [
  { id: 'lf', name: 'Pied gauche', color: '#19b5d8', piece: 'pedal' },
  { id: 'lh', name: 'Main gauche', color: '#5b7cfa', piece: 'snare' },
  { id: 'rh', name: 'Main droite', color: '#a663dc', piece: 'ride' },
  { id: 'rf', name: 'Pied droit',  color: '#e8609f', piece: 'kick' },
];

// Répète un motif d'une mesure (4 pulsations) pour chaque membre.
function build(name, bpm, pattern, bars = 8) {
  const events = [];
  for (let bar = 0; bar < bars; bar++)
    for (const [limb, beats] of Object.entries(pattern))
      for (const b of beats) events.push(Object.freeze({ limb, beat: bar * 4 + b }));
  events.sort((a, b) => a.beat - b.beat);
  const grid = Array.from({ length: bars * 4 }, (_, i) => ({ beat: i, accent: i % 4 === 0 }));
  return Object.freeze({ name, bpm, length: bars * 4, events: Object.freeze(events), grid });
}

export const EXERCISES = [
  build('1. Rock de base', 80, {
    rh: [0, .5, 1, 1.5, 2, 2.5, 3, 3.5], lh: [1, 3], rf: [0, 2], lf: [1, 3] }),
  build('2. Un membre à la fois', 70, {
    lf: [0], lh: [1], rh: [2], rf: [3] }),
  build('3. Indépendance main gauche', 75, {
    rh: [0, 1, 2, 3], lh: [.5, 1.75, 2.5], rf: [0, 2.5], lf: [1, 3] }),
];
