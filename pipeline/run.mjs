// The daily run: finds new facts by the filters in config/filters.json, checks each one
// against Wikipedia, writes it for each age in Hebrew and Portuguese, records the Hebrew
// audio, and saves everything into site/ for the app. Started each morning by GitHub Actions.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";
import { makeLLM, QuotaError } from "./llm.mjs";
import * as wiki from "./wiki.mjs";
import { scoutPrompt, writerPrompt, parseJSON } from "./prompts.mjs";
import { checkCard, stripNikud, nikudMatches } from "./check.mjs";
import { makeSpeaker } from "./tts.mjs";

const ROOT = process.env.UAU_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..");

const readJSON = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : fallback);
const writeJSON = (f, v, pretty = true) => {
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, JSON.stringify(v, null, pretty ? 1 : 0) + "\n");
};

// Weighted draw of n topics, without repeats. Topics used in the last few cards of this
// age count for less, so the feed keeps changing subject.
export function pickTopics(topics, band, recentTopics, n, rnd = Math.random) {
  const pool = topics.map((t) => {
    const recent = recentTopics.filter((k) => k === t.key).length;
    return { t, w: t.weight * (band.boost?.[t.key] || 1) * 0.5 ** recent };
  });
  const out = [];
  while (out.length < n && pool.length) {
    const total = pool.reduce((s, x) => s + x.w, 0);
    let r = rnd() * total;
    let i = 0;
    for (; i < pool.length - 1; i++) if ((r -= pool[i].w) <= 0) break;
    out.push(pool.splice(i, 1)[0].t);
  }
  return out;
}

const forBand = (c, band) => c.age === band || c.age === "all";
const newId = (date, band, taken) => {
  let id;
  do id = `${date.replace(/-/g, "")}-${band[0]}-${randomBytes(2).toString("hex")}`;
  while (taken.has(id));
  taken.add(id);
  return id;
};

async function findSource(idea) {
  const tried = new Set();
  const titles = [];
  if (idea.wikipedia) titles.push(idea.wikipedia);
  for (const t of titles) {
    tried.add(t);
    const p = await wiki.page(t).catch(() => null);
    if (p) return p;
  }
  if (idea.query) {
    for (const t of await wiki.search(idea.query, 2).catch(() => [])) {
      if (tried.has(t)) continue;
      const p = await wiki.page(t).catch(() => null);
      if (p) return p;
    }
  }
  return null;
}

// The run saves what it has before GitHub's time limit: no new work starts after this.
const STARTED = Date.now();
const LIMIT_MS = Number(process.env.RUN_MINUTES || 32) * 60_000;
export const timeIsUp = () => Date.now() - STARTED > LIMIT_MS;

async function makeForBand({ bandKey, want, config, cards, llm, today, ids, run, log }) {
  const band = config.ages[bandKey];
  const topicKeys = config.topics.map((t) => t.key);
  const mine = cards.filter((c) => forBand(c, bandKey));
  const recentTopics = mine.slice(-8).map((c) => c.topic);
  const chosen = pickTopics(config.topics, band, recentTopics, Math.min(6, config.topics.length));
  const recent = cards.slice(-250).map((c) => c.idea || c.pt?.[0]).filter(Boolean);

  const made = [];
  const earlier = [...recent];
  // Up to two rounds: if the first ideas do not give enough good cards, ask for more.
  for (let round = 0; round < 2 && made.length < want && !timeIsUp(); round++) {
    const need = want - made.length;
    const scout = scoutPrompt({ band, topics: chosen, avoid: config.avoid, recent: earlier.slice(-250), count: need * 2 + 2 });
    const ideas = (parseJSON((await llm.complete(scout)).text).ideas || []).filter(
      (i) => i && i.idea && topicKeys.includes(i.topic) && !earlier.includes(i.idea),
    );
    log(`[${bandKey}] round ${round + 1}: ${ideas.length} ideas (${chosen.map((t) => t.key).join(", ")})`);

    const items = [];
    for (const idea of ideas) {
      if (items.length >= need * 2) break;
      earlier.push(idea.idea); // never propose the same idea twice, even if it fails
      const source = await findSource(idea);
      if (!source) {
        run.rejected.push({ band: bandKey, idea: idea.idea, reason: "no Wikipedia article found" });
        continue;
      }
      items.push({ ...idea, source, text: wiki.relevantText(source.text, `${idea.idea} ${idea.query || ""}`) });
    }
    const accepted = made.map((c) => c.idea);
    for (let i = 0; i < items.length && made.length < want && !timeIsUp(); i += 4) {
      const batch = items.slice(i, i + 4);
      let reply;
      try {
        reply = parseJSON((await llm.complete(writerPrompt({ band, items: batch, avoid: config.avoid, topicKeys }))).text).cards || [];
      } catch (e) {
        if (e instanceof QuotaError) throw e;
        run.notes.push(`writer failed: ${String(e.message).slice(0, 160)}`);
        continue;
      }
      for (const c of reply) {
        const it = batch[(Number(c?.n) || 0) - 1];
        if (!it || made.length >= want) continue;
        const verdict = checkCard(c, { sourceText: it.source.text, band, minWow: config.minWow, earlierIdeas: [...recent, ...accepted], topics: topicKeys });
        if (!verdict.ok) {
          run.rejected.push({ band: bandKey, idea: c?.idea || it.idea, reason: verdict.reason });
          continue;
        }
        const card = {
          id: newId(today, bandKey, ids),
          at: today,
          age: bandKey,
          topic: c.topic,
          idea: String(c.idea || it.idea).slice(0, 300),
          he: [c.he.title.trim(), c.he.text.trim()],
          hn: verdict.nikud ? [verdict.nikud.title.trim(), verdict.nikud.text.trim()] : null,
          pt: [c.pt.title.trim(), c.pt.text.trim()],
          au: {},
          img: null,
          src: { title: it.source.title, url: it.source.url },
          quote: String(c.quote).slice(0, 600),
          wow: Number(c.wow),
          origin: "daily",
        };
        if (config.images && !it.person) {
          const pic = await wiki.picture(it.source.title).catch(() => null);
          if (pic) {
            const name = `img/${card.id}.${pic.ext}`;
            mkdirSync(join(ROOT, "site", "img"), { recursive: true });
            writeFileSync(join(ROOT, "site", name), pic.buf);
            card.img = { src: name, href: pic.href };
          }
        }
        made.push(card);
        accepted.push(card.idea);
      }
    }
  }
  log(`[${bandKey}] ${made.length} new cards`);
  return made;
}

// The starter cards' plain Hebrew was made by removing the vowels, which leaves short
// spellings (לקפץ, שניה). Once, the AI rewrites them in normal full spelling.
async function fixSeedSpelling({ cards, llm, run, log }) {
  const todo = cards.filter((c) => c.origin === "seed" && c.hn && !c.spelled);
  if (!todo.length) return;
  const system = `You convert Hebrew text with nikud into standard modern Hebrew spelling without nikud (כתיב מלא, as in Israeli newspapers): add ו and י where full spelling needs them, remove all vowel marks, change nothing else.
Reply with JSON only: {"items":[{"id":"","title":"","text":""}]}`;
  const user = todo.map((c) => JSON.stringify({ id: c.id, title: c.hn[0], text: c.hn[1] })).join("\n");
  const items = parseJSON((await llm.complete({ system, user })).text).items || [];
  let n = 0;
  for (const it of items) {
    const c = todo.find((x) => x.id === it?.id);
    if (!c || !it.title || !it.text) continue;
    const plain = `${it.title} ${it.text}`;
    if (/[\u0591-\u05C7]/.test(plain) || !nikudMatches(plain, `${c.hn[0]} ${c.hn[1]}`)) continue;
    c.he = [it.title.trim(), it.text.trim()];
    c.spelled = true;
    n++;
  }
  log(`Starter cards respelled: ${n} of ${todo.length}`);
}

async function makeAudio({ config, cards, env, run, log, save = () => {} }) {
  const langs = ["he", "pt"].filter((l) => config.audio?.[l] === "gemini");
  if (!langs.length || !env.GEMINI_API_KEY) return;
  const speaker = makeSpeaker(env.GEMINI_API_KEY, config.audio.voice || "Kore");
  // Newest cards first, so today's cards get their voice before the backlog.
  const jobs = [];
  for (const c of [...cards].reverse()) for (const l of langs) if (!c.au?.[l]) jobs.push([c, l]);
  let failures = 0;
  for (const [c, l] of jobs.slice(0, config.audio.maxPerRun ?? 12)) {
    if (timeIsUp()) {
      run.notes.push("time limit reached; more voices next run");
      break;
    }
    const text = (l === "he" ? [c.he[0], c.he[1]] : [c.pt[0], c.pt[1]]).map(stripNikud).join("\n");
    const name = `audio/${c.id}-${l}.ogg`;
    mkdirSync(join(ROOT, "site", "audio"), { recursive: true });
    try {
      await speaker.speak(l, text, join(ROOT, "site", name));
      c.au = { ...(c.au || {}), [l]: name };
      run.audio++;
      save();
    } catch (e) {
      if (e instanceof QuotaError) {
        run.notes.push("voices: free allowance used up for today; the rest get their voice tomorrow");
        break;
      }
      run.notes.push(`voice failed for ${c.id}: ${String(e.message).slice(0, 120)}`);
      if (++failures >= 3) break;
    }
  }
  log(`Audio: ${run.audio} recorded (${speaker.used.join(", ") || "none"})`);
}

export async function main({ env = process.env, now = new Date(), log = console.log } = {}) {
  const config = readJSON(join(ROOT, "config", "filters.json"));
  const cardsFile = join(ROOT, "site", "data", "cards.json");
  const runsFile = join(ROOT, "site", "data", "runs.json");
  const cards = readJSON(cardsFile, []);
  const ids = new Set(cards.map((c) => c.id));
  const today = now.toISOString().slice(0, 10);
  const run = { at: now.toISOString(), made: { small: 0, big: 0 }, audio: 0, ai: "", notes: [], rejected: [] };

  writeJSON(
    join(ROOT, "site", "data", "topics.json"),
    config.topics.map(({ key, he, pt, color }) => ({ key, he, pt, color })),
  );

  // Saved as it goes, so cards made before any interruption are kept.
  const save = () => writeJSON(cardsFile, cards);
  const llm = makeLLM(env);
  if (!llm) {
    run.notes.push("No GEMINI_API_KEY secret yet, so no new cards were made.");
  } else {
    const daily = cards.filter((c) => c.origin === "daily").length;
    const asked = Number(env.CARDS) || 0;
    for (const bandKey of Object.keys(config.ages)) {
      if (timeIsUp()) {
        run.notes.push("time limit reached; more cards next run");
        break;
      }
      let want = asked || config.cardsPerRun[bandKey] || 3;
      if (!asked && daily < 16) want *= 2; // first days: fill the library faster
      try {
        const made = await makeForBand({ bandKey, want, config, cards, llm, today, ids, run, log });
        cards.push(...made);
        run.made[bandKey] = made.length;
        if (made.length) save();
      } catch (e) {
        if (e instanceof QuotaError) {
          run.notes.push(`AI: free allowance used up (${String(e.message).slice(0, 140)})`);
          break;
        }
        run.notes.push(`[${bandKey}] ${String(e.message).slice(0, 200)}`);
        log(e);
      }
    }
    run.ai = llm.name;
  }

  if (llm && !timeIsUp()) {
    try {
      await fixSeedSpelling({ cards, llm, run, log });
      save();
    } catch (e) {
      run.notes.push(`respelling: ${String(e.message).slice(0, 160)}`);
    }
  }

  try {
    await makeAudio({ config, cards, env, run, log, save });
  } catch (e) {
    run.notes.push(`audio: ${String(e.message).slice(0, 200)}`);
  }

  writeJSON(cardsFile, cards);
  const runs = readJSON(runsFile, []);
  runs.push({ ...run, rejected: run.rejected.slice(0, 30), total: cards.length });
  writeJSON(runsFile, runs.slice(-40));
  log(`Done: ${run.made.small} small + ${run.made.big} big cards, ${run.audio} audio, ${cards.length} in total.`);
  for (const n of run.notes) log(`  note: ${n}`);
  for (const r of run.rejected.slice(0, 20)) log(`  rejected (${r.band}): ${String(r.idea).slice(0, 70)} (${r.reason})`);
  return run;
}

if (import.meta.url === `file://${process.argv[1]}`)
  main().catch((e) => {
    // Never block the deploy: the app keeps working with the cards it has.
    console.error(e);
    process.exit(0);
  });
