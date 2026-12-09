// Ondes Pirates — carnet, terminal, messagerie, radiogoniométrie

/* ---------- Carnet de trafic ---------- */
const FILES = {
  'LISEZMOI.txt': `CARNET DE TRAFIC — F4KRV
Radio-club de Kervan — chasse à l'émetteur pirate F0PIR

Ce que l'on sait :
- F0PIR n'est pas un indicatif attribué. Quelqu'un l'utilise depuis trois
  semaines pour émettre sur plusieurs bandes, toujours la nuit.
- Il communique avec des complices : balise Morse, talkies, APRS, et une
  « station de nombres » sur les ondes courtes qui lit des groupes de chiffres.
- Le Centre de contrôle des émissions veut l'emplacement exact de l'émetteur.

Le récepteur SDR est branché sur la discone du toit et le long-fil HF.
Les fréquences repérées sont dans frequences.txt.
Le terminal sert à lire les captures et à émettre (licence classe A, on a le droit
de réémettre sur nos propres équipements… et sur ceux qu'on nous a prêtés).

Astuce : clique sur la cascade pour la mettre en pause.

Quand un drapeau passe en clair à la radio (Morse, voix…), on l'écrit
OP{MOTS_EN_MAJUSCULES_SEPARES_PAR_DES_TIRETS_BAS}.`,

  'frequences.txt': `FRÉQUENCES SURVEILLÉES (MHz)          MODE   REMARQUE
  98.700    Kervan FM                WFM    radio locale, F0PIR y glisse des choses ?
 144.050    balise                   CW     Morse en boucle, indicatif F0PIR
 144.800    APRS                     NFM    réseau de positions ; F0PIR-9 = sa voiture
 433.920    portail du hangar        AM     cale de Porz-Ru, capture faite hier soir
 446.00625  PMR446 canal 1           NFM    les complices ont des talkies
1090.000    ADS-B                    -      un petit avion tourne la nuit, bizarre
  14.230    bande des 20 m           USB    « truc dessiné » sur la cascade, à l'envers
   5.250    « Ondine »               USB    station de nombres, 3 h 30 chaque nuit`,

  'journal_ecoute.txt': `JOURNAL D'ÉCOUTE

09/12 23:10  98.7 — le poste de la voiture n'affiche que le texte habituel,
             mais le décodeur voit deux radiotextes qui alternent (A et B).
10/12 01:40  1090 — un avion fait des cercles au-dessus de la presqu'île. Son
             transpondeur envoie une identification que dump1090 ne décode pas.
             Pas de plan de vol à ce nom.
10/12 02:05  14.230 — des lettres apparaissent sur la cascade. Illisibles :
             on dirait un miroir. F5GBA dit que les pirates émettent souvent
             en LSB par erreur sur cette bande.
11/12 00:30  446 — avant chaque conversation, un des complices compose un numéro
             sur son talkie (tonalités DTMF). Sûrement sa messagerie.
11/12 22:15  433.92 — capture de la télécommande du hangar. Code fixe,
             pas de code tournant. Il suffirait de le réémettre (tx).
12/12 00:50  5.250 — Ondine lit des groupes de 5 chiffres. Masque jetable ?
             Sans la page du carnet, impossible à déchiffrer.`,

  'telecommande_KR12.txt': `TÉLÉCOMMANDE KR-12 (portails, garages) — notice technique

Fréquence : 433,92 MHz, modulation OOK
Trame : 24 bits de code, envoyés du bit de poids fort au bit de poids faible,
        suivis d'une impulsion de synchronisation.
Codage d'un bit (largeur d'impulsion) :
        impulsion haute LONGUE (~1 ms) puis basse courte  -> 1
        impulsion haute COURTE (~0,35 ms) puis basse longue -> 0
Le code est fixe, réglé en usine. Il est imprimé au dos du boîtier en
hexadécimal (6 chiffres).

Réémission depuis la station : tx <fréquence en MHz> <code hexa>`,

  'releves_gonio.txt': `RELEVÉS DE RADIOGONIOMÉTRIE — Ondine, 5 250 kHz, nuit du 11 au 12/12
(antenne cadre, relèvements en degrés vrais, précision ±0,5°)

Station A — Phare de Lanvéoc-Nord (F4KRV)   48.4550 N  4.4550 W   ${D.gonio[0].brg}°
Station B — Mairie de Kerlouan-Sud (F5GBA)   48.2050 N  4.5100 W   ${D.gonio[1].brg}°
Station C — Relais du Menez (F1MZN)          48.4050 N  4.0450 W   ${D.gonio[2].brg}°

À reporter dans l'outil de radiogoniométrie. Le point de croisement donne
l'émetteur. Pour la console de F0PIR, il faut le convertir en locator
Maidenhead (6 caractères), le système de carrés des radioamateurs.`,

  'nuit_0347.sigmf-meta': JSON.stringify({
    global: {
      'core:datatype': 'ci16_le', 'core:sample_rate': 2400000, 'core:version': '1.0.0',
      'core:hw': 'SDR-RX + discone', 'core:author': 'F4KRV',
      'core:description': 'Capture IQ 446 MHz, nuit du 12/12, 03h47 — conversation des complices',
    },
    captures: [{ 'core:sample_start': 0, 'core:frequency': 446006250, 'core:datetime': '2026-12-12T02:47:00Z' }],
    annotations: [
      { 'core:sample_start': 1200000, 'core:sample_count': 480000, 'core:label': 'DTMF' },
      { 'core:sample_start': 2400000, 'core:sample_count': 9600000, 'core:label': 'voix', 'core:comment': 'inaudible, brouillé' },
      { 'core:sample_start': 14400000, 'core:sample_count': 120000, 'core:label': 'note', 'core:comment': D.sigmf },
    ],
  }, null, 2),
};

function initDocs() {
  const ul = $('#filelist');
  ul.innerHTML = Object.keys(FILES).map(n => `<li data-f="${esc(n)}">${esc(n)}</li>`).join('');
  ul.onclick = e => {
    const li = e.target.closest('li'); if (!li) return;
    ul.querySelectorAll('li').forEach(x => x.classList.toggle('sel', x === li));
    $('#fileview').textContent = FILES[li.dataset.f];
  };
}

/* ---------- Terminal ---------- */
const FS = {
  '~': ['carnet/', 'captures/'],
  'carnet': Object.keys(FILES).filter(n => !n.includes('sigmf')),
  'captures': ['nuit_0347.sigmf-meta', 'nuit_0347.sigmf-data'],
};
function out(s) { const o = $('#termout'); o.textContent += s + '\n'; o.scrollTop = o.scrollHeight; }
function readFile(p) {
  const name = p.replace(/^~\//, '').split('/').pop();
  if (name === 'nuit_0347.sigmf-data') return 'cat: nuit_0347.sigmf-data : fichier binaire IQ (48 Mo). Les informations utiles sont dans le .sigmf-meta.';
  return FILES[name] !== undefined ? FILES[name] : `cat: ${p} : fichier introuvable`;
}
async function run(cmd) {
  out('f4krv@shack:~$ ' + cmd);
  const [c, ...a] = cmd.trim().split(/\s+/);
  switch (c) {
    case undefined: case '': return;
    case 'help': return out(`Commandes :
  ls [dossier]            lister (dossiers : carnet, captures)
  cat <fichier>           afficher un fichier
  base64 -d <texte>       décoder du base64
  tx <MHz> <code hexa>    réémettre un code de télécommande OOK
  whoami, date, clear`);
    case 'ls': {
      const d = (a[0] || '~').replace(/\/$/, '').replace(/^~\//, '');
      return out(FS[d] ? FS[d].join('  ') : `ls: ${a[0]} : dossier introuvable`);
    }
    case 'cat': return out(a[0] ? readFile(a[0]) : 'usage : cat <fichier>');
    case 'base64':
      if (a[0] !== '-d' || !a[1]) return out('usage : base64 -d <texte>');
      try { return out(atob(a[1])); } catch { return out('base64 : entrée invalide'); }
    case 'whoami': return out('f4krv (licence radioamateur classe A)');
    case 'date': return out('sam. 13 déc. 2026, ' + $('#clock').textContent + ' CET');
    case 'clear': $('#termout').textContent = ''; return;
    case 'tx': {
      if (a.length < 2) return out('usage : tx <MHz> <code hexa>   ex. tx 433.92 1A2B3C');
      const f = parseFloat(a[0].replace(',', '.'));
      const code = a[1].replace(/^0x/i, '').toUpperCase();
      out(`Émission OOK sur ${f} MHz, code ${code}, 8 répétitions…`);
      if (Math.abs(f - 433.92) > 0.05) return out('… rien ne se passe. Aucun récepteur ne réagit sur cette fréquence.');
      if (!/^[0-9A-F]{6}$/.test(code)) return out('Le code doit faire 24 bits, soit 6 chiffres hexadécimaux.');
      if ((await hashHex(code)) !== D.gateHash) return out('… le portail du hangar ne bouge pas. Mauvais code.');
      const fl = await unseal(D.gateFlag, code);
      return out(`… CLAC. Le moteur du portail se met en route : le hangar de Porz-Ru s'ouvre.
À l'intérieur : un groupe électrogène, des bidons, et un carton marqué « F0PIR — antennes ».
Sur le carton, au feutre : ${fl}`);
    }
    default: return out(`${c} : commande introuvable (tape help)`);
  }
}
function initTerm() {
  const hist = []; let hi = 0;
  $('#termin').onkeydown = e => {
    if (e.key === 'Enter') { const v = e.target.value; hist.push(v); hi = hist.length; e.target.value = ''; run(v); }
    else if (e.key === 'ArrowUp' && hi > 0) { e.target.value = hist[--hi]; e.preventDefault(); }
    else if (e.key === 'ArrowDown' && hi < hist.length) { e.target.value = hist[++hi] || ''; }
  };
}

/* ---------- Messagerie ---------- */
function initVM() {
  const go = async () => {
    const num = $('#vmnum').value.replace(/\D/g, '');
    const pin = $('#vmpin').value.replace(/\D/g, '');
    const o = $('#vmout');
    if (num.length !== 10) { o.textContent = '« Le numéro composé est incomplet. Il comporte dix chiffres. »'; return; }
    if (num !== '0298461375') { o.textContent = '« Il n\'existe pas de messagerie à ce numéro. »'; return; }
    if ((await hashHex(num + ':' + pin)) !== D.pinHash) { o.textContent = '« Code secret erroné. »'; return; }
    o.textContent = await unseal(D.voicemail, num + ':' + pin);
  };
  $('#vmgo').onclick = go;
  $('#vmpin').onkeydown = e => { if (e.key === 'Enter') go(); };
}

/* ---------- Radiogoniométrie ---------- */
const MAP = { latMin: 48.14, latMax: 48.52, lonMin: -4.70, lonMax: -3.91 };
const COSL = Math.cos(48.3 * Math.PI / 180);
const COAST = [[48.52, -4.70], [48.52, -4.30], [48.47, -4.33], [48.44, -4.24], [48.47, -4.12], [48.52, -4.05], [48.52, -3.91],
  [48.14, -3.91], [48.14, -4.58], [48.22, -4.63], [48.30, -4.60], [48.36, -4.66], [48.42, -4.58], [48.47, -4.62], [48.50, -4.70]];
function px(lat, lon, c) {
  return [(lon - MAP.lonMin) / (MAP.lonMax - MAP.lonMin) * c.width, (MAP.latMax - lat) / (MAP.latMax - MAP.latMin) * c.height];
}
const lines = {};
function drawMap() {
  const c = $('#map'), x = c.getContext('2d');
  x.fillStyle = '#0c1a22'; x.fillRect(0, 0, c.width, c.height);
  // terre (géographie stylisée, fictive)
  x.beginPath(); COAST.forEach(([la, lo], i) => { const [a, b] = px(la, lo, c); i ? x.lineTo(a, b) : x.moveTo(a, b); });
  x.closePath(); x.fillStyle = '#1f2a17'; x.fill(); x.strokeStyle = '#3f5a2a'; x.stroke();
  x.fillStyle = '#4b6a35'; x.font = 'italic 13px system-ui';
  [['Presqu\'île de Kervan', 48.32, -4.48], ['Bois du Menez', 48.25, -4.15], ['Rade', 48.49, -4.22], ['Porz-Ru', 48.40, -4.35]]
    .forEach(([t, la, lo]) => { const [a, b] = px(la, lo, c); x.fillText(t, a, b); });
  // graticule
  x.strokeStyle = '#ffffff14'; x.fillStyle = '#8c9478'; x.font = '10px monospace';
  for (let la = 48.15; la < MAP.latMax; la += 0.05) { const [, y] = px(la, 0, c); x.beginPath(); x.moveTo(0, y); x.lineTo(c.width, y); x.stroke(); x.fillText(la.toFixed(2) + '°N', 3, y - 2); }
  for (let lo = -4.65; lo < MAP.lonMax; lo += 0.1) { const [a] = px(0, lo, c); x.beginPath(); x.moveTo(a, 0); x.lineTo(a, c.height); x.stroke(); x.fillText(Math.abs(lo).toFixed(2) + '°W', a + 2, c.height - 4); }
  // droites de relèvement
  D.gonio.forEach((s, i) => {
    const b = lines[i]; if (b === undefined) return;
    const r = b * Math.PI / 180, d = 0.6;
    const [a1, b1] = px(s.lat, s.lon, c), [a2, b2] = px(s.lat + d * Math.cos(r), s.lon + d * Math.sin(r) / COSL, c);
    x.strokeStyle = ['#ffb000', '#7cff6b', '#4fc3ff'][i]; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(a1, b1); x.lineTo(a2, b2); x.stroke(); x.lineWidth = 1;
  });
  // stations
  D.gonio.forEach((s, i) => {
    const [a, b] = px(s.lat, s.lon, c);
    x.fillStyle = ['#ffb000', '#7cff6b', '#4fc3ff'][i];
    x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill();
    x.font = 'bold 12px system-ui'; x.fillText('ABC'[i], a + 8, b + 4);
  });
}
function dms(v, p, n) {
  const s = v < 0 ? n : p; v = Math.abs(v);
  const d = Math.floor(v), m = (v - d) * 60;
  return `${d}°${m.toFixed(2).padStart(5, '0')}' ${s}`;
}
function initGonio() {
  $('#gonioform').innerHTML = D.gonio.map((s, i) =>
    `<div class="st"><b style="color:${['#ffb000', '#7cff6b', '#4fc3ff'][i]}">${esc(s.name)}</b><span>${s.lat.toFixed(4)} N · ${Math.abs(s.lon).toFixed(4)} W</span>
     <input data-i="${i}" placeholder="relèvement en degrés" spellcheck="false"></div>`).join('');
  $('#draw').onclick = () => {
    document.querySelectorAll('#gonioform input').forEach(inp => {
      const v = parseFloat(inp.value.replace(',', '.'));
      if (isFinite(v)) lines[inp.dataset.i] = v; else delete lines[inp.dataset.i];
    });
    drawMap();
  };
  const c = $('#map');
  c.onmousemove = e => {
    const r = c.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const lat = MAP.latMax - fy * (MAP.latMax - MAP.latMin), lon = MAP.lonMin + fx * (MAP.lonMax - MAP.lonMin);
    $('#coords').textContent = `${lat.toFixed(4)}, ${lon.toFixed(4)}   (${dms(lat, 'N', 'S')}  ${dms(lon, 'E', 'W')})`;
  };
  const cut = async () => {
    const loc = $('#loc').value.trim().toUpperCase();
    const pw = $('#pass').value.trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ\s]/g, '');
    const o = $('#cutout');
    if (!/^[A-R]{2}[0-9]{2}[A-X]{2}$/.test(loc)) { o.textContent = 'Locator invalide : 2 lettres, 2 chiffres, 2 lettres.'; return; }
    const h = await hashHex(loc + ':' + pw);
    if (h !== D.finalHash) { o.textContent = 'Paquet envoyé… pas de réponse. Mauvais carré, ou mauvais mot de passe.'; return; }
    o.textContent = await unseal(D.final, loc + ':' + pw);
    toast('Émetteur coupé !');
  };
  $('#cut').onclick = cut;
  $('#pass').onkeydown = e => { if (e.key === 'Enter') cut(); };
  drawMap();
}

document.addEventListener('DOMContentLoaded', () => { initDocs(); initTerm(); initVM(); initGonio(); });
