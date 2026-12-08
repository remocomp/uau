// Checks done by code, not by the AI. A card that fails one of them is not published.

// ---------- the fact must really be in the article ----------

export const norm = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// True if the quote occurs in the text, allowing small differences in punctuation
// or a dropped word (80% of 5-word windows must match).
export function quoteInText(quote, text) {
  const words = norm(quote).split(" ").filter(Boolean);
  if (words.length < 8) return false;
  const hay = ` ${norm(text)} `;
  let hits = 0;
  let total = 0;
  for (let i = 0; i + 5 <= words.length; i++) {
    total++;
    if (hay.includes(` ${words.slice(i, i + 5).join(" ")} `)) hits++;
  }
  return total > 0 && hits / total >= 0.8;
}

// ---------- Hebrew ----------

export const stripNikud = (s) => String(s ?? "").replace(/[֑-ֽֿ-ׇ]/g, "");
const heLetters = (s) => stripNikud(s).replace(/[^א-ת]/g, "");
export const isHebrew = (s) => (String(s).match(/[א-ת]/g) || []).length > String(s).replace(/\s/g, "").length * 0.6;

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 40) return Infinity;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

// The vowelled version must be the same text as the plain one (full spelling may drop
// a few ו/י, nothing more), and must actually carry vowel marks.
export function nikudMatches(plain, vowelled) {
  const a = heLetters(plain);
  const b = heLetters(vowelled);
  if (!a || !b) return false;
  const marks = (String(vowelled).match(/[ְ-ׇּׁׂ]/g) || []).length;
  if (marks < b.length * 0.6) return false;
  return editDistance(a, b) <= Math.max(3, Math.round(a.length * 0.08));
}

// ---------- European Portuguese, not Brazilian ----------

const BR_WORDS = /(?<!\p{L})(ônibus|onibus|trem|trens|tela|celular|banheiro|geladeira|café da manhã|time de futebol|goleiro|goleiros|esporte|esportes|sorvete|suco|xícara|garoto|garota|moleque|pra|você)(?!\p{L})/iu;
const BR_GERUND = /(?<!\p{L})(estou|está|estás|estão|estava|estavam|estamos|ficou|fica|ficam|continua|continuam|vai|vão)\s+\p{L}+(ando|endo|indo)(?!\p{L})/iu;

export function brazilianisms(s) {
  const out = [];
  const w = String(s).match(BR_WORDS);
  if (w) out.push(w[0]);
  const g = String(s).match(BR_GERUND);
  if (g) out.push(g[0]);
  return out;
}

// ---------- nothing that should not be in front of a small child ----------

const UNSAFE = [
  /(^|[\s"'(])(מוות|מת|מתה|מתו|מתים|הרג|הרגו|נהרג|נהרגו|להרוג|דם|מלחמה|מלחמות|נשק|רובה|פצצה|גופה)(?=$|[\s.,!?;:"')])/,
  /(?<!\p{L})(morte|morrer|morreu|morreram|morto|mortos|matar|matou|mataram|sangue|guerra|guerras|arma|armas|bomba|cadáver)(?!\p{L})/iu,
];
// Place names that only look alarming ("Mar Morto" is the Dead Sea).
const HARMLESS = /mar morto/gi;
export const unsafeWord = (s) => UNSAFE.some((re) => re.test(stripNikud(s).replace(HARMLESS, "")));

// ---------- duplicates ----------

const STOP = new Set("a an the of to in on for and or is are was be can it its that this with from by as at how why what when who".split(" "));
const terms = (s) =>
  new Set(
    norm(s)
      .split(" ")
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map((w) => w.replace(/(ies|es|s)$/, "")),
  );
export function similarity(a, b) {
  const A = terms(a);
  const B = terms(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / Math.min(A.size, B.size);
}
export const findDuplicate = (idea, earlier, threshold = 0.6) => earlier.find((t) => similarity(idea, t) >= threshold) || null;

// ---------- the whole gate for one written card ----------

const words = (s) => String(s ?? "").trim().split(/\s+/).filter(Boolean).length;

export function checkCard(c, { sourceText, band, minWow, earlierIdeas, topics }) {
  if (!c || c.ok === false) return { ok: false, reason: c?.reason || "the writer said the article does not support it" };
  if (c.safe !== true) return { ok: false, reason: "not right for this age" };
  if (!(Number(c.wow) >= minWow)) return { ok: false, reason: `wow ${c.wow} below ${minWow}` };
  if (!topics.includes(c.topic)) return { ok: false, reason: `unknown topic ${c.topic}` };
  if (!sourceText || !quoteInText(c.quote, sourceText)) return { ok: false, reason: "quote not found in the article" };
  const he = c.he || {};
  const pt = c.pt || {};
  for (const [k, v] of Object.entries({ "he.title": he.title, "he.text": he.text, "pt.title": pt.title, "pt.text": pt.text }))
    if (!v || String(v).trim().length < 3) return { ok: false, reason: `missing ${k}` };
  if (!isHebrew(he.title + he.text)) return { ok: false, reason: "Hebrew text is not in Hebrew" };
  for (const [k, v] of Object.entries({ he: he.text, pt: pt.text })) {
    const n = words(v);
    if (n < 10 || n > band.maxWords + 12) return { ok: false, reason: `${k} text is ${n} words` };
  }
  if (words(he.title) > 9 || words(pt.title) > 10) return { ok: false, reason: "title too long" };
  const br = brazilianisms(`${pt.title} ${pt.text}`);
  if (br.length) return { ok: false, reason: `Brazilian Portuguese: ${br.join(", ")}` };
  if (unsafeWord(`${he.title} ${he.text}`) || unsafeWord(`${pt.title} ${pt.text}`)) return { ok: false, reason: "a word not for small children" };
  const dup = findDuplicate(c.idea || pt.title, earlierIdeas);
  if (dup) return { ok: false, reason: `repeats "${dup}"` };
  const hn = c.heNikud && nikudMatches(`${he.title} ${he.text}`, `${c.heNikud.title} ${c.heNikud.text}`) ? c.heNikud : null;
  return { ok: true, nikud: hn };
}
