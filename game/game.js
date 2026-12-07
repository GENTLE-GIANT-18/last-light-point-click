// The Last Light — a point-and-click lighthouse mystery.
// Original game, plain static files, no network, no libraries.
// Click a glowing spot to look / talk. Click an inventory item, then a spot, to use it.
// Goal: oil the lamp, polish the lens, light it, pull the lever — before the ship
// reaches the rocks. Maren's hints change as you make progress.

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---------------------------------------------------------------- state
const ITEMS = {
  matches:   { ico: '🔥', name: 'Matches' },
  journal:   { ico: '📖', name: 'Journal' },
  'oil-can': { ico: '🛢️', name: 'Oil can' },
  'brass-key': { ico: '🗝️', name: 'Brass key' },
  'lens-cloth': { ico: '🧽', name: 'Lens cloth' },
};

const freshState = () => ({
  scene: 'cottage',
  inv: ['matches', 'journal'],
  selected: null,
  clicks: 0,
  startedAt: Date.now(),
  ship: 100,
  talked: 0,
  journalRead: false,
  drawerOpen: false,
  hasOil: false,
  doorUnlocked: false,
  lampOiled: false,
  lensClean: false,
  lampLit: false,
  beamOn: false,
  won: false,
  sound: true,
});
let S = freshState();

function elapsed() { return Math.floor((Date.now() - S.startedAt) / 1000); }
function fmtTime(s) { return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
function score() {
  if (!S.won) return 0;
  let n = 10000 - S.clicks * 25 - elapsed() * 5;
  if (S.lensClean) n += 500;
  if (S.ship > 50) n += 1000;
  return Math.max(100, n);
}

// ---------------------------------------------------------------- sound (synthesized, no files)
let actx = null;
function tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t); o.stop(t + dur);
  } catch (_) { /* audio is decoration; never break the game */ }
}
const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.06),
  take: () => { tone(523, 0.09, 'sine', 0.08); tone(784, 0.12, 'sine', 0.08, 0.08); },
  unlock: () => { tone(392, 0.1, 'square', 0.05); tone(587, 0.14, 'square', 0.05, 0.1); },
  error: () => tone(160, 0.18, 'sawtooth', 0.05),
  light: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'sine', 0.08, i * 0.09)); },
  win: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, i * 0.13)); },
};

// ---------------------------------------------------------------- dialogue + inventory
function say(speaker, line) {
  $('#speaker').textContent = speaker;
  $('#line').textContent = line;
}
function narrate(line) { say('—', line); }

function renderInv() {
  const box = $('#inventory');
  box.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const slot = document.createElement('div');
    const id = S.inv[i];
    if (id) {
      slot.className = 'invSlot invItem' + (S.selected === id ? ' selected' : '');
      slot.innerHTML = `<span class="ico">${ITEMS[id].ico}</span>${ITEMS[id].name}`;
      slot.title = `Use ${ITEMS[id].name}: click it, then click a spot`;
      slot.onclick = () => {
        sfx.click();
        S.selected = S.selected === id ? null : id;
        renderInv();
        if (S.selected) narrate(`Holding the ${ITEMS[id].name.toLowerCase()}. Click a glowing spot to use it there.`);
      };
    } else {
      slot.className = 'invSlot';
      slot.textContent = '·';
    }
    box.appendChild(slot);
  }
  $('#clickCount').textContent = S.clicks;
  $('#timeCount').textContent = fmtTime(elapsed());
  $('#shipDist').textContent = S.ship;
}

function take(id, line) {
  if (S.inv.includes(id)) return false;
  S.inv.push(id);
  sfx.take();
  renderInv();
  if (line) narrate(line);
  return true;
}

function setScene(name) {
  S.scene = name;
  $('#scene-cottage').classList.toggle('hidden', name !== 'cottage');
  $('#scene-lantern').classList.toggle('hidden', name !== 'lantern');
}

// Maren's hints follow the player's progress — the dialogue line is guidance, not decoration.
function marenLine() {
  if (S.beamOn) return 'There she burns! You did it, child — you did it!';
  if (S.lampLit) return 'She burns! Now pull the big lever by the wall and swing her out to sea!';
  if (S.doorUnlocked && S.lampOiled) return 'The lamp is oiled. Strike a match, child — but polish that lens first if you want the beam to reach.';
  if (S.doorUnlocked) return 'Up the stairs, child. The lamp wants oil, and the lens wants a polish.';
  if (S.drawerOpen) return 'The brass key opens the lantern room. Oil is on the shelf — take it before you go up.';
  if (S.journalRead) return 'The drawer code is the year the lamp was first lit. It is written in my journal, if your eyes are sharper than mine.';
  if (S.talked === 0) return 'The lamp is dark, the oil is on the shelf, and the key is in my desk drawer. The drawer keeps its own counsel — my journal knows the code.';
  return 'Read the journal, child. Everything I know is written in it, because my memory leaks like the roof.';
}

// ---------------------------------------------------------------- hotspots
function markUsed(h) {
  const el = document.querySelector(`.hotspot[data-h="${h}"]`);
  if (el) el.classList.add('used');
}
function hideSpot(h) {
  const el = document.querySelector(`.hotspot[data-h="${h}"]`);
  if (el) el.classList.add('hidden-spot');
}

const HOTSPOTS = {
  // ---- cottage ----
  oil() {
    if (S.hasOil) { narrate('The shelf is empty now — the oil can is in your pack.'); return; }
    S.hasOil = true;
    take('oil-can', 'You take the oil can. Heavy, full, and smelling faintly of kerosene.');
    hideSpot('oil');
  },
  window() {
    narrate(S.ship > 60
      ? 'Through the rain you can just make out the ship, still far out — but the storm is pushing her toward the rocks.'
      : 'The ship is close now. Her lanterns swing in the rain. She cannot see the shore without our light.');
  },
  journal() {
    S.journalRead = true;
    $('#journalModal').classList.remove('hidden');
    sfx.click();
    say('Maren', 'Ah, my journal. The year the lamp was first lit is in there — and so is the drawer code.');
  },
  drawer() {
    if (S.drawerOpen) { narrate('The drawer stands open, empty but for dust and the smell of old paper.'); return; }
    $('#codeModal').classList.remove('hidden');
    $('#codeInput').value = '';
    $('#codeMsg').textContent = '';
    setTimeout(() => $('#codeInput').focus(), 50);
    sfx.click();
  },
  fire() {
    narrate('The fire pops and sighs. It is the only warm thing in the cottage tonight — and it cannot light the lamp for you.');
  },
  maren() {
    S.talked++;
    sfx.click();
    say('Maren', marenLine());
  },
  door() {
    if (S.doorUnlocked) { setScene('lantern'); sfx.click(); narrate('Up the iron stairs, into the lantern room. The great lamp waits, dark and patient.'); return; }
    if (S.selected === 'brass-key') {
      S.doorUnlocked = true;
      S.selected = null;
      sfx.unlock();
      renderInv();
      say('Maren', 'That’s it — the key turns! Up you go, child, and mind the last step, it bites.');
      markUsed('door');
      setScene('lantern');
      return;
    }
    sfx.error();
    narrate('Locked fast. The lantern room key is brass, and Maren keeps it in her desk drawer.');
  },
  // ---- lantern room ----
  lamp() {
    if (S.lampLit) { narrate('The lamp burns bright and steady. Now the lever — swing the beam out to sea!'); return; }
    if (S.selected === 'oil-can' && !S.lampOiled) {
      S.lampOiled = true;
      sfx.take();
      narrate('You pour the oil in, slow and steady. The wick drinks it up. Now she needs a flame.');
      return;
    }
    if (S.selected === 'matches' && S.lampOiled) {
      S.lampLit = true;
      $('#lampFlame').style.opacity = 1;
      $('#lampHalo').style.opacity = 0.85;
      sfx.light();
      say('Maren', 'She burns! Oh, she burns! Now pull the lever and turn her toward the sea!');
      return;
    }
    if (S.selected === 'matches') { sfx.error(); narrate('The match flares and dies. The lamp is dry as bone — it needs oil first.'); return; }
    if (S.selected === 'oil-can') { narrate('The lamp is already oiled. She is ready for a flame.'); return; }
    narrate(S.lampOiled
      ? 'The lamp is oiled and waiting. A match will wake her.'
      : 'The great lamp, cold and dark. Her tank is empty — she needs oil before anything else.');
  },
  lens() {
    if (S.selected === 'lens-cloth' && !S.lensClean) {
      S.lensClean = true;
      sfx.take();
      narrate('You polish the lens until it shines like a held star. The beam will throw twice as far now. (+500 bonus)');
      markUsed('lens');
      return;
    }
    narrate(S.lensClean
      ? 'The lens gleams. When the lamp burns, the whole sea will see it.'
      : 'The lens is smeared with salt and soot. A cloth would make it shine — the light would reach much further.');
  },
  filler() {
    if (S.lampOiled) { narrate('The filler cap is closed. The tank is full.'); return; }
    if (S.selected === 'oil-can') { HOTSPOTS.lamp(); return; }
    narrate('The oil filler — a brass cap on the side of the lamp. This is where the oil goes.');
  },
  lever() {
    if (!S.lampLit) { sfx.error(); narrate('The lever will not budge. Something tells you the lamp must be burning first.'); return; }
    if (S.beamOn) return;
    S.beamOn = true;
    $('#lampBeam').style.opacity = 1;
    $('#leverArm').setAttribute('x2', '1150');
    $('#leverArm').setAttribute('y2', '375');
    sfx.win();
    setTimeout(win, 1400);
    narrate('The lever groans — and the beam swings out across the black water!');
  },
  stairs() {
    setScene('cottage');
    sfx.click();
    narrate('Back down to the cottage. The fire is still popping, and Maren is still watching the door.');
  },
  panes() {
    narrate(S.ship > 60
      ? 'Beyond the glass, the storm sea heaves. Somewhere out there, the ship is feeling for the shore in the dark.'
      : 'The ship is close enough to see her sails now. Light the lamp, child — light it!');
  },
};

$$('.hotspot').forEach((el) => {
  el.addEventListener('click', () => {
    if (S.won) return;
    S.clicks++;
    renderInv();
    const fn = HOTSPOTS[el.dataset.h];
    if (fn) fn();
  });
});

// ---------------------------------------------------------------- modals
$$('[data-close]').forEach((b) => b.addEventListener('click', () => {
  $('#' + b.dataset.close).classList.add('hidden');
  sfx.click();
}));
$('#codeTry').addEventListener('click', tryCode);
$('#codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryCode(); });
function tryCode() {
  const v = $('#codeInput').value.trim();
  if (v === '1847') {
    S.drawerOpen = true;
    $('#codeModal').classList.add('hidden');
    take('brass-key');
    take('lens-cloth');
    sfx.unlock();
    say('Maren', 'There it is — the brass key, and the lens cloth beside it. Take the oil from the shelf, child, and go light my lamp.');
    markUsed('drawer');
  } else {
    sfx.error();
    $('#codeMsg').textContent = 'The lock clicks and holds. Not that year — think: the year the lamp was first lit.';
  }
}

// ---------------------------------------------------------------- top buttons
$('#soundBtn').addEventListener('click', () => {
  S.sound = !S.sound;
  $('#soundBtn').textContent = S.sound ? '🔊' : '🔇';
});
$('#helpBtn').addEventListener('click', () => $('#helpModal').classList.remove('hidden'));
$('#restartBtn').addEventListener('click', () => {
  const keepSound = S.sound;
  S = freshState();
  S.sound = keepSound;
  setScene('cottage');
  $$('.hotspot').forEach((el) => el.classList.remove('used', 'hidden-spot'));
  $('#lampFlame').style.opacity = 0;
  $('#lampHalo').style.opacity = 0;
  $('#lampBeam').style.opacity = 0;
  $('#leverArm').setAttribute('x2', '1120');
  $('#leverArm').setAttribute('y2', '340');
  $('#winModal').classList.add('hidden');
  renderInv();
  say('Maren', 'So the new apprentice finally came up the hill. The lamp\'s been dark an hour, child — and there\'s a ship out there in the storm.');
});
$('#againBtn').addEventListener('click', () => $('#restartBtn').click());

// ---------------------------------------------------------------- win + timer
function win() {
  S.won = true;
  const sc = score();
  const grade = sc >= 9500 ? '🏆 Keeper First Class — a flawless night’s work!'
    : sc >= 8000 ? '🥇 Fine keeping — the ship never stood a chance.'
    : sc >= 6000 ? '🥈 A steady light — Maren nods her approval.'
    : '🥉 The light is lit — and that is what matters.';
  $('#winStats').textContent = `Score ${sc.toLocaleString('en-US')} · ${S.clicks} clicks · ${fmtTime(elapsed())} · ship ${S.ship} leagues out${S.lensClean ? ' · lens polished (+500)' : ''}`;
  $('#winGrade').textContent = grade;
  $('#winModal').classList.remove('hidden');
  say('Maren', 'There she burns! You did it, child — you did it!');
}

setInterval(() => {
  if (S.won) return;
  $('#timeCount').textContent = fmtTime(elapsed());
  if (S.ship > 0 && elapsed() > 0 && elapsed() % 6 === 0) {
    // storm pushes the ship in, one league every ~6 seconds; never fails, only costs score
    if (S.ship > 0) S.ship = Math.max(0, S.ship - 1);
    $('#shipDist').textContent = S.ship;
  }
}, 1000);

// ---------------------------------------------------------------- staged states for real screenshots
// ?shot=cover | clue | lantern | win — deterministic states the play-test photographs.
function applyShot(q) {
  if (q === 'clue') {
    S.journalRead = true;
    $('#journalModal').classList.remove('hidden');
    say('Maren', 'Ah, my journal. The year the lamp was first lit is in there — and so is the drawer code.');
  } else if (q === 'lantern') {
    S.inv = ['matches', 'journal', 'oil-can', 'brass-key', 'lens-cloth'];
    S.hasOil = true; S.drawerOpen = true; S.doorUnlocked = true;
    setScene('lantern');
    say('Maren', 'Up the stairs, child. The lamp wants oil, and the lens wants a polish.');
  } else if (q === 'win') {
    S.inv = ['matches', 'journal', 'oil-can', 'brass-key', 'lens-cloth'];
    S.hasOil = true; S.drawerOpen = true; S.doorUnlocked = true;
    S.lampOiled = true; S.lensClean = true; S.lampLit = true; S.ship = 72; S.clicks = 14;
    setScene('lantern');
    $('#lampFlame').style.opacity = 1;
    $('#lampHalo').style.opacity = 0.85;
    $('#lampBeam').style.opacity = 1;
    win();
  }
  // cover: the plain opening state
  renderInv();
}

// ---------------------------------------------------------------- init
renderInv();
applyShot(new URLSearchParams(location.search).get('shot') || '');
window.__game = { get state() { return S; }, freshState, score };
window.__shotReady = true;
