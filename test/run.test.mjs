// A whole daily run against fake Gemini and Wikipedia: cards, pictures and voices come out right.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, cpSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const root = mkdtempSync(join(tmpdir(), "uau-"));
cpSync(new URL("../config", import.meta.url), join(root, "config"), { recursive: true });
mkdirSync(join(root, "site", "data"), { recursive: true });
// Only the starter cards, so the run behaves like a first morning.
writeFileSync(join(root, "site", "data", "cards.json"), JSON.stringify(JSON.parse(readFileSync(new URL("../site/data/cards.json", import.meta.url))).filter((c) => c.origin === "seed").map((c) => ({ ...c, au: {} }))));
process.env.UAU_ROOT = root;

let hasFfmpeg = true;
try { execFileSync("ffmpeg", ["-version"], { stdio: "ignore" }); } catch { hasFfmpeg = false; }

const ARTICLE = (t) =>
  `${t} is a remarkable subject. Scientists have shown that the common octopus has three hearts and blue blood that carries oxygen well in cold water. ` +
  "Young animals learn quickly by watching others around them in the wild. ".repeat(12);

const pcm = () => {
  const n = 24000 * 1.5, b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(8000 * Math.sin(i / 8)), i * 2);
  return b.toString("base64");
};
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "content-type": "application/json" } });
const calls = { scout: 0, writer: 0, tts: 0, img: 0 };

globalThis.fetch = async (url, init = {}) => {
  url = String(url);
  if (url.includes("/models?")) return json({ models: [
    { name: "models/gemini-3.6-flash", supportedGenerationMethods: ["generateContent"] },
    { name: "models/gemini-3.8-flash-tts", supportedGenerationMethods: ["generateContent"] },
  ] });
  if (url.includes("flash-tts:generateContent")) {
    calls.tts++;
    if (calls.tts > 5) return json({ error: { message: "Quota exceeded for metric: generate_requests_per_model_per_day, limit: 10 per day" } }, 429);
    return json({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: pcm() } }] } }] });
  }
  if (url.includes("gemini-3.6-flash:generateContent")) {
    const body = JSON.parse(init.body);
    const sys = body.systemInstruction.parts[0].text;
    const user = body.contents[0].parts[0].text;
    if (sys.includes("You find fun facts")) {
      calls.scout++;
      const ideas = Array.from({ length: 10 }, (_, i) => ({ topic: "animals", idea: `Amazing zz${calls.scout}q${i}`, wikipedia: `Creature ${calls.scout}-${i}`, query: i === 2 ? "nothing" : "octopus hearts", person: i === 1 }));
      return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ideas }) }] } }], usageMetadata: {} });
    }
    calls.writer++;
    const n = (user.match(/### Item \d+/g) || []).length;
    const ideas = [...user.matchAll(/Proposed fact \(animals\): (.*)/g)].map((m) => m[1]);
    const cards = Array.from({ length: n }, (_, i) => ({
      n: i + 1, ok: true, safe: true, wow: i === 3 ? 5 : 8, topic: "animals", idea: ideas[i],
      quote: "the common octopus has three hearts and blue blood that carries oxygen well in cold water",
      he: { title: "שלושה לבבות!", text: "לתמנון יש שלושה לבבות. שניים עוזרים לו לנשום, ואחד עובד בשביל כל הגוף. ולכם יש רק לב אחד!" },
      heNikud: { title: "שְׁלוֹשָׁה לְבָבוֹת!", text: "לַתְּמָנוּן יֵשׁ שְׁלוֹשָׁה לְבָבוֹת. שְׁנַיִם עוֹזְרִים לוֹ לִנְשֹׁם, וְאֶחָד עוֹבֵד בִּשְׁבִיל כָּל הַגּוּף. וְלָכֶם יֵשׁ רַק לֵב אֶחָד!" },
      pt: { title: "Três corações!", text: "O polvo tem três corações. Dois ajudam-no a respirar e um trabalha para o corpo todo. Tu só tens um!" },
    }));
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ cards }) }] } }], usageMetadata: {} });
  }
  if (url.includes("wikipedia.org/w/api.php")) {
    const t = decodeURIComponent((url.match(/titles=([^&]+)/) || [])[1] || "Octopus");
    if (url.includes("list=search")) return json({ query: { search: url.includes("srsearch=nothing") ? [] : [{ title: "Octopus" }] } });
    if (t.endsWith("-2")) return json({ query: { pages: { "-1": { missing: "" } } } });
    return json({ query: { pages: { 1: { title: t, fullurl: `https://en.wikipedia.org/wiki/${encodeURIComponent(t)}`, extract: ARTICLE(t) } } } });
  }
  if (url.includes("/rest_v1/page/summary/")) return json({ type: "standard", description: "animal", thumbnail: { source: "https://upload.wikimedia.org/x/320px-a.jpg" }, content_urls: { desktop: { page: "https://en.wikipedia.org/wiki/Octopus" } } });
  if (url.includes("upload.wikimedia.org")) {
    calls.img++;
    return new Response(Buffer.alloc(8000, 1), { status: 200, headers: { "content-type": "image/jpeg" } });
  }
  return new Response("not mocked: " + url, { status: 404 });
};

test("a daily run makes checked cards with pictures and voices", { skip: !hasFfmpeg && "ffmpeg not installed" }, async () => {
  const { main } = await import("../pipeline/run.mjs");
  const before = JSON.parse(readFileSync(join(root, "site/data/cards.json"))).length;
  const logs = [];
  const run = await main({ env: { GEMINI_API_KEY: "k" }, now: new Date("2026-12-09T05:17:00Z"), log: (m) => logs.push(String(m)) });
  const cards = JSON.parse(readFileSync(join(root, "site/data/cards.json")));
  const fresh = cards.slice(before);
  // First days make double: 8 per age, with a wow-5 card and a missing article rejected along the way.
  assert.equal(run.made.small, 8, logs.join("\n"));
  assert.equal(run.made.big, 8);
  assert.equal(fresh.length, 16);
  assert.ok(run.rejected.some((r) => /wow 5/.test(r.reason)));
  assert.ok(run.rejected.some((r) => /no Wikipedia/.test(r.reason)));
  for (const c of fresh) {
    assert.match(c.id, /^20261209-[sb]-[0-9a-f]{4}$/);
    assert.equal(c.at, "2026-12-09");
    assert.ok(c.hn, "nikud kept");
    assert.ok(c.src.url.startsWith("https://en.wikipedia.org/"));
  }
  // The idea marked as about a person gets no picture.
  assert.ok(fresh.some((c) => c.img) && fresh.some((c) => !c.img));
  for (const c of fresh.filter((c) => c.img)) assert.ok(existsSync(join(root, "site", c.img.src)));
  // Five voices before the fake allowance ran out, newest cards first.
  assert.equal(run.audio, 5);
  const voiced = cards.filter((c) => c.au?.he);
  assert.equal(voiced.length, 5);
  assert.ok(voiced.every((c) => c.at === "2026-12-09"));
  for (const c of voiced) assert.ok(readFileSync(join(root, "site", c.au.he)).subarray(0, 4).toString() === "OggS");
  assert.ok(run.notes.some((n) => /voices/.test(n)));
  const runs = JSON.parse(readFileSync(join(root, "site/data/runs.json")));
  assert.equal(runs.length, 1);
  assert.ok(existsSync(join(root, "site/data/topics.json")));
});

test("without a key the run changes nothing and says why", async () => {
  const { main } = await import("../pipeline/run.mjs");
  const before = JSON.parse(readFileSync(join(root, "site/data/cards.json"), "utf8"));
  const run = await main({ env: {}, log: () => {} });
  assert.match(run.notes[0], /GEMINI_API_KEY/);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "site/data/cards.json"), "utf8")), before);
});
