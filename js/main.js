import { LIMBS, EXERCISES } from './chart.js';
import { Clock } from './clock.js';
import { Sound } from './audio.js';
import { DrumKit, PIECES } from './drumkit.js';
import { Renderer, VERDICTS } from './renderer.js';
import { Scoring } from './scoring.js';
import { Keys, listenKeys } from './input.js';
import { calibrate } from './calibration.js';
import { parseMidi, suggest, toChart, pieceFor } from './midiImport.js';

const $ = id => document.getElementById(id);
const COUNT_IN = 4, LOOKAHEAD = .12;
const countIn = Array.from({ length: COUNT_IN }, (_, i) => ({ beat: i - COUNT_IN, accent: i === 0 }));

const clock = new Clock(), sound = new Sound();
const kit = new DrumKit($('kit')), renderer = new Renderer($('lanes'), LIMBS);

let chart = EXERCISES[0], state = 'stopped';
let scoring = new Scoring(chart.events), flashes = {};
const keys = new Keys(), pressed = new Set();
let offsetMs = 0, waitingFor = null, cancelCalibration = null, calibrating = false, message = '';
// Position jouée par l'utilisateur à l'instant `time`, calibrage déduit.
const playedBeat = time => clock.beatAt(time - offsetMs / 1000);
const keysMode = () => $('mode').value === 'keys';
let audioIndex = 0, visualIndex = 0, clickIndex = 0;

// --- Correspondance membre -> élément de batterie ---
const userMapping = Object.fromEntries(LIMBS.map(l => [l.id, l.piece]));
try {
  const saved = JSON.parse(localStorage.getItem('mapping')) || {};
  for (const l of LIMBS) if (Object.hasOwn(PIECES, saved[l.id])) userMapping[l.id] = saved[l.id];
} catch {}
const mapping = { ...userMapping }; // instruments affichés et entendus

function useMapping(source) {
  Object.assign(mapping, source);
  for (const l of LIMBS) $('map-' + l.id).value = mapping[l.id];
  kit.draw(LIMBS, mapping);
  pressed.forEach(id => kit.press(id, true));
}

for (const limb of LIMBS) {
  const label = document.createElement('label'), select = document.createElement('select');
  select.id = 'map-' + limb.id;
  for (const [id, p] of Object.entries(PIECES)) select.add(new Option(p.label, id));
  select.value = mapping[limb.id];
  select.addEventListener('change', () => {
    // Si l'élément est déjà pris, les deux membres échangent.
    const other = LIMBS.find(l => l.id !== limb.id && mapping[l.id] === select.value);
    if (other) { mapping[other.id] = mapping[limb.id]; $('map-' + other.id).value = mapping[other.id]; }
    mapping[limb.id] = select.value;
    // Un réglage fait sur un fichier importé ne vaut que pour lui.
    if ($('exercise').value === 'midi') Object.assign(imported.pieces, mapping);
    else {
      Object.assign(userMapping, mapping);
      try { localStorage.setItem('mapping', JSON.stringify(userMapping)); } catch {}
    }
    kit.draw(LIMBS, mapping);
    pressed.forEach(id => kit.press(id, true));
    resync();
  });
  label.append(limb.name, select);
  $('mapping').append(label);
}

// --- Transport ---
const firstIndex = beat => {
  const i = chart.events.findIndex(e => e.beat >= beat - 1e-6);
  return i < 0 ? chart.events.length : i;
};

const clickAt = i => i < COUNT_IN ? countIn[i] : chart.grid[i - COUNT_IN];
const firstClick = beat => {
  let i = 0;
  while (clickAt(i) && clickAt(i).beat < beat - 1e-6) i++;
  return i;
};

// Annule les sons programmés et les reprogramme depuis la position courante.
function resync() {
  if (state !== 'playing') return;
  sound.cancel();
  const beat = clock.beatAt(sound.now);
  audioIndex = firstIndex(beat);
  clickIndex = firstClick(beat);
}

async function play() {
  if (calibrating || $('importDialog').open) return;
  message = '';
  $('results').hidden = true;
  for (const d of document.querySelectorAll('details')) d.open = false;
  if (state === 'playing' || state === 'starting') return;
  const previous = state;
  state = 'starting';
  document.activeElement?.blur?.(); // les flèches ne doivent pas agir sur un contrôle
  await sound.unlock();
  if (state !== 'starting') return; // Stop pressé entre-temps
  if (previous !== 'paused') rewind();
  clock.start(sound.now + .05);
  state = 'playing';
  const beat = clock.anchorBeat;
  audioIndex = visualIndex = firstIndex(beat);
  clickIndex = firstClick(beat);
}
function pause() {
  if (state !== 'playing') return;
  clock.freeze(sound.now);
  sound.cancel();
  state = 'paused';
}
function rewind() {
  sound.cancel();
  clock.seek(-COUNT_IN);
  audioIndex = visualIndex = clickIndex = 0;
  scoring.reset();
  flashes = {};
  $('verdict').textContent = '';
  $('results').hidden = true;
}
function stop() {
  state = 'stopped';
  calibrating = false;
  cancelCalibration?.();
  rewind();
  message = '';
}
function restart() { stop(); play(); }

// Programme les sons un peu à l'avance sur l'horloge audio.
setInterval(() => {
  if (state !== 'playing') return;
  const limit = clock.beatAt(sound.now + LOOKAHEAD);
  for (let c = clickAt(clickIndex); c && c.beat <= limit; c = clickAt(++clickIndex))
    if ($('metro').checked || c.beat < 0) sound.click(Math.max(clock.timeOf(c.beat), sound.now), c.accent);
  while (audioIndex < chart.events.length && chart.events[audioIndex].beat <= limit) {
    const e = chart.events[audioIndex++];
    if ($('drums').checked) sound.drum(mapping[e.limb], Math.max(clock.timeOf(e.beat), sound.now));
  }
}, 25);

// --- Affichage ---
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let lastText = '';

function show(limb, verdict, offset) {
  flashes[limb] = { verdict, at: performance.now() };
  const word = verdict === 'perfect' ? 'Parfait' : verdict === 'miss' ? 'Manqué' : verdict === 'wrong' ? 'En trop'
    : offset < 0 ? 'En avance' : 'En retard';
  $('verdict').textContent = word;
  $('verdict').style.color = VERDICTS[verdict];
}

listenKeys(keys, () => keysMode() && !calibrating && !waitingFor && !$('importDialog').open, (limb, perf) => {
  pressed.add(limb);
  kit.press(limb, true);
  if (state !== 'playing') return;
  const beat = playedBeat(sound.heardAt(perf));
  if ($('own').checked) sound.drum(mapping[limb], sound.now);
  const early = beat < -.5; // frappes libres pendant le décompte
  if (early) return;
  const { verdict, offset } = scoring.hit(limb, beat, clock.bpm);
  show(limb, verdict, offset);
}, limb => {
  pressed.delete(limb);
  kit.press(limb, false);
});

function showResults() {
  const s = scoring.stats;
  const ms = v => v === null ? '—' : `${v} ms`;
  const bias = s.bias === null || Math.abs(s.bias) < 10 ? 'centré' : s.bias < 0 ? `${-s.bias} ms en avance` : `${s.bias} ms en retard`;
  const rows = [['Frappes correctes', s.correct], ['dont parfaites', s.perfect], ['dont en avance', s.early],
    ['dont en retard', s.late], ['Frappes manquées', s.missed], ['Frappes incorrectes', s.wrong],
    ['Précision moyenne (écart)', ms(s.precision)], ['Tendance', bias]];
  const limbs = LIMBS.map(l => {
    const total = chart.events.filter(e => e.limb === l.id).length;
    const ok = scoring.hits.filter(h => h.limb === l.id).length;
    return `<tr><th style="color:${l.color}">${l.name}</th><td>${ok} / ${total}</td></tr>`;
  }).join('');
  $('results').innerHTML = `<h2>${s.score}</h2><div>points — ${s.percent} % de réussite</div>
    <table>${rows.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table>
    <table>${limbs}</table><button id="again">↺ Recommencer</button><button id="close">Fermer</button>`;
  $('again').addEventListener('click', restart);
  $('close').addEventListener('click', stop);
  $('results').hidden = false;
}

// --- Réglage des touches et calibrage ---
function drawKeys() {
  $('keyList').replaceChildren(...LIMBS.map(limb => {
    const label = document.createElement('label'), button = document.createElement('button');
    button.id = 'key-' + limb.id;
    button.textContent = waitingFor === limb.id ? 'Appuie…' : keys.map[limb.id].label;
    button.addEventListener('click', () => { pause(); waitingFor = limb.id; drawKeys(); $(button.id).focus(); });
    label.append(limb.name, button);
    return label;
  }));
}
window.addEventListener('keydown', e => {
  if (!waitingFor) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.code !== 'Escape' && !keys.assign(waitingFor, e)) return;
  waitingFor = null;
  drawKeys();
}, true);
$('keyReset').addEventListener('click', () => { waitingFor = null; keys.reset(); drawKeys(); });
$('keyPanel').addEventListener('toggle', () => { if (!$('keyPanel').open && waitingFor) { waitingFor = null; drawKeys(); } });

function setOffset(value) {
  offsetMs = Math.max(-250, Math.min(250, Math.round(value) || 0));
  $('offset').value = offsetMs;
  $('offsetOut').textContent = `${offsetMs} ms`;
  try { localStorage.setItem('offset', offsetMs); } catch {}
}
$('offset').addEventListener('input', e => setOffset(+e.target.value));
$('calibrate').addEventListener('click', async () => {
  if (calibrating) return;
  stop();
  calibrating = true;
  $('keyPanel').open = false;
  document.activeElement?.blur?.();
  await sound.unlock();
  if (!calibrating) return;
  cancelCalibration = calibrate(sound, text => message = text, result => {
    calibrating = false;
    cancelCalibration = null;
    if (result !== null) setOffset(result);
    message = result === null ? 'Calibrage annulé ou trop peu de frappes.' : `Décalage mesuré : ${offsetMs} ms`;
  });
});
let saved = 0;
try { saved = +localStorage.getItem('offset'); } catch {}
setOffset(saved);
drawKeys();

function frame() {
  // L'image correspond à ce qu'on entend (retard de sortie compensé).
  const beat = state === 'playing' ? clock.beatAt(sound.heardAt()) : clock.anchorBeat;
  if (state === 'playing') {
    while (visualIndex < chart.events.length && chart.events[visualIndex].beat <= beat)
      kit.hit(chart.events[visualIndex++].limb);
    if (keysMode()) for (const e of scoring.expire(beat - offsetMs / 1000 * clock.bpm / 60, clock.bpm)) show(e.limb, 'miss');
    if (beat >= chart.length + .5) {
      state = 'finished';
      sound.cancel();
      if (keysMode()) showResults();
    }
  }
  renderer.draw(chart, state === 'stopped' ? -1 : beat, // aperçu à l’arrêt
    keysMode() ? { results: scoring.results, flashes, labels: keys.labels, pressed } : {});
  const s = scoring.stats;
  if ($('score').textContent !== String(s.score)) $('score').textContent = s.score;
  if ($('percent').textContent !== `${s.percent} %`) $('percent').textContent = `${s.percent} %`;
  let text = '';
  if (state === 'playing' && beat < 0) text = String(Math.min(COUNT_IN, Math.ceil(-beat)));
  else if (state === 'paused') text = 'Pause';
  else if (state === 'finished' && !keysMode()) text = 'Exercice terminé';
  else if (state === 'stopped') text = message;
  if (text !== lastText) {
    $('overlay').textContent = lastText = text;
    $('overlay').classList.toggle('small', text.includes('\n'));
  }
  const done = Math.min(Math.max(beat, 0), chart.length);
  $('time').textContent = `${fmt(done * 60 / clock.bpm)} / ${fmt(chart.length * 60 / clock.bpm)}`;
  requestAnimationFrame(frame);
}

// --- Contrôles ---
function setBpm(value) {
  $('bpm').min = Math.min(40, value);
  $('bpm').max = Math.max(200, value);
  clock.setBpm(value, sound.now);
  $('bpm').value = value;
  $('bpmOut').textContent = value;
  resync();
}
function load(index) {
  chart = index === 'midi' ? imported.chart : EXERCISES[index];
  $('tracks').hidden = index !== 'midi';
  useMapping(index === 'midi' ? imported.pieces : userMapping);
  scoring = new Scoring(chart.events);
  stop();
  setBpm(chart.bpm);
}
EXERCISES.forEach((ex, i) => $('exercise').add(new Option(ex.name, i)));
$('exercise').addEventListener('change', e => load(e.target.value === 'midi' ? 'midi' : +e.target.value));
// --- Import MIDI ---
let imported = null, pending = null;
const fmtBpm = p => `${p.bpm} BPM${p.variableTempo ? ' (variable)' : ''}`;

function openDialog(source) {
  stop();
  pending = { ...source, assignment: [...source.assignment] };
  const { parsed } = pending;
  $('fileInfo').replaceChildren(...[
    ['Fichier', pending.fileName], ['Pistes', `${parsed.tracks.length}${parsed.split ? ' (séparées par instrument)' : ''}`],
    ['Tempo initial', fmtBpm(parsed)], ['Durée', fmt(parsed.duration)],
  ].flatMap(([key, value]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = key; dd.textContent = value;
    return [dt, dd];
  }));
  $('trackList').replaceChildren(...parsed.tracks.map((track, i) => {
    const label = document.createElement('label'), name = document.createElement('span'), select = document.createElement('select');
    name.textContent = `${track.name} (${track.notes.length} notes)`;
    select.add(new Option('Ignorer', ''));
    for (const limb of LIMBS) select.add(new Option(limb.name, limb.id));
    select.value = pending.assignment[i] || '';
    select.addEventListener('change', () => {
      const value = select.value || null;
      const other = value ? pending.assignment.indexOf(value) : -1;
      if (other >= 0 && other !== i) { // les deux pistes échangent
        pending.assignment[other] = pending.assignment[i];
        $('trackList').querySelectorAll('select')[other].value = pending.assignment[other] || '';
      }
      pending.assignment[i] = value;
      $('importError').textContent = '';
    });
    label.append(name, select);
    return label;
  }));
  $('importError').textContent = '';
  $('importDialog').showModal();
}

$('import').addEventListener('click', () => { pause(); $('file').click(); });
$('file').addEventListener('change', async () => {
  const file = $('file').files[0];
  $('file').value = ''; // permet de rechoisir le même fichier
  if (!file) return;
  try {
    if (file.size > 2e6) throw new Error('Fichier trop volumineux (2 Mo maximum).');
    const parsed = parseMidi(new window.Midi(await file.arrayBuffer()));
    openDialog({ fileName: file.name, parsed, assignment: suggest(parsed.tracks) });
  } catch (error) {
    stop();
    message = `Import impossible.\n${error.message || 'Fichier MIDI illisible.'}`;
  }
});
$('tracks').addEventListener('click', () => openDialog(imported));
$('cancelImport').addEventListener('click', () => $('importDialog').close());
$('confirmImport').addEventListener('click', () => {
  if (!pending.assignment.some(Boolean)) { $('importError').textContent = 'Associe au moins une piste à un membre.'; return; }
  const pieces = { ...userMapping };
  pending.assignment.forEach((limb, i) => {
    if (limb) pieces[limb] = pieceFor(pending.parsed.tracks[i]) || pieces[limb];
  });
  imported = { ...pending, pieces, chart: toChart(pending.parsed, pending.assignment, pending.fileName) };
  let option = $('exercise').querySelector('[value=midi]');
  if (!option) $('exercise').add(option = new Option('', 'midi'));
  option.textContent = `Importé : ${imported.fileName}`;
  $('exercise').value = 'midi';
  $('importDialog').close();
  load('midi');
});

$('mode').addEventListener('change', () => {
  stop();
  $('hud').hidden = $('ownLabel').hidden = $('keyPanel').hidden = !keysMode();
  pressed.forEach(id => kit.press(id, false));
  pressed.clear();
  $('drums').checked = !keysMode(); // en mode touches, on s'entend jouer
});
$('mode').value = 'free';
$('bpm').addEventListener('input', e => setBpm(+e.target.value));
$('volume').addEventListener('input', e => sound.setVolume(e.target.value / 100));
for (const [id, action] of Object.entries({ play, pause, stop, restart })) $(id).addEventListener('click', action);
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || e.target.closest('button,select,input,summary')) return;
  e.preventDefault();
  state === 'playing' ? pause() : play();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

$('exercise').selectedIndex = 0;
load(0);
frame();
