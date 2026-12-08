// Reading the cards aloud with Gemini's voices, saved as small audio files the app plays.
// Free allowances for speech are small and per model, so models are tried in turn.

import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { geminiModels, postJSON, withRetry, QuotaError, OverloadedError } from "./llm.mjs";

const GEMINI = "https://generativelanguage.googleapis.com/v1beta";

export function rankTtsModels(names) {
  const v = (n) => Number((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1]);
  const score = (n) => v(n) * 10 + (/flash/i.test(n) ? 5 : 0) + (/lite/i.test(n) ? -2 : 0) + (/pro/i.test(n) ? -8 : 0);
  return names.filter((n) => /tts/i.test(n)).sort((a, b) => score(b) - score(a));
}

const STYLE = {
  he: "Read this Hebrew text aloud to a young child, in a warm, clear and lively voice, with natural Israeli pronunciation:",
  pt: "Read this European Portuguese (Portugal) text aloud to a young child, in a warm, clear and lively voice, with a Lisbon accent:",
};

export function makeSpeaker(key, voice = "Kore") {
  let models = null;
  const out = { used: [], made: 0 };
  async function call(model, lang, text) {
    const body = {
      contents: [{ role: "user", parts: [{ text: `${STYLE[lang]}\n\n${text}` }] }],
      generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
    };
    const d = await postJSON(`${GEMINI}/models/${model}:generateContent`, { "x-goog-api-key": key }, body);
    const part = (d.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData?.data);
    if (!part) throw new Error(`${model}: no audio returned (${d.candidates?.[0]?.finishReason || "unknown"})`);
    return { data: Buffer.from(part.inlineData.data, "base64"), mime: part.inlineData.mimeType || "" };
  }
  out.speak = async (lang, text, file) => {
    if (!models) models = rankTtsModels(await geminiModels(key));
    while (models.length) {
      const m = models[0];
      try {
        const audio = await withRetry(() => call(m, lang, text), `tts/${m}`);
        toOpus(audio, file);
        if (!out.used.includes(m)) out.used.push(m);
        out.made++;
        return true;
      } catch (e) {
        const st = e.status ?? e.statusCode;
        if (e instanceof QuotaError || e instanceof OverloadedError || e.noFreeTier || st === 404 || st === 403 || (st === 400 && /model|not supported|not enabled|modalit/i.test(String(e.message)))) {
          models.shift();
          continue;
        }
        throw e;
      }
    }
    throw new QuotaError("every free voice model is used up for today");
  };
  return out;
}

// Gemini returns WAV or raw 16-bit PCM; either way it becomes a ~25 kbps Opus file.
export function toOpus({ data, mime }, file) {
  const dir = mkdtempSync(join(tmpdir(), "tts-"));
  try {
    const isWav = /wav/i.test(mime) || data.subarray(0, 4).toString("ascii") === "RIFF";
    const rate = Number((mime.match(/rate=(\d+)/) || [0, 24000])[1]);
    const src = join(dir, isWav ? "in.wav" : "in.raw");
    writeFileSync(src, data);
    const input = isWav ? ["-i", src] : ["-f", "s16le", "-ar", String(rate), "-ac", "1", "-i", src];
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...input, "-ac", "1", "-c:a", "libopus", "-b:a", "24k", "-application", "voip", file], { stdio: ["ignore", "ignore", "pipe"] });
    if (statSync(file).size < 2000) throw new Error("audio came out empty");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

