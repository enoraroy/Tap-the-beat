// Dessins centrés sur x = 0, entre y = 4 et y = 98.
// « stand » : le matériel, fixe ; « shape » : la partie qui s'anime, à la couleur du membre.
const floorStand = top => `<path d="M0 ${top}V84M0 84L-18 97M0 84L18 97M0 84V97"/>`;
const drum = (w, top, bottom) => `<path d="M${-w} ${top}V${bottom}A${w} 9 0 0 0 ${w} ${bottom}V${top}"/>
  <ellipse cx="0" cy="${top}" rx="${w}" ry="9"/>
  <path class="detail" d="M${-w / 2} ${top + 13}V${bottom + 2}M0 ${top + 14}V${bottom + 3}M${w / 2} ${top + 13}V${bottom + 2}"/>`;
const cymbal = (y, w, h) => `<path d="M${-w} ${y}Q${-w / 3} ${y - h} 0 ${y - h}Q${w / 3} ${y - h} ${w} ${y}Q0 ${y + 7} ${-w} ${y}Z"/>`;
const hats = (top, bottom) => `${cymbal(top, 32, 9)}<path d="M-32 ${bottom}Q0 ${bottom - 7} 32 ${bottom}Q18 ${bottom + 9} 0 ${bottom + 9}Q-18 ${bottom + 9} -32 ${bottom}Z"/>`;
const hand = '<path d="M-7 30V8a4 4 0 0 1 8 0V26L3 6a4 4 0 0 1 8 1L10 28L13 13a4 4 0 0 1 8 2L18 40L24 33a4.5 4.5 0 0 1 6 6L17 58Q12 66 3 66H-2Q-9 64 -10 56L-12 34a3.5 3.5 0 0 1 5-4Z"/>';

export const PIECES = {
  pedal: { label: 'Pédale charleston',
    stand: '<path d="M0 30V70M-28 97H30"/>',
    shape: `${hats(24, 32)}<path d="M-20 95L-9 66H9L20 95Z"/><path class="detail" d="M-13 80H13M-16 88H16"/>` },
  hihat: { label: 'Charleston', stand: `<path d="M0 14V34"/>${floorStand(42)}`, shape: hats(32, 38) },
  openhat: { label: 'Charleston ouvert', stand: `<path d="M0 8V48"/>${floorStand(48)}`, shape: hats(24, 45) },
  snare: { label: 'Caisse claire', stand: floorStand(70),
    shape: `${drum(32, 40, 63)}<path d="M-30 21L10 40M30 21L-10 40"/>` },
  tom: { label: 'Tom', stand: '<path d="M-22 74L-30 97M22 74L30 97M0 79V97"/>', shape: drum(28, 34, 70) },
  ride: { label: 'Ride', stand: floorStand(38),
    shape: `<g transform="rotate(-7 0 38)">${cymbal(40, 44, 15)}<ellipse cx="0" cy="24" rx="9" ry="5"/></g>` },
  crash: { label: 'Crash', stand: `<path d="M-14 56L14 22"/>${floorStand(48).replace('M0 48V84', 'M-14 56V84').replace(/M0 84/g, 'M-14 84')}`,
    shape: `<g transform="rotate(16 14 22)">${cymbal(24, 36, 11).replace(/<path /, '<path transform="translate(8 0)" ')}</g>
      <path class="detail" d="M28 6L32 0M38 12L45 8M16 4V-1"/>` },
  clap: { label: 'Clap', stand: '',
    shape: `<g transform="translate(-13 26) rotate(-20)">${hand}</g><g transform="translate(13 26) scale(-1 1) rotate(-20)">${hand}</g>
      <path d="M0 16V5M-13 19L-19 10M13 19L19 10"/>` },
  kick: { label: 'Grosse caisse',
    stand: '<path d="M-28 76L-40 97M28 76L40 97"/>',
    shape: `<circle cx="0" cy="52" r="42"/><circle class="detail" cx="0" cy="52" r="33"/><circle class="detail" cx="14" cy="66" r="8"/>
      <path d="M-9 96L-4 76H4L9 96Z"/><circle cx="0" cy="73" r="6"/>` },
};

export class DrumKit {
  constructor(svg) { this.svg = svg; this.nodes = {}; this.timers = {}; }

  // Affiche l'élément choisi pour chaque membre, dans l'ordre des colonnes.
  draw(limbs, mapping) {
    this.svg.innerHTML = limbs.map((limb, i) => {
      const p = PIECES[mapping[limb.id]], x = 50 + i * 100;
      return `<g class="piece" data-limb="${limb.id}" style="--c:${limb.color}">
        <g transform="translate(${x} 0)"><g class="stand">${p.stand}</g><g class="shape">${p.shape}</g></g>
        <text x="${x}" y="112">${p.label}</text><text x="${x}" y="126">${limb.name}</text></g>`;
    }).join('');
    for (const g of this.svg.querySelectorAll('.piece')) this.nodes[g.dataset.limb] = g;
  }
  press(limb, down) { this.nodes[limb].classList.toggle('pressed', down); }
  hit(limb) {
    const node = this.nodes[limb];
    node.classList.add('hit');
    clearTimeout(this.timers[limb]);
    this.timers[limb] = setTimeout(() => node.classList.remove('hit'), 110);
  }
}
