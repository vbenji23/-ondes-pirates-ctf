// Ondes Pirates — fonctions communes
const D = window.OP_DATA;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return new Uint8Array(buf);
}
const toHex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
async function hashHex(str) { return toHex(await sha256(str)); }

// Déchiffre un bloc scellé avec le secret qui l'ouvre
async function unseal(b64, secret) {
  const k = await sha256(secret);
  const c = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
  return new TextDecoder().decode(c.map((b, i) => b ^ k[i % k.length]));
}

const CHALLENGES = [
  { id: 'f1', cat: 'Morse', nm: 'La balise', pts: 50, tip: 'Sur la cascade, un trait long, c\'est un trait. Un trait court, c\'est un point.' },
  { id: 'f2', cat: 'Radiodiffusion', nm: 'Radiotexte B', pts: 100, tip: 'Ton autoradio n\'affiche que le texte A. Le bit A/B est dans le bloc 2.' },
  { id: 'f3', cat: 'Aviation', nm: 'L\'avion fantôme', pts: 150, tip: 'DF17, type 4 : huit caractères codés sur 6 bits chacun.' },
  { id: 'f4', cat: 'Sub-GHz', nm: 'Portail du hangar', pts: 150, tip: 'Code fixe : ce qu\'on capte, on peut le réémettre.' },
  { id: 'f5', cat: 'Spectre', nm: 'Peinture spectrale', pts: 100, tip: 'Un texte écrit à l\'envers ? Peut-être la mauvaise bande latérale.' },
  { id: 'f6', cat: 'Téléphonie', nm: 'Deux tons par touche', pts: 150, tip: 'Une fréquence basse + une fréquence haute = une touche du clavier.' },
  { id: 'f7', cat: 'Crypto', nm: 'Ondine', pts: 200, tip: 'Masque jetable : soustraction chiffre par chiffre, sans retenue.' },
  { id: 'f8', cat: 'Forensic', nm: 'Métadonnées', pts: 50, tip: 'Un enregistrement IQ vient toujours avec un fichier qui le décrit.' },
  { id: 'f9', cat: 'Paquet', nm: 'Télémétrie', pts: 100, tip: 'Cinq valeurs analogiques par paquet T#. Et si c\'étaient des caractères ?' },
  { id: 'f10', cat: 'Final', nm: 'Chasse au renard', pts: 300, tip: 'Trois droites, un point, un locator Maidenhead, et le mot d\'Ondine.' },
];

const store = {
  get() { try { return JSON.parse(localStorage.getItem('ondespirates') || '{}'); } catch { return {}; } },
  set(v) { try { localStorage.setItem('ondespirates', JSON.stringify(v)); } catch { } },
};
let solved = store.get();

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), 3500);
}

function renderFlags() {
  let score = 0;
  $('#flaggrid').innerHTML = CHALLENGES.map(c => {
    const ok = !!solved[c.id]; if (ok) score += c.pts;
    return `<div class="flag ${ok ? 'done' : ''}"><div class="cat">${c.cat}</div><div class="nm">${esc(c.nm)}</div><div class="pts">${c.pts} pts</div><div class="tip">${esc(c.tip)}</div></div>`;
  }).join('');
  $('#score').textContent = score;
}

async function submitFlag(v) {
  const h = await hashHex(v.trim());
  const id = Object.keys(D.flagHashes).find(k => D.flagHashes[k] === h);
  const m = $('#flagmsg');
  if (!id) { m.textContent = '✘ Drapeau incorrect'; m.style.color = 'var(--red)'; return; }
  if (solved[id]) { m.textContent = 'Déjà validé.'; m.style.color = 'var(--mute)'; return; }
  solved[id] = true; store.set(solved); renderFlags();
  const c = CHALLENGES.find(x => x.id === id);
  m.textContent = `✔ ${c.nm} (+${c.pts})`; m.style.color = 'var(--ok)';
  toast(`Drapeau validé : ${c.nm}`);
  if (Object.keys(solved).length === CHALLENGES.length) toast('Tous les drapeaux ! 73 de F4KRV, la bande est propre.');
}

function openApp(name) {
  document.querySelectorAll('.win').forEach(w => w.classList.add('hidden'));
  $('#win-' + name).classList.remove('hidden');
  document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('active', b.dataset.app === name));
  const inp = $('#win-' + name).querySelector('.prompt input'); if (inp) inp.focus();
  if (name === 'gonio' && window.drawMap) drawMap();
}

document.addEventListener('DOMContentLoaded', () => {
  $('#start').onclick = () => { $('#intro').classList.add('hidden'); $('#app').classList.remove('hidden'); if (window.startRadio) startRadio(); };
  $('#dock').onclick = e => { const b = e.target.closest('button'); if (b) openApp(b.dataset.app); };
  $('#flaggo').onclick = () => submitFlag($('#flagin').value);
  $('#flagin').onkeydown = e => { if (e.key === 'Enter') submitFlag(e.target.value); };
  $('#reset').onclick = () => { if (confirm('Effacer ta progression ?')) { solved = {}; store.set(solved); renderFlags(); } };
  let t = 2 * 60 + 47;
  setInterval(() => { t++; $('#clock').textContent = `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }, 20000);
  renderFlags();
});
