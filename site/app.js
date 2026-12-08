// Uau! — the kids' fun-facts cards. Everything a child does here (stars, seen cards,
// profiles) stays on this tablet. New cards arrive every morning in data/cards.json.
{
const ICON = {
  football:'<circle cx="60" cy="60" r="48" fill="#fff"/><polygon points="60,40 79,54 72,76 48,76 41,54" fill="#1b1b22"/><path d="M60 40V13M79 54l25-8M72 76l15 21M48 76L33 97M41 54l-25-8" stroke="#1b1b22" stroke-width="4" stroke-linecap="round"/>',
  gymnastics:'<path d="M34 94C12 70 38 38 62 50s34 42 12 48-30-36-4-62 32-12 34-6" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M20 106l14-14" stroke="#1b1b22" stroke-width="8" stroke-linecap="round"/>',
  animals:'<g fill="#fff"><ellipse cx="60" cy="78" rx="27" ry="22"/><ellipse cx="29" cy="49" rx="10" ry="13"/><ellipse cx="49" cy="31" rx="10" ry="13"/><ellipse cx="71" cy="31" rx="10" ry="13"/><ellipse cx="91" cy="49" rx="10" ry="13"/></g>',
  space:'<circle cx="60" cy="60" r="31" fill="#fff"/><ellipse cx="60" cy="60" rx="54" ry="13" fill="none" stroke="#ffd23f" stroke-width="7" transform="rotate(-20 60 60)"/><g fill="#fff"><circle cx="18" cy="20" r="3"/><circle cx="102" cy="98" r="4"/><circle cx="98" cy="18" r="2.5"/><circle cx="22" cy="100" r="2"/></g>',
  body:'<path d="M60 102C18 75 10 52 21 35s35-16 39 5c4-21 28-21 39-5s3 40-39 67z" fill="#fff"/><path d="M26 62h19l6-12 8 24 6-12h28" fill="none" stroke="#d63a3a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  dinos:'<g fill="#fff"><ellipse cx="60" cy="86" rx="21" ry="18"/><ellipse cx="33" cy="48" rx="9" ry="24" transform="rotate(-24 33 48)"/><ellipse cx="60" cy="34" rx="9" ry="27"/><ellipse cx="87" cy="48" rx="9" ry="24" transform="rotate(24 87 48)"/></g>',
  earth:'<path d="M12 92L48 32l20 32 11-15 29 43z" fill="#fff"/><path d="M48 32l-9 15 9-4 9 6z" fill="#cfe3ff"/><path d="M6 102c10-8 20-8 30 0s20 8 30 0 20-8 30 0 14 6 20 3" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>',
  tiny:'<circle cx="60" cy="66" r="34" fill="#fff"/><path d="M60 34v66" stroke="#1b1b22" stroke-width="4"/><circle cx="60" cy="34" r="14" fill="#1b1b22"/><g fill="#1b1b22"><circle cx="44" cy="58" r="6"/><circle cx="76" cy="58" r="6"/><circle cx="46" cy="82" r="5"/><circle cx="74" cy="82" r="5"/></g><path d="M53 22l-8-10M67 22l8-10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  ocean:'<path d="M14 58c20-28 54-30 76 0-22 30-56 28-76 0z" fill="#fff"/><path d="M88 58l20-17v34z" fill="#fff"/><circle cx="36" cy="54" r="5" fill="#1b1b22"/><path d="M10 98c10-6 20-6 30 0s20 6 30 0 20-6 30 0" fill="none" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>',
  inventions:'<path d="M60 14a30 30 0 0 0-17 55c4 3 6 8 6 13h22c0-5 2-10 6-13a30 30 0 0 0-17-55z" fill="#fff"/><rect x="48" y="87" width="24" height="8" rx="3" fill="#ffd23f"/><rect x="50" y="98" width="20" height="7" rx="3" fill="#ffd23f"/><path d="M52 58l8 10 8-10" fill="none" stroke="#7c55cf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  history:'<path d="M60 20l48 80H12z" fill="#fff"/><path d="M60 20l14 80h34z" fill="#000" opacity=".12"/><circle cx="96" cy="28" r="10" fill="#ffd23f"/>',
  food:'<path d="M60 40c-10-8-36-8-38 20-2 26 18 46 30 44 4 0 5-2 8-2s4 2 8 2c12 2 32-18 30-44-2-28-28-28-38-20z" fill="#fff"/><path d="M60 40c0-10 4-18 12-22" stroke="#1b1b22" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M66 28c8-8 20-8 24-4-6 8-16 10-24 4z" fill="#ffd23f"/>',
  plants:'<path d="M22 98C18 52 48 18 100 18c2 48-28 82-78 80z" fill="#fff"/><path d="M22 98L80 40" stroke="#4d7c0f" stroke-width="5" stroke-linecap="round"/>',
  records:'<path d="M38 18h44v22a22 22 0 0 1-44 0z" fill="#fff"/><path d="M38 26H22c0 18 10 24 18 24M82 26h16c0 18-10 24-18 24" fill="none" stroke="#fff" stroke-width="6"/><rect x="54" y="62" width="12" height="18" fill="#fff"/><rect x="38" y="80" width="44" height="12" rx="3" fill="#ffd23f"/>',
  brain:'<path d="M10 60c26-34 74-34 100 0-26 34-74 34-100 0z" fill="#fff"/><circle cx="60" cy="60" r="18" fill="#6d28d9"/><circle cx="60" cy="60" r="8" fill="#1b1b22"/><circle cx="54" cy="54" r="4" fill="#fff"/>',
  home:'<path d="M22 58L60 26l38 32v42H22z" fill="#fff"/><rect x="50" y="72" width="20" height="28" fill="#15803d"/><path d="M14 60L60 20l46 40" fill="none" stroke="#ffd23f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
  star:'<path d="M60 12l14 30 33 4-24 22 6 33-29-16-29 16 6-33-24-22 33-4z" fill="#fff"/>'
};
const STAR = '<svg viewBox="0 0 24 24" width="32" height="32"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z"/></svg>';
const SPK = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const STOP = '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';

const UI = {
  he: {logo:'וואו!',listen:'הַקְשִׁיבוּ',stop:'עִצְרוּ',slow:'לְאַט',all:'הַכֹּל',favs:'אֲהוּבִים',sur:'הַפְתָּעָה!',nw:'חָדָשׁ',fav:'כוכב',
    nofav:'עוֹד אֵין כַּרְטִיסִים אֲהוּבִים. לַחֲצוּ עַל הַכּוֹכָב בַּכַּרְטִיס.',none:'אין כרטיסים עדיין.',
    who:'מִי קוֹרֵא?',name:'שם',small:'גיל 5 עד 7',big:'גיל 8 עד 10',add:'הוספה',save:'יוצאים לדרך!',
    grown:'למבוגרים',cards:'כרטיסים',updated:'עדכון אחרון',newToday:'חדשים היום',voice:'הקראה',voiceFile:'כרטיסים עם קול מוקלט',
    switchKid:'החלפת ילד או הוספת ילד',novoice:'אין בטאבלט קול בעברית לכרטיסים בלי הקלטה. בהגדרות: נגישות ← הקראת טקסט ← Google ← התקנת נתוני קול ← עברית.',
    nospeech:'הדפדפן הזה לא יודע להקריא. פתחו ב-Chrome.',source:'מקור'},
  pt: {logo:'Uau!',listen:'Ouvir',stop:'Parar',slow:'Devagar',all:'Tudo',favs:'Favoritos',sur:'Surpresa!',nw:'Novo',fav:'Estrela',
    nofav:'Ainda não tens favoritos. Toca na estrela de um cartão.',none:'Ainda não há cartões.',
    who:'Quem está a ler?',name:'Nome',small:'5 a 7 anos',big:'8 a 10 anos',add:'Adicionar',save:'Vamos!',
    grown:'Para os pais',cards:'cartões',updated:'Última atualização',newToday:'novos hoje',voice:'Leitura',voiceFile:'cartões com voz gravada',
    switchKid:'Mudar de criança ou adicionar',novoice:'Este tablet não tem voz em português de Portugal. Definições › Acessibilidade › Texto para voz › Google › Instalar dados de voz › Português (Portugal).',
    nospeech:'Este navegador não lê em voz alta. Abre no Chrome.',source:'Fonte'}
};

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const P = Object.assign({lang:'he', nik:true, slow:false, cat:'all'}, store.get('uau-prefs', {}));
const savePrefs = () => store.set('uau-prefs', P);
let profiles = store.get('uau-profiles', []);
let me = profiles.find(p => p.id === store.get('uau-cur', '')) || null;
let mine = {seen:[], favs:[]};
let seen = new Set(), favs = new Set();
const loadMine = () => { mine = store.get('uau-p-' + (me ? me.id : 'x'), {seen:[], favs:[]}); seen = new Set(mine.seen); favs = new Set(mine.favs); };
const saveMine = () => { if (!me) return; mine.seen = [...seen]; mine.favs = [...favs]; store.set('uau-p-' + me.id, mine); };

const $ = id => document.getElementById(id);
const deck = $('deck');
const strip = s => String(s || '').replace(/[֑-ֽֿ-ׇ]/g, '');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ui = k => { const s = UI[P.lang][k]; return P.lang === 'he' && !P.nik ? strip(s) : s; };
const safeHref = u => /^https:\/\//.test(String(u || '')) ? u : '';
const safePath = u => /^(img|audio)\/[\w.-]+$/.test(String(u || '')) ? u : '';

let CARDS = [], TOPICS = [], RUNS = [], order = [], list = [], cur = 0;
const topicOf = k => TOPICS.find(t => t.key === k) || {key:k, he:k, pt:k, color:'#7c55cf'};
const textOf = c => P.lang === 'pt' ? c.pt : (P.nik && c.hn ? c.hn : c.he);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

// Unseen cards first, newest first; then the ones already seen. Fixed for the visit,
// so a card does not jump away while it is being read.
function buildOrder() {
  const band = me ? me.band : 'big';
  const pool = CARDS.map((c, i) => ({c, i})).filter(x => x.c.age === band || x.c.age === 'all');
  const by = (a, b) => (b.c.at || '').localeCompare(a.c.at || '') || b.i - a.i;
  order = [...pool.filter(x => !seen.has(x.c.id)).sort(by), ...pool.filter(x => seen.has(x.c.id)).sort(by)].map(x => x.c);
}
function ids() {
  if (P.cat === 'all') return order;
  if (P.cat === 'favs') return order.filter(c => favs.has(c.id));
  return order.filter(c => c.topic === P.cat);
}

function cardHTML(c, pos) {
  const t = topicOf(c.topic), x = textOf(c), lang = P.lang;
  const img = c.img && safePath(c.img.src);
  const art = img
    ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` + (safeHref(c.img.href) ? `<a class="credit" href="${esc(c.img.href)}" target="_blank" rel="noopener">Wikipedia</a>` : '')
    : `<svg viewBox="0 0 120 120" aria-hidden="true">${ICON[c.topic] || ICON.star}</svg>`;
  const tname = lang === 'he' && !P.nik ? strip(t.he) : t[lang];
  return `<article class="card" style="--k:${esc(t.color)}" data-id="${esc(c.id)}" data-pos="${pos}" lang="${lang}">
  <div class="art${img ? ' photo' : ''}">${art}<span class="tag">${esc(tname)}</span>${seen.has(c.id) ? '' : `<span class="new">${esc(ui('nw'))}</span>`}
  <button class="fav" data-act="fav" aria-pressed="${favs.has(c.id)}" aria-label="${esc(strip(UI[lang].fav))}">${STAR}</button></div>
  <div class="txt"><h2>${esc(x[0])}</h2><p>${esc(x[1])}</p>
  <div class="row"><button class="play" data-act="play">${playing === c.id ? STOP : SPK}<span>${esc(ui(playing === c.id ? 'stop' : 'listen'))}</span></button>
  <button class="slow" data-act="slow" aria-pressed="${P.slow}">${esc(ui('slow'))}</button></div></div></article>`;
}

function render(keepId) {
  const he = P.lang === 'he';
  document.documentElement.lang = P.lang; document.documentElement.dir = he ? 'rtl' : 'ltr';
  $('logo').textContent = UI[P.lang].logo;
  $('lhe').setAttribute('aria-pressed', he); $('lpt').setAttribute('aria-pressed', !he);
  $('nik').hidden = !he; $('nik').setAttribute('aria-pressed', P.nik); $('nik').textContent = P.nik ? 'נִקּוּד' : 'ניקוד';
  $('who').hidden = !me; if (me) $('who').textContent = me.name;
  $('sur').textContent = ui('sur');
  const inBand = order;
  const unseenBy = k => inBand.filter(c => c.topic === k && !seen.has(c.id)).length;
  const keys = [...new Set(inBand.map(c => c.topic))];
  const chips = [['all', ui('all'), '#1b1b22', inBand.filter(c => !seen.has(c.id)).length],
    ...TOPICS.filter(t => keys.includes(t.key)).map(t => [t.key, he && !P.nik ? strip(t.he) : t[P.lang], t.color, unseenBy(t.key)]),
    ...keys.filter(k => !TOPICS.find(t => t.key === k)).map(k => [k, k, '#7c55cf', unseenBy(k)]),
    ['favs', ui('favs'), '#c99700', 0]];
  $('chips').innerHTML = chips.map(([k, label, col, n]) =>
    `<button class="chip" data-cat="${esc(k)}" style="--k:${esc(col)}" aria-pressed="${P.cat === k}"><i></i>${esc(label)}${n ? `<b>${n}</b>` : ''}</button>`).join('');
  list = ids();
  deck.innerHTML = list.length ? list.map((c, p) => cardHTML(c, p)).join('') :
    `<div class="empty">${esc(P.cat === 'favs' ? ui('nofav') : ui('none'))}</div>`;
  let p = keepId != null ? list.findIndex(c => c.id === keepId) : 0; if (p < 0) p = 0; cur = p;
  const el = deck.children[p]; if (el && el.classList.contains('card')) el.scrollIntoView({behavior:'instant', inline:'start', block:'nearest'});
  observe(); update(); grownUp();
}

let io = null;
function observe() {
  if (io) io.disconnect();
  io = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) {
    const p = +e.target.dataset.pos; if (p !== cur) { cur = p; stopAll(); }
    const id = e.target.dataset.id; if (!seen.has(id)) { seen.add(id); saveMine(); }
    update();
  } }, {root: deck, threshold: .6});
  deck.querySelectorAll('.card').forEach(c => io.observe(c));
}
function update() {
  $('count').textContent = list.length ? `${cur + 1} / ${list.length}` : '';
  $('prev').disabled = cur <= 0; $('next').disabled = cur >= list.length - 1; $('sur').disabled = list.length < 2;
}
function go(p, pop) {
  if (p < 0 || p >= list.length) return;
  const el = deck.children[p]; if (!el) return;
  el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', inline:'start', block:'nearest'});
  if (pop) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
}

// ---------- listening: the recorded voice when there is one, else the tablet's own voice ----------
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const player = new Audio();
let playing = null, watch = null;
function pickVoice(lang) {
  if (!synth) return null; const vs = synth.getVoices();
  return lang === 'he' ? vs.find(v => /^(he|iw)([-_]|$)/i.test(v.lang)) || null : vs.find(v => /^pt[-_]PT/i.test(v.lang)) || null;
}
function setPlaying(id) {
  playing = id;
  deck.querySelectorAll('.card').forEach(c => { const on = c.dataset.id === id, b = c.querySelector('.play');
    if (b) b.innerHTML = `${on ? STOP : SPK}<span>${esc(ui(on ? 'stop' : 'listen'))}</span>`; });
  clearInterval(watch);
  if (id != null && !player.src) watch = setInterval(() => { if (synth && !synth.speaking && !synth.pending) setPlaying(null); }, 700);
}
function stopAll() {
  if (synth) synth.cancel();
  player.pause(); player.removeAttribute('src');
  if (playing != null) setPlaying(null);
}
player.addEventListener('ended', () => { player.removeAttribute('src'); setPlaying(null); });
player.addEventListener('error', () => { if (playing) { const id = playing; player.removeAttribute('src'); speakDevice(CARDS.find(c => c.id === id)); } });
function speakDevice(c) {
  if (!synth || !c) { setPlaying(null); return; }
  synth.cancel();
  const x = P.lang === 'pt' ? c.pt : c.he, v = pickVoice(P.lang);
  const parts = (strip(x[0]) + '. ' + strip(x[1])).replace(/([?!])\./g, '$1').split(/(?<=[.!?])\s+/).filter(Boolean);
  parts.forEach(s => { const u = new SpeechSynthesisUtterance(s); u.lang = P.lang === 'he' ? 'he-IL' : 'pt-PT'; if (v) u.voice = v; u.rate = P.slow ? .72 : .92; synth.speak(u); });
  setPlaying(c.id);
}
function listen(id) {
  if (playing === id) { stopAll(); return; }
  stopAll();
  const c = CARDS.find(x => x.id === id); if (!c) return;
  const file = c.au && safePath(c.au[P.lang]);
  if (file) {
    player.src = file; player.playbackRate = P.slow ? .8 : 1;
    setPlaying(id);
    player.play().catch(() => { player.removeAttribute('src'); speakDevice(c); });
  } else speakDevice(c);
}
if (synth) { synth.onvoiceschanged = () => grownUp(); synth.getVoices(); }

// ---------- for grown-ups: what the daily run did ----------
function grownUp() {
  const he = P.lang === 'he', u = UI[P.lang];
  $('grownT').textContent = u.grown;
  const last = RUNS[RUNS.length - 1];
  const made = CARDS.filter(c => c.at === today()).length;
  const withVoice = CARDS.filter(c => c.au && c.au[P.lang]).length;
  const lines = [
    `${CARDS.length} ${u.cards} · ${made} ${u.newToday}`,
    last ? `${u.updated}: ${new Date(last.at).toLocaleString(he ? 'he-IL' : 'pt-PT')}` : '',
    `${u.voice}: ${withVoice} ${u.voiceFile}`,
    !synth ? u.nospeech : (synth.getVoices().length && !pickVoice(P.lang) ? u.novoice : ''),
    ...(last ? last.notes || [] : [])
  ].filter(Boolean);
  $('grownBody').innerHTML = lines.map(l => `<p>${esc(l)}</p>`).join('') + `<button id="switchKid">${esc(u.switchKid)}</button>`;
  $('switchKid').onclick = showWho;
}

// ---------- who is reading ----------
let newBand = null;
function showWho() {
  stopAll();
  const u = UI[P.lang];
  document.documentElement.lang = P.lang; document.documentElement.dir = P.lang === 'he' ? 'rtl' : 'ltr';
  $('whoTitle').textContent = strip(u.who);
  $('whoList').innerHTML = profiles.map(p => `<div class="kid"><button class="pick" data-id="${esc(p.id)}">${esc(p.name)}<small>${esc(u[p.band])}</small></button><button class="del" data-del="${esc(p.id)}" aria-label="×">×</button></div>`).join('');
  $('whoName').placeholder = u.name;
  const [a, b] = $('whoAges').children; a.textContent = u.small; b.textContent = u.big;
  $('whoSave').textContent = profiles.length ? u.add : u.save;
  checkAdd();
  $('whoScreen').hidden = false;
}
function checkAdd() {
  $('whoAges').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.band === newBand));
  $('whoSave').disabled = !($('whoName').value.trim() && newBand);
}
function choose(id) {
  me = profiles.find(p => p.id === id); store.set('uau-cur', id);
  loadMine(); buildOrder(); P.cat = 'all'; savePrefs();
  $('whoScreen').hidden = true; render(null);
}
$('whoAges').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; newBand = b.dataset.band; checkAdd(); });
$('whoName').addEventListener('input', checkAdd);
$('whoAdd').addEventListener('submit', e => {
  e.preventDefault(); const name = $('whoName').value.trim(); if (!name || !newBand) return;
  const p = {id: 'k' + Date.now().toString(36), name, band: newBand};
  profiles.push(p); store.set('uau-profiles', profiles);
  $('whoName').value = ''; newBand = null; choose(p.id);
});
$('whoList').addEventListener('click', e => {
  const pick = e.target.closest('.pick'), del = e.target.closest('.del');
  if (pick) choose(pick.dataset.id);
  if (del) {
    const b = del;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = '×'; }, 2500); return; }
    profiles = profiles.filter(p => p.id !== b.dataset.del); store.set('uau-profiles', profiles);
    try { localStorage.removeItem('uau-p-' + b.dataset.del); } catch (err) {}
    if (me && me.id === b.dataset.del) me = null;
    showWho();
  }
});

// ---------- events ----------
deck.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const card = b.closest('.card'); const id = card ? card.dataset.id : null;
  if (b.dataset.act === 'play') listen(id);
  else if (b.dataset.act === 'slow') {
    P.slow = !P.slow; savePrefs(); deck.querySelectorAll('.slow').forEach(x => x.setAttribute('aria-pressed', P.slow));
    player.playbackRate = P.slow ? .8 : 1;
    if (playing != null && !player.src) { const p = playing; stopAll(); listen(p); }
  } else if (b.dataset.act === 'fav') {
    favs.has(id) ? favs.delete(id) : favs.add(id); saveMine();
    b.setAttribute('aria-pressed', favs.has(id));
    if (P.cat === 'favs' && !favs.has(id)) { stopAll(); const n = list[cur + 1] || list[cur - 1]; render(n ? n.id : null); }
  }
});
$('chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; stopAll(); P.cat = b.dataset.cat; savePrefs(); render(null); deck.scrollLeft = 0; });
const setLang = l => { if (P.lang === l) return; stopAll(); const k = list[cur]; P.lang = l; savePrefs(); if (!$('whoScreen').hidden) showWho(); else render(k && k.id); };
$('lhe').addEventListener('click', () => setLang('he'));
$('lpt').addEventListener('click', () => setLang('pt'));
$('nik').addEventListener('click', () => { P.nik = !P.nik; savePrefs(); const k = list[cur]; render(k && k.id); });
$('who').addEventListener('click', showWho);
$('prev').addEventListener('click', () => go(cur - 1));
$('next').addEventListener('click', () => go(cur + 1));
$('sur').addEventListener('click', () => {
  if (list.length < 2) return;
  const all = list.map((c, p) => [c, p]).filter(([, p]) => p !== cur);
  const fresh = all.filter(([c]) => !seen.has(c.id)); const pool = fresh.length ? fresh : all;
  const [, p] = pool[Math.floor(Math.random() * pool.length)]; stopAll(); go(p, true);
});
document.addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  const rtl = document.documentElement.dir === 'rtl';
  if (e.key === 'ArrowRight') { e.preventDefault(); go(rtl ? cur - 1 : cur + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(rtl ? cur + 1 : cur - 1); }
});
window.addEventListener('resize', () => { const el = deck.children[cur]; if (el && el.classList.contains('card')) el.scrollIntoView({behavior:'instant', inline:'start', block:'nearest'}); });

// ---------- start ----------
async function getJSON(u, d) { try { const r = await fetch(u, {cache: 'no-cache'}); return r.ok ? await r.json() : d; } catch (e) { return d; } }
(async () => {
  [CARDS, TOPICS, RUNS] = await Promise.all([getJSON('data/cards.json', []), getJSON('data/topics.json', []), getJSON('data/runs.json', [])]);
  if (!Array.isArray(CARDS)) CARDS = [];
  loadMine(); buildOrder();
  if (P.cat !== 'all' && P.cat !== 'favs' && !order.some(c => c.topic === P.cat)) P.cat = 'all';
  if (!me) showWho(); else render(null);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
