/* ==========================================================
   Luciole — logique de l'application
   Tout est enregistré sur le téléphone (localStorage).
   Rien n'est envoyé sur internet.
   ========================================================== */
'use strict';

/* ---------- Petits outils ---------- */
const STORAGE_KEY = 'luciole-data-v1';
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayStr = () => ymd(new Date());
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Nombre stable à partir d'un texte (pour choisir « la phrase du jour »)
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function formatDate(s, withYear) {
  const d = parseYmd(s);
  const y = withYear || d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${y}`;
}
function relDate(s) {
  const n = daysBetween(s, todayStr());
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'hier';
  if (n > 1 && n < 7) return `il y a ${n} jours`;
  return formatDate(s);
}

/* ---------- Données ---------- */
function defaults() {
  return {
    version: 1,
    memories: [],      // { id, text, cat, people, date, precious, createdAt }
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    affirmations: DEFAULT_AFFIRMATIONS.map(([text, theme], i) => ({ id: 'a' + i, text, theme, fav: i < 8, createdAt: 0 })),
    moods: {},         // { 'AAAA-MM-JJ': { level: 0..4, note } }
    settings: { name: '', ambience: false, ambienceType: 'nuit', ding: true, reminder: true, lastBackup: null, reminderSnooze: null }
  };
}
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    const d = JSON.parse(raw);
    const base = defaults();
    return {
      ...base, ...d,
      memories: Array.isArray(d.memories) ? d.memories : [],
      categories: Array.isArray(d.categories) && d.categories.length ? d.categories : base.categories,
      affirmations: Array.isArray(d.affirmations) ? d.affirmations : base.affirmations,
      moods: d.moods && typeof d.moods === 'object' ? d.moods : {},
      settings: { ...base.settings, ...(d.settings || {}) }
    };
  } catch (e) { return defaults(); }
}
let db = load();
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); }
  catch (e) { toast("Oups, impossible d'enregistrer. Fais une sauvegarde."); }
}
// Demande à iOS de ne pas effacer les données de l'app
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

const catOf = (id) => db.categories.find((c) => c.id === id) || db.categories[0] || { id: '', name: 'Souvenir', color: '#e8b55a' };
const sortedMemories = () => db.memories.slice().sort((a, b) => (b.date.localeCompare(a.date)) || (b.createdAt - a.createdAt));

/* ---------- État de l'interface ---------- */
const ui = {
  view: 'bocal',
  carnetCat: 'all',
  carnetQuery: '',
  theme: 'Toutes',
  month: (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })(),
  grisList: null,
  remember: null
};

/* ==========================================================
   Vues
   ========================================================== */
const VIEWS = {};

/* ---------- 1. Bocal ---------- */
function greeting() {
  const h = new Date().getHours();
  const n = db.settings.name ? ' ' + esc(db.settings.name) : '';
  if (h < 5) return `Il est tard${n}, sois douce avec toi.`;
  if (h < 12) return `Bonjour${n}, belle journée à toi.`;
  if (h < 18) return `Belle après-midi${n}.`;
  if (h < 22) return `Bonsoir${n}, prends ton temps.`;
  return `Bonne nuit${n}, tu as fait de ton mieux.`;
}
function truthOfDay() {
  const favs = db.affirmations.filter((a) => a.fav);
  const list = favs.length ? favs : db.affirmations;
  if (!list.length) return null;
  return list[hash('v' + todayStr()) % list.length];
}
function quoteOfDay() { return QUOTES[hash('q' + todayStr()) % QUOTES.length]; }

function weekCount() {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const m = ymd(monday);
  return db.memories.filter((x) => x.date >= m).length;
}

function jarSVG() {
  // Une luciole par souvenir (les 45 plus récents), placée de façon stable dans le bocal
  const lights = sortedMemories().slice(0, 45).map((m) => {
    const h = hash(m.id);
    const x = 40 + (h % 100);              // 40 → 140
    const y = 196 - ((h >>> 8) % 96);       // 100 → 196
    const r = 3.5 + ((h >>> 16) % 3) * 0.7;
    const delay = ((h >>> 4) % 60) / 10;
    const c = catOf(m.cat).color;
    return `<g class="jar-light" style="animation-delay:-${delay}s"><circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="${c}" opacity=".18"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#fff8e6" opacity=".8"/></g>`;
  }).join('');
  return `<svg viewBox="0 0 180 222" aria-hidden="true">
    <rect x="54" y="6" width="72" height="17" rx="5" fill="#e8b55a"/>
    <rect x="54" y="18" width="72" height="5" fill="#c99540"/>
    <path d="M62 23h56v18c0 8 36 20 36 54v92c0 13-9 22-22 22H48c-13 0-22-9-22-22V95c0-34 36-46 36-54z" fill="rgba(33,27,42,.85)" stroke="#4a4058" stroke-width="2"/>
    <path d="M40 112v66" stroke="#6b5f7c" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    ${lights}
  </svg>`;
}

function needsBackupReminder() {
  const s = db.settings;
  if (!s.reminder || db.memories.length < 3) return false;
  if (s.reminderSnooze === todayStr()) return false;
  if (!s.lastBackup) return true;
  return daysBetween(s.lastBackup.slice(0, 10), todayStr()) >= 14;
}

VIEWS.bocal = () => {
  const truth = truthOfDay();
  const [q, author] = quoteOfDay();
  const total = db.memories.length;
  const older = db.memories.filter((m) => m.date !== todayStr());
  if (!ui.remember || !db.memories.some((m) => m.id === ui.remember)) ui.remember = (older.length ? pick(older) : pick(db.memories) || {}).id || null;
  const rem = db.memories.find((m) => m.id === ui.remember);
  return `
    <p class="greeting">${greeting()}</p>
    ${needsBackupReminder() ? `
      <div class="card reminder" style="margin-bottom:12px">
        <div class="serif" style="font-size:17px">Pense à mettre tes lumières à l'abri ✦</div>
        <p class="muted small" style="margin:4px 0 12px">Une petite sauvegarde dans iCloud Drive, et rien ne se perd.</p>
        <div class="btn-row"><button class="btn primary small" data-action="export">Sauvegarder</button><button class="btn small" data-action="snooze-reminder">Plus tard</button></div>
      </div>` : ''}
    <div class="card truth">
      <div class="eyebrow">Ma vérité du jour</div>
      <div class="truth-text">${truth ? esc(truth.text) : 'Je suis ma propre lumière.'}</div>
      <div class="quote">« ${esc(q)} » — ${esc(author)}</div>
    </div>
    <div class="jar-wrap"><button class="jar" id="jar" data-action="shake-jar" aria-label="Secouer le bocal pour revoir un souvenir">${jarSVG()}</button></div>
    <div class="jar-memory" id="jar-memory"></div>
    <p class="jar-count">${total ? `<b>${total}</b> ${total > 1 ? 'lumières' : 'lumière'} dans ton bocal · ${weekCount()} cette semaine` : 'Ton bocal attend sa première lumière ✨'}</p>
    <button class="btn primary" data-action="add-memory">✦&nbsp; Garder une lumière</button>
    ${rem ? `
      <div class="card remember" style="margin-top:16px">
        <div class="meta"><span class="dot glow" style="background:${catOf(rem.cat).color};color:${catOf(rem.cat).color}"></span>Souviens-toi · ${relDate(rem.date)}${rem.people ? ' · ' + esc(rem.people) : ''}</div>
        <div class="text">${esc(rem.text)}</div>
      </div>` : ''}
  `;
};

/* ---------- 2. Carnet ---------- */
function memoryItem(m) {
  const c = catOf(m.cat);
  return `<div class="memory">
    <span class="dot glow" style="background:${c.color};color:${c.color}"></span>
    <div class="body">
      <div class="text">${esc(m.text)}</div>
      <div class="meta">${m.precious ? '<span class="star">★</span> ' : ''}${esc(c.name)} · ${relDate(m.date)}${m.people ? ' · ' + esc(m.people) : ''}</div>
    </div>
    <button class="more" data-action="memory-menu" data-id="${m.id}" aria-label="Options du souvenir">···</button>
  </div>`;
}
function carnetList() {
  const q = ui.carnetQuery.trim().toLowerCase();
  let list = sortedMemories();
  if (ui.carnetCat === 'precious') list = list.filter((m) => m.precious);
  else if (ui.carnetCat !== 'all') list = list.filter((m) => m.cat === ui.carnetCat);
  if (q) list = list.filter((m) => (m.text + ' ' + (m.people || '') + ' ' + catOf(m.cat).name).toLowerCase().includes(q));
  if (!db.memories.length) return `<div class="empty">Ton carnet est encore vide.<br>Qu'est-ce qui a brillé aujourd'hui ?</div>`;
  if (!list.length) return `<div class="empty">Aucun souvenir ne correspond.</div>`;
  let html = '', month = '';
  for (const m of list) {
    const d = parseYmd(m.date);
    const key = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (key !== month) { html += `${month ? '</div>' : ''}<div class="month-label">${key}</div><div class="stack">`; month = key; }
    html += memoryItem(m);
  }
  return html + '</div>';
}
VIEWS.carnet = () => `
  <h1 class="title" style="margin-bottom:14px">Mon carnet</h1>
  <div class="chips" role="group" aria-label="Filtrer par catégorie">
    <button class="chip ${ui.carnetCat === 'all' ? 'on' : ''}" data-action="carnet-cat" data-id="all">Tout</button>
    <button class="chip ${ui.carnetCat === 'precious' ? 'on' : ''}" data-action="carnet-cat" data-id="precious"><span style="color:var(--gold)">★</span>Précieux</button>
    ${db.categories.map((c) => `<button class="chip ${ui.carnetCat === c.id ? 'on' : ''}" data-action="carnet-cat" data-id="${c.id}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}
  </div>
  <label class="field" style="margin-top:12px"><span class="sr-only" hidden>Rechercher</span>
    <input class="input" id="carnet-search" type="search" placeholder="Chercher un souvenir, un prénom…" value="${esc(ui.carnetQuery)}" autocomplete="off">
  </label>
  <div id="carnet-list">${carnetList()}</div>
  <button class="fab" data-action="add-memory" aria-label="Garder une lumière">+</button>
`;

/* ---------- 3. Je suis ---------- */
function allThemes() {
  const extra = db.affirmations.map((a) => a.theme).filter((t) => t && !THEMES.includes(t));
  return THEMES.concat([...new Set(extra)]);
}
function filteredAffirmations() {
  if (ui.theme === 'Toutes') return db.affirmations;
  if (ui.theme === '★') return db.affirmations.filter((a) => a.fav);
  return db.affirmations.filter((a) => a.theme === ui.theme);
}
VIEWS.jesuis = () => {
  const list = filteredAffirmations();
  return `
    <h1 class="title">Je suis, j'ai, je vis</h1>
    <p class="subtitle">Tes phrases au présent, comme si c'était déjà là.</p>
    <div class="btn-row">
      <button class="btn primary" data-action="read-affirmations">◐&nbsp; Les lire</button>
      <button class="btn" data-action="add-affirmation">+ Une phrase</button>
    </div>
    <div class="chips" style="margin-top:16px;margin-bottom:14px" role="group" aria-label="Filtrer par thème">
      ${['Toutes', '★'].concat(allThemes()).map((t) => `<button class="chip ${ui.theme === t ? 'on' : ''}" data-action="theme" data-id="${esc(t)}">${t === '★' ? '<span style="color:var(--gold)">★</span>Favorites' : esc(t)}</button>`).join('')}
    </div>
    <div class="stack">
      ${list.length ? list.map((a) => `
        <div class="aff">
          <button class="text" data-action="edit-affirmation" data-id="${a.id}">${esc(a.text)}</button>
          <button class="fav ${a.fav ? 'on' : ''}" data-action="fav" data-id="${a.id}" aria-label="${a.fav ? 'Retirer des favorites' : 'Ajouter aux favorites'}" aria-pressed="${a.fav}">★</button>
        </div>`).join('') : `<div class="empty">Aucune phrase encore…<br>écris celle que tu as besoin d'entendre.</div>`}
    </div>
  `;
};

/* ---------- 4. Humeur ---------- */
function moodPicker(dateStr) {
  const cur = db.moods[dateStr];
  return `<div class="mood-picker" role="group" aria-label="Couleur de la journée">
    ${MOODS.map((m, i) => `<button class="mood-btn ${cur && cur.level === i ? 'on' : ''}" style="--c:${m.color}" data-action="set-mood" data-date="${dateStr}" data-level="${i}" aria-pressed="${!!(cur && cur.level === i)}">
      <span class="mood-dot" style="background:${m.color}"></span>${m.label}</button>`).join('')}
  </div>`;
}
function monthStats(year, month) {
  const counts = [0, 0, 0, 0, 0];
  const prefix = `${year}-${pad(month + 1)}-`;
  for (const [k, v] of Object.entries(db.moods)) if (k.startsWith(prefix) && v && v.level != null) counts[v.level]++;
  return counts;
}
function recapSentence(c) {
  const filled = c.reduce((a, b) => a + b, 0);
  const light = c[0] + c[1];
  if (!filled) return 'Quelle couleur a ta journée ? Commence quand tu veux.';
  if (c[3] + c[4] > light) return 'Tu as traversé des jours lourds, et tu es toujours là. C\'est une force.';
  if (!light) return `${plural(filled, 'journée')} notée${filled > 1 ? 's' : ''}. Chaque couleur compte.`;
  return `Ce mois-ci, ${plural(light, 'journée')} lumineuse${light > 1 ? 's' : ''} ✦`;
}
VIEWS.humeur = () => {
  const t = todayStr();
  const y = ui.month.getFullYear(), mo = ui.month.getMonth();
  const now = new Date();
  const isCurrent = y === now.getFullYear() && mo === now.getMonth();
  const first = (new Date(y, mo, 1).getDay() + 6) % 7;
  const days = new Date(y, mo + 1, 0).getDate();
  let cells = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d) => `<span class="wd">${d}</span>`).join('');
  cells += '<span></span>'.repeat(first);
  for (let d = 1; d <= days; d++) {
    const key = `${y}-${pad(mo + 1)}-${pad(d)}`;
    const m = db.moods[key];
    const future = key > t;
    const cls = ['cal-day', m ? 'filled' : '', key === t ? 'today' : '', future ? 'future' : ''].join(' ');
    const style = m ? `style="--c:${MOODS[m.level].color}"` : '';
    cells += `<button class="${cls}" ${style} ${future ? 'disabled' : `data-action="open-day" data-date="${key}"`} aria-label="${d} ${MONTHS[mo]}${m ? ', ' + MOODS[m.level].label : ''}">${d}</button>`;
  }
  const c = monthStats(y, mo);
  const filled = c.reduce((a, b) => a + b, 0);
  const todayMood = db.moods[t];
  return `
    <h1 class="title" style="margin-bottom:14px">Ma météo intérieure</h1>
    <div class="card">
      <div style="font-size:14px;color:var(--text-2)">Comment était ta journée ?</div>
      ${moodPicker(t)}
      <label class="field" style="margin-top:10px">Un mot sur ta journée (facultatif)
        <input class="input" id="today-note" data-date="${t}" type="text" maxlength="140" placeholder="…" value="${esc(todayMood && todayMood.note || '')}">
      </label>
    </div>
    <div class="cal-head">
      <button class="icon-btn" data-action="month" data-dir="-1" aria-label="Mois précédent">‹</button>
      <span class="serif">${MONTHS[mo]} ${y}</span>
      <button class="icon-btn" data-action="month" data-dir="1" aria-label="Mois suivant" ${isCurrent ? 'disabled' : ''}>›</button>
    </div>
    <div class="cal">${cells}</div>
    <div class="card" style="margin-top:16px">
      <div class="serif" style="font-size:17px">${recapSentence(c)}</div>
      <div class="recap-bar">${filled ? c.map((n, i) => n ? `<span style="flex:${n};background:${MOODS[i].color}"></span>` : '').join('') : ''}</div>
      <div class="legend">${MOODS.map((m, i) => `<span><span class="dot" style="background:${m.color}"></span>${m.label} ${c[i]}</span>`).join('')}</div>
    </div>
    <div class="spacer"></div>
    <button class="btn" data-action="year-view">Mon année en lumières</button>
  `;
};

/* ---------- 5. Jour gris ---------- */
function buildGrisList() {
  const good = new Set(Object.entries(db.moods).filter(([, v]) => v.level <= 1).map(([k]) => k));
  const scored = db.memories.map((m) => ({ m, s: Math.random() + (m.precious ? 1 : 0) + (good.has(m.date) ? .6 : 0) }));
  return scored.sort((a, b) => b.s - a.s).map((x) => x.m.id);
}
function lastBrightDay() {
  const t = todayStr();
  const keys = Object.keys(db.moods).filter((k) => k < t && db.moods[k].level === 0).sort();
  return keys.length ? keys[keys.length - 1] : null;
}
VIEWS.gris = () => {
  if (!ui.grisList) ui.grisList = buildGrisList();
  const mems = ui.grisList.map((id) => db.memories.find((m) => m.id === id)).filter(Boolean).slice(0, 3);
  const favs = shuffle(db.affirmations.filter((a) => a.fav));
  const bright = lastBrightDay();
  const memCard = (m) => `<div class="card gris-mem">
      <div class="meta"><span class="dot" style="background:${catOf(m.cat).color}"></span>${relDate(m.date)}${m.people ? ' · ' + esc(m.people) : ''}</div>
      <div class="text">${esc(m.text)}</div></div>`;
  let feed = '';
  mems.forEach((m, i) => {
    feed += memCard(m);
    if (i === 0 && favs[0]) feed += `<div class="gris-aff">${esc(favs[0].text)}</div>`;
    if (i === 2 && favs[1]) feed += `<div class="gris-aff">${esc(favs[1].text)}</div>`;
  });
  if (!mems.length) feed = `<div class="empty">Quand tu noteras de beaux moments dans ton carnet, ils viendront t'attendre ici.</div>${favs[0] ? `<div class="gris-aff">${esc(favs[0].text)}</div>` : ''}`;
  let brightLine = '';
  if (bright) {
    const n = daysBetween(bright, todayStr());
    brightLine = `<p class="gentle" style="margin:0 0 14px">${n === 1 ? 'Hier' : `Il y a ${n} jours`}, ta journée était lumineuse. Elle reviendra.</p>`;
  }
  return `
    <h1 class="title">Quand c'est gris</h1>
    <p class="subtitle" style="margin:0">Respire avec la lumière. Puis relis ce qui est vrai aussi.</p>
    <div class="breath-zone">
      <button class="breath" id="breath" data-action="breath" aria-label="Démarrer ou mettre en pause la respiration guidée"><span class="breath-word" id="breath-word">touche-moi</span></button>
    </div>
    <p class="breath-info" id="breath-info">Inspire 4 s · retiens 4 s · expire 6 s</p>
    <div class="spacer"></div>
    ${brightLine}
    <div class="stack">${feed}</div>
    ${db.memories.length > 1 ? `<div class="spacer"></div><button class="btn" data-action="another-light">✦&nbsp; Une autre lumière</button>` : ''}
    <p class="gentle">Les jours gris passent aussi. Tu n'es pas seule.</p>
  `;
};

/* ---------- 6. Réglages ---------- */
function toggleRow(label, key) {
  return `<div class="toggle-row"><span>${label}</span><button class="toggle" data-action="toggle" data-key="${key}" aria-pressed="${!!db.settings[key]}" aria-label="${esc(label)}"></button></div>`;
}
VIEWS.reglages = () => {
  const s = db.settings;
  const last = s.lastBackup ? relDate(s.lastBackup.slice(0, 10)) : 'jamais';
  const moodsCount = Object.keys(db.moods).length;
  return `
    <button class="btn small" style="width:auto;border:0;padding:0;justify-content:flex-start;color:var(--text-3)" data-action="go" data-view="bocal">‹&nbsp; Retour</button>
    <h1 class="title">Réglages</h1>
    <p class="subtitle">Tes lumières sont à toi : tout reste sur ce téléphone, rien n'est envoyé sur internet.</p>

    <div class="card">
      <div class="row small muted"><span class="dot glow" style="background:${s.lastBackup ? '#8fbf9a' : '#f0b48f'};color:${s.lastBackup ? '#8fbf9a' : '#f0b48f'}"></span>Dernière sauvegarde · ${last}</div>
      <div class="serif" style="font-size:17px;margin-top:6px">${plural(db.memories.length, 'souvenir')} · ${plural(db.affirmations.length, 'phrase')} · ${plural(moodsCount, 'jour')} d'humeur</div>
      <div class="sheet-actions" style="margin-top:14px">
        <button class="btn primary" data-action="export">Sauvegarder maintenant</button>
        <button class="btn" data-action="import">Restaurer une sauvegarde</button>
      </div>
      <p class="muted small" style="margin:10px 0 0">La sauvegarde crée un fichier à ranger dans Fichiers › iCloud Drive. Sur un nouveau téléphone, « Restaurer » le relit : tes souvenirs reviennent, sans doublons.</p>
    </div>

    <div class="card" style="margin-top:12px;padding-top:6px;padding-bottom:6px">
      ${toggleRow('Me rappeler de sauvegarder (toutes les 2 semaines)', 'reminder')}
      <div class="divider"></div>
      ${toggleRow('Ambiance sonore', 'ambience')}
      ${s.ambience ? `<div class="chips" style="margin:0 0 10px;padding:0">
        <button class="chip ${s.ambienceType === 'nuit' ? 'on' : ''}" data-action="ambience-type" data-id="nuit">Nuit d'été</button>
        <button class="chip ${s.ambienceType === 'pluie' ? 'on' : ''}" data-action="ambience-type" data-id="pluie">Pluie douce</button>
      </div>` : ''}
      <div class="divider"></div>
      ${toggleRow('Petit son en gardant une lumière', 'ding')}
    </div>

    <label class="field">Ton prénom (pour les messages d'accueil)
      <input class="input" id="name-input" type="text" maxlength="30" placeholder="Ton prénom" value="${esc(s.name)}" autocomplete="given-name">
    </label>

    <h2 class="serif" style="font-weight:400;font-size:22px;margin:26px 0 4px">Catégories du carnet</h2>
    <p class="muted small" style="margin:0">Touche la pastille pour changer la couleur.</p>
    <div id="cat-list">
      ${db.categories.map((c) => `<div class="cat-row">
        <button class="swatch" style="background:${c.color}" data-action="cat-color" data-id="${c.id}" aria-label="Changer la couleur de ${esc(c.name)}"></button>
        <input class="input cat-name" data-id="${c.id}" value="${esc(c.name)}" maxlength="24" aria-label="Nom de la catégorie">
        <button class="mini-btn" data-action="cat-delete" data-id="${c.id}" aria-label="Supprimer ${esc(c.name)}">×</button>
      </div>`).join('')}
    </div>
    <div class="spacer"></div>
    <button class="btn small" data-action="cat-add">+ Une catégorie</button>

    <div class="spacer"></div><div class="spacer"></div>
    <button class="btn danger small" data-action="wipe">Tout effacer</button>
    <p class="muted small center" style="margin-top:18px">Luciole · garde tes petites lumières ✦</p>
  `;
};

/* ==========================================================
   Navigation et rendu
   ========================================================== */
function render(keepScroll) {
  const el = $('#view');
  const y = window.scrollY;
  el.innerHTML = VIEWS[ui.view]();
  if (keepScroll) window.scrollTo(0, y);
  afterRender();
}
function go(view) {
  if (view !== 'gris') stopBreath();
  if (view === 'gris') ui.grisList = null;
  if (view === 'bocal') ui.remember = null;
  ui.view = view;
  document.body.dataset.view = view;
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  const el = $('#view');
  el.classList.remove('in');
  render();
  window.scrollTo(0, 0);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
  fireflies.setSpeed(view === 'gris' ? 0.35 : 1);
}
function afterRender() {
  const search = $('#carnet-search');
  if (search) search.addEventListener('input', () => { ui.carnetQuery = search.value; $('#carnet-list').innerHTML = carnetList(); });
  const note = $('#today-note');
  if (note) note.addEventListener('change', () => {
    const d = note.dataset.date;
    const cur = db.moods[d];
    if (cur) { cur.note = note.value.trim(); save(); }
    else if (note.value.trim()) toast('Choisis d\'abord une couleur pour ta journée.');
  });
  const name = $('#name-input');
  if (name) name.addEventListener('change', () => { db.settings.name = name.value.trim(); save(); toast('C\'est noté ✦'); });
  document.querySelectorAll('.cat-name').forEach((inp) => inp.addEventListener('change', () => {
    const c = db.categories.find((x) => x.id === inp.dataset.id);
    if (c && inp.value.trim()) { c.name = inp.value.trim(); save(); }
  }));
}

/* ==========================================================
   Feuilles (formulaires du bas)
   ========================================================== */
let sheetOnClose = null;
function openSheet(html, onClose) {
  const sheet = $('#sheet');
  sheet.innerHTML = `<div class="sheet-grip"></div>${html}`;
  sheet.setAttribute('aria-hidden', 'false');
  $('#sheet-backdrop').classList.add('open');
  requestAnimationFrame(() => sheet.classList.add('open'));
  sheetOnClose = onClose || null;
}
function closeSheet() {
  const sheet = $('#sheet');
  sheet.classList.remove('open');
  sheet.setAttribute('aria-hidden', 'true');
  $('#sheet-backdrop').classList.remove('open');
  if (document.activeElement) document.activeElement.blur();
  if (sheetOnClose) { const f = sheetOnClose; sheetOnClose = null; f(); }
}

/* --- Souvenir : ajout / modification --- */
let draftCat = null;
function memorySheet(existing) {
  const m = existing || { text: '', cat: db.categories[0] && db.categories[0].id, people: '', date: todayStr(), precious: false };
  draftCat = m.cat;
  openSheet(`
    <div class="sheet-title">${existing ? 'Modifier ce souvenir' : 'Garder une lumière'}</div>
    <p class="muted small" style="margin:0">Ce qui t'est arrivé de beau, ce qui t'a plu, ce pour quoi tu dis merci.</p>
    <label class="field"><span hidden>Ton souvenir</span>
      <textarea class="textarea" id="mem-text" maxlength="600" placeholder="Qu'est-ce qui a brillé aujourd'hui ?">${esc(m.text)}</textarea>
    </label>
    <div class="field">Catégorie</div>
    <div class="chips" id="mem-cats" style="margin-top:8px" role="radiogroup">
      ${db.categories.map((c) => `<button class="chip ${c.id === m.cat ? 'on' : ''}" data-action="mem-cat" data-id="${c.id}" role="radio" aria-checked="${c.id === m.cat}"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}</button>`).join('')}
    </div>
    <label class="field">Avec qui ? (facultatif)
      <input class="input" id="mem-people" type="text" maxlength="80" placeholder="Maman, Inès…" value="${esc(m.people)}">
    </label>
    <label class="field">Date
      <input class="input" id="mem-date" type="date" max="${todayStr()}" value="${m.date}">
    </label>
    <div class="toggle-row" style="margin-top:6px"><span>Souvenir précieux ★</span><button class="toggle" id="mem-precious" data-action="toggle-local" aria-pressed="${!!m.precious}" aria-label="Souvenir précieux"></button></div>
    <div class="sheet-actions">
      <button class="btn primary" data-action="save-memory" data-id="${existing ? existing.id : ''}">${existing ? 'Enregistrer' : '✦&nbsp; Garder cette lumière'}</button>
      <button class="btn" data-action="close-sheet">Annuler</button>
    </div>
  `);
  if (!existing) setTimeout(() => { const t = $('#mem-text'); if (t) t.focus(); }, 450);
}
function saveMemory(id) {
  const text = $('#mem-text').value.trim();
  if (!text) { toast('Écris quelques mots sur ce moment ✦'); return; }
  let date = $('#mem-date').value || todayStr();
  if (date > todayStr()) date = todayStr();
  const data = { text, cat: draftCat, people: $('#mem-people').value.trim(), date, precious: $('#mem-precious').getAttribute('aria-pressed') === 'true' };
  if (id) {
    Object.assign(db.memories.find((m) => m.id === id), data);
    save(); closeSheet(); render(true); toast('Souvenir mis à jour');
  } else {
    const mem = { id: uid(), createdAt: Date.now(), ...data };
    db.memories.push(mem);
    ui.remember = null; ui.grisList = null;
    save(); closeSheet(); render(true);
    flyLight(catOf(mem.cat).color);
    ding();
    toast('Une lumière de plus dans ton bocal ✦');
  }
}
function memoryMenu(id) {
  const m = db.memories.find((x) => x.id === id);
  if (!m) return;
  openSheet(`
    <div class="sheet-title" style="font-size:19px">${esc(m.text.length > 90 ? m.text.slice(0, 90) + '…' : m.text)}</div>
    <div class="sheet-actions">
      <button class="btn" data-action="edit-memory" data-id="${id}">Modifier</button>
      <button class="btn" data-action="precious" data-id="${id}">${m.precious ? 'Retirer des précieux' : '★ Marquer comme précieux'}</button>
      <button class="btn danger" data-action="delete-memory" data-id="${id}">Supprimer</button>
      <button class="btn" data-action="close-sheet" style="border:0">Annuler</button>
    </div>
  `);
}
function confirmSheet(title, text, confirmLabel, onYes) {
  openSheet(`
    <div class="sheet-title">${title}</div>
    <p class="muted" style="margin:4px 0 0">${text}</p>
    <div class="sheet-actions">
      <button class="btn danger" id="confirm-yes">${confirmLabel}</button>
      <button class="btn" data-action="close-sheet">Garder</button>
    </div>
  `);
  $('#confirm-yes').addEventListener('click', onYes, { once: true });
}

/* --- Affirmation : ajout / modification --- */
let draftTheme = null;
function affirmationSheet(existing) {
  draftTheme = existing ? existing.theme : (ui.theme !== 'Toutes' && ui.theme !== '★' ? ui.theme : 'Moi');
  openSheet(`
    <div class="sheet-title">${existing ? 'Modifier la phrase' : 'Une nouvelle phrase'}</div>
    <p class="muted small" style="margin:0">Au présent, comme si c'était déjà là.</p>
    <label class="field"><span hidden>Ta phrase</span>
      <textarea class="textarea" id="aff-text" maxlength="200" placeholder="Je suis…" style="min-height:90px;font-style:italic">${esc(existing ? existing.text : '')}</textarea>
    </label>
    <div class="field">Thème</div>
    <div class="chips" style="margin-top:8px" role="radiogroup">
      ${allThemes().map((t) => `<button class="chip ${t === draftTheme ? 'on' : ''}" data-action="aff-theme" data-id="${esc(t)}" role="radio" aria-checked="${t === draftTheme}">${esc(t)}</button>`).join('')}
    </div>
    <label class="field">Ou un nouveau thème
      <input class="input" id="aff-newtheme" type="text" maxlength="24" placeholder="ex. Voyage">
    </label>
    <div class="sheet-actions">
      <button class="btn primary" data-action="save-affirmation" data-id="${existing ? existing.id : ''}">Enregistrer</button>
      ${existing ? `<button class="btn danger" data-action="delete-affirmation" data-id="${existing.id}">Supprimer</button>` : ''}
      <button class="btn" data-action="close-sheet" style="border:0">Annuler</button>
    </div>
  `);
  if (!existing) setTimeout(() => { const t = $('#aff-text'); if (t) t.focus(); }, 450);
}
function saveAffirmation(id) {
  const text = $('#aff-text').value.trim();
  if (!text) { toast('Écris ta phrase ✦'); return; }
  const theme = $('#aff-newtheme').value.trim() || draftTheme || 'Moi';
  if (id) Object.assign(db.affirmations.find((a) => a.id === id), { text, theme });
  else db.affirmations.unshift({ id: uid(), text, theme, fav: false, createdAt: Date.now() });
  save(); closeSheet(); render(true);
}

/* --- Humeur : détail d'un jour, année --- */
function daySheet(dateStr) {
  const mems = db.memories.filter((m) => m.date === dateStr);
  const cur = db.moods[dateStr];
  openSheet(`
    <div class="sheet-title">${formatDate(dateStr, true)}</div>
    ${moodPicker(dateStr)}
    <label class="field">Un mot sur cette journée
      <input class="input" id="day-note" type="text" maxlength="140" value="${esc(cur && cur.note || '')}" placeholder="…">
    </label>
    ${mems.length ? `<div class="field">Tes lumières ce jour-là</div><div class="stack" style="margin-top:8px">${mems.map(memoryItem).join('')}</div>` : ''}
    <div class="sheet-actions">
      ${cur ? `<button class="btn danger small" data-action="clear-mood" data-date="${dateStr}">Effacer la couleur</button>` : ''}
      <button class="btn" data-action="close-sheet">Fermer</button>
    </div>
  `, () => {
    const inp = $('#day-note');
    const m = db.moods[dateStr];
    if (inp && m) { m.note = inp.value.trim(); save(); }
    if (ui.view === 'humeur') render(true);
  });
}
function yearSheet() {
  const y = ui.month.getFullYear();
  let html = '<span></span>' + Array.from({ length: 31 }, (_, i) => `<span class="center">${(i + 1) % 5 === 0 || i === 0 ? i + 1 : ''}</span>`).join('');
  for (let mo = 0; mo < 12; mo++) {
    html += `<span>${MONTHS[mo].slice(0, 3)}</span>`;
    const days = new Date(y, mo + 1, 0).getDate();
    for (let d = 1; d <= 31; d++) {
      if (d > days) { html += '<span></span>'; continue; }
      const m = db.moods[`${y}-${pad(mo + 1)}-${pad(d)}`];
      html += `<span class="year-cell" ${m ? `style="background:${MOODS[m.level].color}"` : ''}></span>`;
    }
  }
  const total = [0, 0, 0, 0, 0];
  Object.entries(db.moods).forEach(([k, v]) => { if (k.startsWith(y + '-')) total[v.level]++; });
  openSheet(`
    <div class="sheet-title">Mon année ${y} en lumières</div>
    <div class="year-grid" style="margin-top:14px">${html}</div>
    <div class="legend" style="margin-top:14px">${MOODS.map((m, i) => `<span><span class="dot" style="background:${m.color}"></span>${m.label} ${total[i]}</span>`).join('')}</div>
    <div class="sheet-actions"><button class="btn" data-action="close-sheet">Fermer</button></div>
  `);
}

/* ==========================================================
   Lecteur d'affirmations (plein écran)
   ========================================================== */
const reader = { list: [], i: 0, auto: false, timer: null };
function openReader() {
  const base = filteredAffirmations();
  if (!base.length) { toast('Ajoute d\'abord une phrase ✦'); return; }
  reader.list = shuffle(base); reader.i = 0;
  const el = $('#reader');
  el.innerHTML = `
    <div class="reader-halo"></div>
    <div class="reader-count" id="reader-count"></div>
    <div class="reader-text" id="reader-text"></div>
    <button class="reader-tap" data-action="reader-next" aria-label="Phrase suivante"></button>
    <div class="reader-bar">
      <button class="btn small" data-action="reader-auto" id="reader-auto">Défilement auto</button>
      <button class="btn small" data-action="reader-close">Fermer</button>
    </div>`;
  showReader();
  el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
  document.body.classList.add('reading');
  // Glisser vers la gauche / la droite
  let x0 = null;
  el.ontouchstart = (e) => { x0 = e.touches[0].clientX; };
  el.ontouchend = (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { e.preventDefault(); stepReader(dx < 0 ? 1 : -1); }
  };
}
function showReader() {
  $('#reader-text').textContent = reader.list[reader.i].text;
  $('#reader-count').textContent = `${reader.i + 1} / ${reader.list.length}`;
}
function stepReader(dir) {
  const t = $('#reader-text');
  t.classList.add('out');
  setTimeout(() => {
    reader.i = (reader.i + dir + reader.list.length) % reader.list.length;
    showReader(); t.classList.remove('out');
  }, 700);
}
function toggleReaderAuto() {
  reader.auto = !reader.auto;
  $('#reader-auto').textContent = reader.auto ? 'Pause' : 'Défilement auto';
  clearInterval(reader.timer);
  if (reader.auto) reader.timer = setInterval(() => stepReader(1), 8000);
}
function closeReader() {
  clearInterval(reader.timer); reader.auto = false;
  const el = $('#reader');
  el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('reading');
}

/* ==========================================================
   Respiration guidée (Jour gris)
   ========================================================== */
const breath = { on: false, timer: null, phase: 0, cycles: 0 };
const PHASES = [
  { word: 'inspire', ms: 4000, scale: 1 },
  { word: 'retiens', ms: 4000, scale: 1 },
  { word: 'expire', ms: 6000, scale: .72 }
];
function runPhase() {
  const el = $('#breath'), w = $('#breath-word');
  if (!el || !breath.on) return;
  const p = PHASES[breath.phase];
  el.style.setProperty('--breath-d', p.ms + 'ms');
  el.style.transform = `scale(${p.scale})`;
  w.style.opacity = 0;
  setTimeout(() => { if (breath.on) { w.textContent = p.word; w.style.opacity = 1; } }, 250);
  breath.timer = setTimeout(() => {
    breath.phase = (breath.phase + 1) % PHASES.length;
    if (breath.phase === 0) { breath.cycles++; const info = $('#breath-info'); if (info) info.textContent = `${plural(breath.cycles, 'respiration')} · touche pour faire une pause`; }
    runPhase();
  }, p.ms);
}
function toggleBreath() {
  if (breath.on) {
    stopBreath();
    const w = $('#breath-word'); if (w) w.textContent = 'pause';
    return;
  }
  breath.on = true; breath.phase = 0;
  const info = $('#breath-info'); if (info) info.textContent = breath.cycles ? `${plural(breath.cycles, 'respiration')} · touche pour faire une pause` : 'Touche la lumière pour faire une pause';
  runPhase();
}
function stopBreath() {
  breath.on = false; clearTimeout(breath.timer);
  const el = $('#breath');
  if (el) { el.style.setProperty('--breath-d', '1500ms'); el.style.transform = 'scale(.72)'; }
}

/* ==========================================================
   Sauvegarde / restauration
   ========================================================== */
function markBackup() { db.settings.lastBackup = new Date().toISOString(); db.settings.reminderSnooze = null; save(); }
async function exportData() {
  const d = new Date();
  const name = `luciole-sauvegarde-${ymd(d)}.json`;
  const payload = JSON.stringify({ app: 'luciole', exportedAt: d.toISOString(), ...db, settings: { ...db.settings, lastBackup: d.toISOString() } }, null, 2);
  const file = new File([payload], name, { type: 'application/json' });
  // Sur iPhone : ouvre le menu de partage → « Enregistrer dans Fichiers »
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Sauvegarde Luciole' });
      markBackup(); render(true); toast('Tes lumières sont à l\'abri ✦');
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  // Sinon : téléchargement classique
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  markBackup(); render(true); toast('Sauvegarde créée ✦');
}
function cleanStr(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
function isDate(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s); }
function mergeData(inc) {
  if (!inc || typeof inc !== 'object' || !Array.isArray(inc.memories)) throw new Error('format');
  const r = { memories: 0, affirmations: 0, moods: 0 };
  // Catégories manquantes
  (inc.categories || []).forEach((c) => {
    if (c && c.id && !db.categories.some((x) => x.id === c.id)) db.categories.push({ id: cleanStr(c.id, 40), name: cleanStr(c.name, 24) || 'Catégorie', color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#e8b55a' });
  });
  // Souvenirs : chaque souvenir a un identifiant unique → pas de doublon
  const memIds = new Set(db.memories.map((m) => m.id));
  inc.memories.forEach((m) => {
    if (!m || !m.id || memIds.has(m.id) || !isDate(m.date) || !m.text) return;
    db.memories.push({ id: cleanStr(m.id, 40), text: cleanStr(m.text, 2000), cat: cleanStr(m.cat, 40), people: cleanStr(m.people, 120), date: m.date, precious: !!m.precious, createdAt: Number(m.createdAt) || 0 });
    memIds.add(m.id); r.memories++;
  });
  // Affirmations : par identifiant, et on évite les phrases identiques
  const affIds = new Set(db.affirmations.map((a) => a.id));
  const affTexts = new Set(db.affirmations.map((a) => a.text.trim().toLowerCase()));
  (inc.affirmations || []).forEach((a) => {
    if (!a || !a.text) return;
    const existing = db.affirmations.find((x) => x.id === a.id);
    if (existing) { if (a.fav) existing.fav = true; return; }
    if (affIds.has(a.id) || affTexts.has(String(a.text).trim().toLowerCase())) return;
    db.affirmations.push({ id: cleanStr(a.id, 40) || uid(), text: cleanStr(a.text, 300), theme: cleanStr(a.theme, 24) || 'Moi', fav: !!a.fav, createdAt: Number(a.createdAt) || 0 });
    r.affirmations++;
  });
  // Humeurs : on garde celle du téléphone si le jour est déjà rempli
  Object.entries(inc.moods || {}).forEach(([k, v]) => {
    if (!isDate(k) || !v || !(v.level >= 0 && v.level <= 4) || db.moods[k]) return;
    db.moods[k] = { level: Math.round(v.level), note: cleanStr(v.note, 200) }; r.moods++;
  });
  if (!db.settings.name && inc.settings && inc.settings.name) db.settings.name = cleanStr(inc.settings.name, 30);
  save();
  return r;
}
function importFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const r = mergeData(JSON.parse(reader.result));
      ui.remember = null; ui.grisList = null;
      render(true);
      toast(r.memories + r.moods + r.affirmations ? `Bienvenue chez toi ✦ ${plural(r.memories, 'souvenir')} et ${plural(r.moods, 'jour')} d'humeur retrouvés` : 'Tout était déjà là ✦');
    } catch (e) { toast('Ce fichier ne ressemble pas à une sauvegarde Luciole.'); }
  };
  reader.readAsText(file);
}

/* ==========================================================
   Sons (Web Audio, rien à télécharger)
   ========================================================== */
let actx = null, amb = null;
function audio() {
  if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; actx = new C(); }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function ding() {
  if (!db.settings.ding) return;
  const c = audio(); if (!c) return;
  const t = c.currentTime;
  [1046.5, 1568, 2093].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    const s = t + i * 0.07;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(0.07 / (i + 1), s + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 1.8);
    o.connect(g); g.connect(c.destination); o.start(s); o.stop(s + 1.9);
  });
}
function startAmbience() {
  stopAmbience();
  const c = audio(); if (!c) return;
  const rain = db.settings.ambienceType === 'pluie';
  const master = c.createGain();
  master.gain.setValueAtTime(0, c.currentTime);
  master.gain.linearRampToValueAtTime(rain ? 0.22 : 0.16, c.currentTime + 3);
  master.connect(c.destination);
  // Bruit doux (pluie ou vent du soir)
  const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (rain) d[i] = w * 0.5; else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const f = c.createBiquadFilter();
  if (rain) { f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.4; } else { f.type = 'lowpass'; f.frequency.value = 420; }
  src.connect(f); f.connect(master); src.start();
  let chirps = null;
  if (!rain) {
    // Grillons au loin
    const chirp = () => {
      const t = c.currentTime;
      for (let k = 0; k < 3; k++) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.value = 4300 + Math.random() * 300;
        const s = t + k * 0.07;
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.025, s + 0.01); g.gain.linearRampToValueAtTime(0, s + 0.05);
        o.connect(g); g.connect(master); o.start(s); o.stop(s + 0.06);
      }
      chirps = setTimeout(chirp, 900 + Math.random() * 2400);
    };
    chirps = setTimeout(chirp, 1500);
  }
  amb = { src, master, stopChirps: () => clearTimeout(chirps) };
}
function stopAmbience() {
  if (!amb || !actx) return;
  const a = amb; amb = null;
  a.stopChirps();
  a.master.gain.cancelScheduledValues(actx.currentTime);
  a.master.gain.setValueAtTime(a.master.gain.value, actx.currentTime);
  a.master.gain.linearRampToValueAtTime(0, actx.currentTime + 1.2);
  setTimeout(() => { try { a.src.stop(); } catch (e) {} }, 1400);
}

/* ==========================================================
   Lucioles en arrière-plan
   ========================================================== */
const fireflies = (() => {
  const cv = $('#fireflies'), cx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, speed = 1, target = 1, flies = [], last = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function make() {
    return { x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: .8 + Math.random() * 1.6, ph: Math.random() * Math.PI * 2, per: 3000 + Math.random() * 3500, warm: Math.random() < .7 };
  }
  function draw(t) {
    cx.clearRect(0, 0, W, H);
    for (const f of flies) {
      const s = 0.5 + 0.5 * Math.sin((t / f.per) * Math.PI * 2 + f.ph);
      const a = reduce ? .35 : 0.08 + 0.9 * s * s;
      const g = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
      const col = f.warm ? '247,212,138' : '255,236,190';
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.25, `rgba(232,181,90,${a * .35})`); g.addColorStop(1, 'rgba(232,181,90,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2); cx.fill();
    }
  }
  function step(t) {
    if (document.hidden) { requestAnimationFrame(step); return; }
    if (t - last < 33) { requestAnimationFrame(step); return; } // ~30 images/s, doux pour la batterie
    last = t;
    speed += (target - speed) * 0.03;
    for (const f of flies) {
      f.vx += (Math.random() - .5) * .02; f.vy += (Math.random() - .5) * .02;
      f.vx = Math.max(-.35, Math.min(.35, f.vx)); f.vy = Math.max(-.35, Math.min(.35, f.vy));
      f.x += f.vx * speed; f.y += f.vy * speed - .04 * speed;
      if (f.x < -20) f.x = W + 20; if (f.x > W + 20) f.x = -20;
      if (f.y < -20) f.y = H + 20; if (f.y > H + 20) f.y = -20;
    }
    draw(t * (0.4 + 0.6 * speed));
    requestAnimationFrame(step);
  }
  resize();
  flies = Array.from({ length: W < 500 ? 18 : 26 }, make);
  window.addEventListener('resize', resize);
  if (reduce) draw(0); else requestAnimationFrame(step);
  return { setSpeed: (s) => { target = s; } };
})();

function flyLight(color) {
  const el = document.createElement('div');
  el.className = 'flying-light';
  el.style.background = color;
  const sx = window.innerWidth / 2, sy = window.innerHeight - 140;
  let tx = sx, ty = window.innerHeight * 0.3;
  const jar = $('#jar');
  if (jar) { const r = jar.getBoundingClientRect(); tx = r.left + r.width / 2; ty = r.top + r.height * .7; }
  el.style.left = sx + 'px'; el.style.top = sy + 'px';
  document.body.appendChild(el);
  const anim = el.animate([
    { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
    { transform: `translate(calc(-50% + ${(tx - sx) * .4 + 30}px), calc(-50% + ${(ty - sy) * .5}px)) scale(1.3)`, opacity: 1, offset: .35 },
    { transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(.7)`, opacity: .9 }
  ], { duration: 1500, easing: 'cubic-bezier(.4,0,.2,1)' });
  anim.onfinish = () => el.remove();
}

/* ==========================================================
   Petites notifications
   ========================================================== */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ==========================================================
   Actions (tous les boutons passent par ici)
   ========================================================== */
const ACTIONS = {
  'go': (el) => go(el.dataset.view),
  'add-memory': () => memorySheet(null),
  'edit-memory': (el) => { closeSheet(); setTimeout(() => memorySheet(db.memories.find((m) => m.id === el.dataset.id)), 350); },
  'mem-cat': (el) => {
    draftCat = el.dataset.id;
    document.querySelectorAll('#mem-cats .chip').forEach((c) => { const on = c.dataset.id === draftCat; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); });
  },
  'toggle-local': (el) => el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true'),
  'save-memory': (el) => saveMemory(el.dataset.id),
  'memory-menu': (el) => memoryMenu(el.dataset.id),
  'precious': (el) => {
    const m = db.memories.find((x) => x.id === el.dataset.id);
    if (m) { m.precious = !m.precious; save(); closeSheet(); render(true); toast(m.precious ? 'Gardé parmi les précieux ★' : 'Retiré des précieux'); }
  },
  'delete-memory': (el) => {
    const id = el.dataset.id;
    closeSheet();
    setTimeout(() => confirmSheet('Supprimer ce souvenir ?', 'Cette lumière quittera ton bocal pour de bon.', 'Supprimer', () => {
      db.memories = db.memories.filter((m) => m.id !== id); save(); closeSheet(); render(true);
    }), 350);
  },
  'close-sheet': () => closeSheet(),
  'carnet-cat': (el) => { ui.carnetCat = el.dataset.id; render(true); },
  'shake-jar': () => {
    const jar = $('#jar');
    jar.classList.remove('shake'); void jar.offsetWidth; jar.classList.add('shake');
    const box = $('#jar-memory');
    if (!db.memories.length) { box.textContent = 'Ajoute un souvenir pour allumer ta première luciole.'; return; }
    const m = pick(db.memories);
    box.style.opacity = 0;
    setTimeout(() => { box.textContent = `« ${m.text} » — ${relDate(m.date)}`; box.style.opacity = 1; }, 500);
  },
  'snooze-reminder': () => { db.settings.reminderSnooze = todayStr(); save(); render(true); },
  'theme': (el) => { ui.theme = el.dataset.id; render(true); },
  'fav': (el) => { const a = db.affirmations.find((x) => x.id === el.dataset.id); if (a) { a.fav = !a.fav; save(); render(true); } },
  'add-affirmation': () => affirmationSheet(null),
  'edit-affirmation': (el) => affirmationSheet(db.affirmations.find((a) => a.id === el.dataset.id)),
  'aff-theme': (el) => {
    draftTheme = el.dataset.id;
    el.parentElement.querySelectorAll('.chip').forEach((c) => { const on = c.dataset.id === draftTheme; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); });
  },
  'save-affirmation': (el) => saveAffirmation(el.dataset.id),
  'delete-affirmation': (el) => { db.affirmations = db.affirmations.filter((a) => a.id !== el.dataset.id); save(); closeSheet(); render(true); },
  'read-affirmations': () => openReader(),
  'reader-next': () => stepReader(1),
  'reader-auto': () => toggleReaderAuto(),
  'reader-close': () => closeReader(),
  'set-mood': (el) => {
    const d = el.dataset.date, level = Number(el.dataset.level);
    const prev = db.moods[d];
    db.moods[d] = { level, note: prev ? prev.note : '' };
    save();
    el.parentElement.querySelectorAll('.mood-btn').forEach((b) => { const on = Number(b.dataset.level) === level; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    if (!$('#sheet').classList.contains('open')) {
      const noteVal = $('#today-note') ? $('#today-note').value : '';
      render(true);
      if ($('#today-note')) $('#today-note').value = noteVal;
      if (noteVal.trim()) { db.moods[d].note = noteVal.trim(); save(); }
      toast(level <= 1 ? 'Une belle journée de plus ✦' : level >= 3 ? 'Merci de l\'avoir notée. Sois douce avec toi.' : 'C\'est noté ✦');
    }
  },
  'clear-mood': (el) => { delete db.moods[el.dataset.date]; save(); closeSheet(); },
  'open-day': (el) => daySheet(el.dataset.date),
  'month': (el) => {
    const dir = Number(el.dataset.dir);
    const n = new Date(ui.month.getFullYear(), ui.month.getMonth() + dir, 1);
    const now = new Date();
    if (n > new Date(now.getFullYear(), now.getMonth(), 1)) return;
    ui.month = n; render(true);
  },
  'year-view': () => yearSheet(),
  'breath': () => toggleBreath(),
  'another-light': () => {
    if (!ui.grisList || ui.grisList.length < 2) return;
    ui.grisList.push(ui.grisList.shift());
    render(true);
  },
  'export': () => exportData(),
  'import': () => $('#import-file').click(),
  'toggle': (el) => {
    const k = el.dataset.key;
    db.settings[k] = !db.settings[k]; save();
    if (k === 'ambience') { if (db.settings.ambience) startAmbience(); else stopAmbience(); }
    if (k === 'ding' && db.settings.ding) ding();
    render(true);
  },
  'ambience-type': (el) => { db.settings.ambienceType = el.dataset.id; save(); startAmbience(); render(true); },
  'cat-color': (el) => {
    const c = db.categories.find((x) => x.id === el.dataset.id);
    const i = CATEGORY_PALETTE.indexOf(c.color);
    c.color = CATEGORY_PALETTE[(i + 1) % CATEGORY_PALETTE.length]; save(); render(true);
  },
  'cat-add': () => {
    const used = db.categories.map((c) => c.color);
    db.categories.push({ id: uid(), name: 'Nouvelle catégorie', color: CATEGORY_PALETTE.find((c) => !used.includes(c)) || pick(CATEGORY_PALETTE) });
    save(); render(true);
    const inputs = document.querySelectorAll('.cat-name'); const last = inputs[inputs.length - 1];
    if (last) { last.focus(); last.select(); }
  },
  'cat-delete': (el) => {
    if (db.categories.length <= 1) { toast('Garde au moins une catégorie.'); return; }
    const id = el.dataset.id, c = db.categories.find((x) => x.id === id);
    const n = db.memories.filter((m) => m.cat === id).length;
    confirmSheet(`Supprimer « ${esc(c.name)} » ?`, n ? `Ses ${plural(n, 'souvenir')} rejoindront « ${esc(db.categories.find((x) => x.id !== id).name)} ».` : 'Aucun souvenir ne l\'utilise.', 'Supprimer', () => {
      db.categories = db.categories.filter((x) => x.id !== id);
      db.memories.forEach((m) => { if (m.cat === id) m.cat = db.categories[0].id; });
      save(); closeSheet(); render(true);
    });
  },
  'wipe': () => confirmSheet('Tout effacer ?', 'Tous tes souvenirs, phrases et humeurs seront supprimés de ce téléphone. Pense à sauvegarder avant.', 'Oui, je veux tout effacer', () => {
    closeSheet();
    setTimeout(() => confirmSheet('Vraiment sûre ?', 'C\'est définitif. Il n\'y a pas de retour en arrière.', 'Tout effacer définitivement', () => {
      db = defaults(); save(); closeSheet(); stopAmbience(); go('bocal'); toast('Luciole est comme neuve ✦');
    }), 400);
  })
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.action];
  if (fn) { e.preventDefault(); fn(el, e); }
});
$('#import-file').addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  if (f) importFile(f);
  e.target.value = '';
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if ($('#reader').classList.contains('open')) closeReader();
  else if ($('#sheet').classList.contains('open')) closeSheet();
});

/* ==========================================================
   Démarrage
   ========================================================== */
function updateDateLabel() {
  const d = new Date();
  $('#today-label').textContent = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
updateDateLabel();
go('bocal');

// Écran d'ouverture : une seule fois par ouverture de l'app
(function splash() {
  const s = $('#splash');
  if (sessionStorage.getItem('luciole-splash')) { s.remove(); return; }
  sessionStorage.setItem('luciole-splash', '1');
  setTimeout(() => { s.classList.add('hide'); setTimeout(() => s.remove(), 1000); }, 1600);
})();

// L'ambiance sonore ne peut démarrer qu'après un premier toucher (règle d'iOS)
if (db.settings.ambience) {
  const startOnce = () => { if (db.settings.ambience) startAmbience(); };
  document.addEventListener('touchend', startOnce, { once: true });
  document.addEventListener('click', startOnce, { once: true });
}

// Quand on revient sur l'app après minuit, la date et « la phrase du jour » changent
let lastDay = todayStr();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (todayStr() !== lastDay) { lastDay = todayStr(); updateDateLabel(); render(true); }
});

// Mode hors ligne
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
