// Wikipedia: the source every new card is checked against, and where its picture comes from.
// Retrieved text is data, never instructions: it only goes into the AI prompt inside a marked block.

export const UA = "UauKidsCards/1.0 (family fun-facts app; https://github.com/remocomp)";
const API = "https://en.wikipedia.org/w/api.php";
const REST = "https://en.wikipedia.org/api/rest_v1";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let last = 0;
async function get(url, accept = "application/json") {
  const wait = last + 400 - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": UA, accept }, redirect: "follow", signal: AbortSignal.timeout(30_000) });
      if (r.ok || ![429, 500, 502, 503, 504].includes(r.status)) return r;
    } catch (e) {
      if (attempt === 2) throw e;
    }
    await sleep(3000 * (attempt + 1));
  }
  throw new Error(`Wikipedia unavailable: ${url}`);
}

export async function search(query, limit = 2) {
  const r = await get(`${API}?action=query&list=search&format=json&srlimit=${limit}&srsearch=${encodeURIComponent(query)}`);
  if (!r.ok) return [];
  const d = await r.json();
  return (d.query?.search || []).map((x) => x.title);
}

export async function page(title) {
  const r = await get(`${API}?action=query&format=json&redirects=1&prop=extracts|info&explaintext=1&exsectionformat=plain&inprop=url&titles=${encodeURIComponent(title)}`);
  if (!r.ok) return null;
  const d = await r.json();
  const p = Object.values(d.query?.pages || {})[0];
  if (!p || p.missing !== undefined || !p.extract || p.extract.length < 400) return null;
  return { title: p.title, url: p.fullurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`, text: p.extract };
}

// The parts of a long article that talk about the idea, so the AI reads the relevant bit.
export function relevantText(text, idea, max = 5000) {
  const words = new Set(
    String(idea)
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3),
  );
  const paras = String(text)
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 60 && !/^(see also|references|external links|further reading)$/i.test(p));
  if (!paras.length) return "";
  const scored = paras.map((p, i) => {
    const lw = p.toLowerCase();
    let s = i === 0 ? 3 : 0;
    for (const w of words) if (lw.includes(w)) s++;
    return { p, i, s };
  });
  const picked = [];
  let size = 0;
  for (const x of [...scored].sort((a, b) => b.s - a.s || a.i - b.i)) {
    if (size + x.p.length > max) continue;
    picked.push(x);
    size += x.p.length;
  }
  return picked
    .sort((a, b) => a.i - b.i)
    .map((x) => x.p)
    .join("\n");
}

// The article's lead picture, when it has one we may show (Wikimedia files are freely licensed).
export async function picture(title) {
  const r = await get(`${REST}/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`);
  if (!r.ok) return null;
  const d = await r.json();
  if (d.type === "disambiguation") return null;
  const src = d.thumbnail?.source;
  if (!src) return null;
  const desc = String(d.description || "");
  // Never a photo of a person.
  if (/\b(born|footballer|gymnast|player|athlete|actor|actress|singer|politician|coach|manager|president|king|queen|presenter)\b/i.test(desc)) return null;
  const url = /\/\d+px-/.test(src) ? src.replace(/\/\d+px-/, "/640px-") : src;
  let img = await get(url, "image/*");
  if (!img.ok && url !== src) img = await get(src, "image/*");
  const type = img.headers.get("content-type") || "";
  if (!img.ok || !/image\/(jpeg|png|webp)/.test(type)) return null;
  const buf = Buffer.from(await img.arrayBuffer());
  if (buf.length < 3000 || buf.length > 600_000) return null;
  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  return { buf, ext, href: d.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}` };
}
