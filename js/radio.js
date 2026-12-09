// Ondes Pirates — récepteur SDR : cascade, décodeurs, audio

const MORSE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '=': '-...-',
};
// suite d'unités : 1 = porteuse, 0 = silence
function morseTimeline(text) {
  const out = [];
  text.split(' ').forEach((w, wi) => {
    if (wi) out.push(0, 0, 0, 0);
    [...w].forEach((ch, ci) => {
      if (ci) out.push(0, 0);
      [...(MORSE[ch] || '')].forEach((s, si) => {
        if (si) out.push(0);
        out.push(...(s === '.' ? [1] : [1, 1, 1]));
      });
    });
  });
  out.push(...Array(14).fill(0));
  return out;
}

let CW_TEXT = '', CW_TL = [0], PAINT = null;
const R = { f: 98.7, mode: 'WFM', paused: false, row: 0, sig: null, ac: null };

function makePaint(text) {
  const c = document.createElement('canvas'); c.width = 300; c.height = 30;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 300, 30);
  x.fillStyle = '#fff'; x.font = 'bold 22px monospace'; x.textBaseline = 'middle';
  x.fillText(text, 4, 15);
  const d = x.getImageData(0, 0, 300, 30).data;
  const rows = [];
  for (let y = 29; y >= 0; y--) { // la ligne du bas sort en premier : le texte apparaît à l'endroit
    const r = []; for (let i = 0; i < 300; i++) r.push(d[(y * 300 + i) * 4] > 128 ? 1 : 0);
    for (let k = 0; k < 3; k++) rows.push(r);
  }
  for (let k = 0; k < 90; k++) rows.push(null);
  return rows;
}

// ----- signaux présents sur les bandes -----
const SIGNALS = [
  {
    f: 98.7, tol: 0.06, name: 'Kervan FM', modes: ['WFM'], level: 9,
    row(t, add) { for (let i = -70; i <= 70; i++) add(i, 0.35 + 0.4 * Math.random() * (1 - Math.abs(i) / 80)); add(-75, 0.6); add(75, 0.6); },
    decode() {
      const rows = D.rds.map((g, i) => `${String(i).padStart(3, '0')}  ${g}`).join('\n');
      return `<h4>Décodeur RDS</h4>
      <p>PS : <span class="lcd">KERVANFM</span> &nbsp; PI : <code>F2A7</code> &nbsp; PTY : 5 (Éducation)</p>
      <p>Radiotexte : <span class="lcd" style="font-size:14px;letter-spacing:1px">Kervan FM 98.7 - la radio de la presqu'ile - nuit musicale</span></p>
      <p class="mute small">Le poste n'affiche que le radiotexte A (bit A/B = 0). Les groupes bruts sont ci-dessous (blocs A B C D en hexadécimal).</p>
      <details><summary>Groupes RDS bruts (${D.rds.length})</summary><pre>N°   A    B    C    D\n${rows}</pre></details>`;
    },
  },
  {
    f: 144.05, tol: 0.004, name: 'Balise CW', modes: ['CW', 'USB'], level: 6,
    row(t, add) { if (CW_TL[Math.floor(t / 3) % CW_TL.length]) { add(0, 1); add(1, 0.9); add(-1, 0.9); } },
    decode() {
      return `<h4>Décodeur CW</h4><p>Porteuse manipulée détectée vers 700 Hz, environ 12 mots/minute.</p>
      <p class="mute">Décodage automatique impossible : rapport signal/bruit trop faible. Il va falloir lire la cascade (bouton Pause) ou écouter.</p>`;
    },
    audio() { playMorse(CW_TEXT); },
  },
  {
    f: 144.8, tol: 0.006, name: 'APRS', modes: ['NFM'], level: 7,
    row(t, add) { if (t % 90 < 8) for (let i = -10; i <= 10; i++) add(i, 0.8); },
    decode() {
      const log = [
        'F4KRV-10>APDW16,WIDE2-1:!4827.30N/00427.30W#PHG2360 Relais club Kervan',
        'F0PIR-9>APRS,WIDE1-1:!4819.12N/00415.80W>090/012 en route',
        'F0PIR-9>APRS,WIDE1-1::F0PIR-9  :PARM.C1,C2,C3,C4,C5',
        'F0PIR-9>APRS,WIDE1-1::F0PIR-9  :UNIT.ascii,ascii,ascii,ascii,ascii',
        `F0PIR-9>APRS,WIDE1-1:${D.aprsTele[0]}`,
        'F5GBA-7>APK102,WIDE1-1:=4812.30N/00430.60W-QRV 145.500',
        `F0PIR-9>APRS,WIDE1-1:${D.aprsTele[1]}`,
        'F0PIR-9>APRS,WIDE1-1:!4818.75N/00417.90W>270/004',
        `F0PIR-9>APRS,WIDE1-1:${D.aprsTele[2]}`,
        'F1MZN>APRS,WIDE2-2:>Gonio 5250 kHz en cours, rdv 3h30',
        `F0PIR-9>APRS,WIDE1-1:${D.aprsTele[3]}`,
      ];
      return `<h4>Décodeur AX.25 / APRS 1200 bauds</h4><pre>${log.map(esc).join('\n')}</pre>`;
    },
  },
  {
    f: 433.92, tol: 0.03, name: 'Télécommande OOK', modes: ['AM'], level: 8,
    row(t, add) { const p = t % 120; if (p < 40 && (p % 4) < 2) for (let i = -3; i <= 3; i++) add(i, 1); },
    decode() {
      const pairs = []; for (let i = 0; i < D.pulses.length; i += 2) pairs.push(`${String(D.pulses[i]).padStart(5)} ${String(D.pulses[i + 1]).padStart(6)}`);
      return `<h4>rtl_433 — analyse des impulsions</h4>
      <p>Modulation OOK, codage par largeur d'impulsion (PWM). Protocole : <b>inconnu</b>. Le même paquet est répété 8 fois.</p>
      <pre>  haut    bas   (µs)\n${pairs.join('\n')}</pre>`;
    },
  },
  {
    f: 446.00625, tol: 0.004, name: 'PMR446 canal 1', modes: ['NFM'], level: 8,
    row(t, add) { const p = t % 150; if (p < 100 && (p % 8) < 5) for (let i = -6; i <= 6; i++) add(i, 0.9); },
    decode() {
      const rows = D.tones.map((p, i) => `<tr><td>${i + 1}</td><td>${p[0]} Hz</td><td>${p[1]} Hz</td><td>?</td></tr>`).join('');
      return `<h4>Analyseur de tonalités (Goertzel)</h4>
      <p>Quelqu'un compose un numéro dans son talkie, juste avant de parler. Pics détectés, une ligne par tonalité :</p>
      <table class="t"><tr><th>#</th><th>Pic bas</th><th>Pic haut</th><th>Touche</th></tr>${rows}</table>`;
    },
    audio() { playTones(D.tones); },
  },
  {
    f: 1090, tol: 1.2, name: 'ADS-B', modes: ['WFM', 'NFM', 'AM', 'USB', 'LSB', 'CW'], level: 7,
    row(t, add) { if (Math.random() < 0.08) { const o = -20 + Math.floor(Math.random() * 40); for (let i = -25; i <= 25; i++) add(i + o / 5, 0.9); } },
    decode() {
      const rows = D.adsb.map(a => `<tr><td>${a.icao}</td><td>${a.cs ? esc(a.cs) : '<span class="mute">?</span>'}</td><td>${esc(a.raw)}</td></tr>`).join('');
      return `<h4>dump1090 — Mode S étendu</h4>
      <p class="mute small">Une trame d'identification (DF17, type 4) n'a été reçue qu'une fois : le décodeur l'affiche brute sans l'interpréter.</p>
      <table class="t"><tr><th>ICAO</th><th>Indicatif</th><th>Trame brute</th></tr>${rows}</table>`;
    },
  },
  {
    f: 14.23, tol: 0.003, name: 'Bande des 20 m', modes: ['USB', 'LSB'], level: 6, span: 0.024,
    row(t, add) {
      const r = PAINT && PAINT[t % PAINT.length]; if (!r) return;
      const mirror = R.mode !== 'LSB';
      for (let i = 0; i < 300; i++) if (r[i]) add((mirror ? 299 - i : i) - 150, 1);
    },
    decode() { return `<h4>Démodulateur ${R.mode}</h4><p class="mute">Aucun signal vocal ni numérique reconnu. Juste… quelque chose de bizarre sur la cascade.</p>`; },
  },
  {
    f: 5.25, tol: 0.002, name: 'Station de nombres', modes: ['USB', 'AM'], level: 5, span: 0.024,
    row(t, add) { const on = (Math.floor(t / 12) % 5) !== 4; if (on) for (let i = -2; i <= 40; i++) add(i, 0.25 + Math.random() * 0.6); add(-3, 0.9); },
    decode() {
      const g = D.numbers.join('   ');
      return `<h4>Transcription (voix de synthèse féminine)</h4>
      <pre>Ondine. Ondine. Ondine.
Deux, zéro. Deux, zéro.
Groupes :
${g}
Je répète :
${g}
Fin. Fin. Fin.</pre><p class="mute small">« 2 0 » au début : le message compte vingt chiffres. Ondine émet toutes les nuits à 3 h 30.</p>`;
    },
    audio() { speakNumbers(); },
  },
];

function bandSpan(f) { return f < 30 ? 0.024 : (f > 1000 ? 4 : 0.2); }
function findSignal(f) { return SIGNALS.find(s => Math.abs(s.f - f) <= Math.max(s.tol, bandSpan(f) / 2)); }

// ----- cascade -----
let cv, cx, img;
function addFactory(arr, center) {
  return (off, v) => { const i = Math.round(center + off); if (i >= 0 && i < arr.length) arr[i] = Math.min(1.2, arr[i] + v); };
}
function color(v) {
  v = Math.max(0, Math.min(1, v));
  const r = v < 0.5 ? 0 : (v - 0.5) * 2 * 255, g = v < 0.25 ? v * 4 * 120 : 120 + (v - 0.25) * 180, b = v < 0.5 ? 60 + v * 200 : 160 - (v - 0.5) * 320;
  return [r | 0, Math.min(255, g) | 0, Math.max(0, b) | 0];
}
function tick() {
  if (!R.paused && cx) {
    const W = cv.width;
    cx.drawImage(cv, 0, 0, W, cv.height - 1, 0, 1, W, cv.height - 1);
    const arr = new Float32Array(W); for (let i = 0; i < W; i++) arr[i] = Math.random() * 0.18;
    const span = bandSpan(R.f);
    SIGNALS.forEach(s => {
      const d = (s.f - R.f) / span; if (Math.abs(d) > 0.6) return;
      s.row(R.row, addFactory(arr, W / 2 + d * W));
    });
    const line = cx.createImageData(W, 1);
    for (let i = 0; i < W; i++) { const [r, g, b] = color(arr[i]); line.data.set([r, g, b, 255], i * 4); }
    cx.putImageData(line, 0, 0);
    R.row++;
  }
  setTimeout(tick, 40);
}

function tune() {
  const f = parseFloat($('#freq').value.replace(',', '.'));
  if (!isFinite(f) || f < 0.5 || f > 1766) { toast('Fréquence hors de la plage du récepteur (0,5 – 1766 MHz)'); return; }
  if (f !== R.f && cx) { cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height); }
  R.f = f; R.mode = $('#mode').value;
  const span = bandSpan(f);
  $('#axl').textContent = (f - span / 2).toFixed(span < 0.1 ? 3 : 2) + ' MHz';
  $('#axc').textContent = f.toFixed(f < 30 ? 3 : 4) + ' MHz';
  $('#axr').textContent = (f + span / 2).toFixed(span < 0.1 ? 3 : 2) + ' MHz';
  const s = Math.abs(f - 1090) <= 1.2 ? SIGNALS.find(x => x.f === 1090) : SIGNALS.find(x => Math.abs(x.f - f) <= x.tol);
  R.sig = s || null;
  $('#sbar').style.width = (s ? s.level * 10 : 8) + '%';
  $('#slabel').textContent = s ? 'S' + s.level : 'S1';
  const dec = $('#decoder');
  if (!s) {
    const near = findSignal(f);
    dec.innerHTML = near
      ? `<p>Un signal est visible sur la cascade, mais tu n'es pas exactement dessus. Affine la fréquence.</p>`
      : `<p class="mute">Que du bruit sur ${f} MHz.</p>`;
    return;
  }
  if (!s.modes.includes(R.mode)) {
    dec.innerHTML = `<p>Signal fort (${esc(s.name)}), mais la démodulation <b>${R.mode}</b> ne donne rien d'intelligible. Essaie un autre mode.</p>`;
    return;
  }
  dec.innerHTML = s.decode();
}

// ----- audio -----
function ac() { if (!R.ac) R.ac = new (window.AudioContext || window.webkitAudioContext)(); return R.ac; }
function beep(ctx, f, t0, dur, vol = 0.15, f2) {
  [f, f2].filter(Boolean).forEach(fr => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = fr; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
    g.gain.setValueAtTime(vol, t0 + dur - 0.005); g.gain.linearRampToValueAtTime(0, t0 + dur);
    o.start(t0); o.stop(t0 + dur + 0.01);
  });
}
function playMorse(text) {
  const ctx = ac(); const u = 0.1; let t = ctx.currentTime + 0.1;
  const tl = morseTimeline(text);
  let i = 0;
  while (i < tl.length) {
    if (tl[i]) { let n = 0; while (tl[i + n]) n++; beep(ctx, 700, t, n * u); t += n * u; i += n; }
    else { t += u; i++; }
  }
}
function playTones(tones) {
  const ctx = ac(); let t = ctx.currentTime + 0.1;
  tones.forEach(p => { beep(ctx, p[0], t, 0.12, 0.1, p[1]); t += 0.22; });
}
function speakNumbers() {
  if (!('speechSynthesis' in window)) { toast('Synthèse vocale indisponible : lis la transcription.'); return; }
  speechSynthesis.cancel();
  const digits = D.numbers.join(' ').split('').map(c => c === ' ' ? '.' : c).join(' ');
  const u = new SpeechSynthesisUtterance(`Ondine. Ondine. Ondine. Deux, zéro. ${digits}. Fin.`);
  u.lang = 'fr-FR'; u.rate = 0.8; u.pitch = 1.3;
  speechSynthesis.speak(u);
}
function playNoise() {
  const ctx = ac(); const n = ctx.sampleRate * 1.2; const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.08;
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start();
}

async function startRadio() {
  if (cv) return;
  CW_TEXT = await unseal(D.cw, 'onde');
  CW_TL = morseTimeline(CW_TEXT);
  PAINT = makePaint(await unseal(D.paint, 'onde'));
  cv = $('#waterfall'); cx = cv.getContext('2d');
  cx.fillStyle = '#000'; cx.fillRect(0, 0, cv.width, cv.height);
  $('#tune').onclick = tune;
  $('#freq').onkeydown = e => { if (e.key === 'Enter') tune(); };
  $('#mode').onchange = tune;
  $('#listen').onclick = () => {
    if (R.sig && R.sig.audio && R.sig.modes.includes(R.mode)) R.sig.audio(); else playNoise();
  };
  cv.onclick = () => { R.paused = !R.paused; toast(R.paused ? 'Cascade en pause (clique pour reprendre)' : 'Cascade relancée'); };
  cv.title = 'Clique pour mettre la cascade en pause';
  tune(); tick();
}
