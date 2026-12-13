import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteInText, nikudMatches, brazilianisms, unsafeWord, checkCard, stripNikud } from "../pipeline/check.mjs";
import { readFileSync } from "node:fs";

const article = "The octopus has three hearts. Two pump blood through each of the two gills, while the third pumps blood through the body. Octopus blood contains the copper-rich protein haemocyanin.";

test("quote must be in the article", () => {
  assert.ok(quoteInText("Two pump blood through each of the two gills, while the third pumps blood through the body", article));
  assert.ok(!quoteInText("The octopus has seven hearts and green blood that glows in the dark", article));
});

test("nikud must be the same text, with vowels", () => {
  assert.ok(nikudMatches("לתמנון יש שלושה לבבות", "לַתְּמָנוּן יֵשׁ שְׁלוֹשָׁה לְבָבוֹת"));
  assert.ok(!nikudMatches("לתמנון יש שלושה לבבות", "לַכֶּלֶב יֵשׁ לֵב אֶחָד גָּדוֹל"));
  assert.ok(!nikudMatches("לתמנון יש שלושה לבבות", "לתמנון יש שלושה לבבות"));
});

test("Brazilian Portuguese is caught, European passes", () => {
  assert.deepEqual(brazilianisms("O polvo está nadando no mar e você vê."), ["você", "está nadando"]);
  assert.deepEqual(brazilianisms("O guarda-redes do ônibus"), ["ônibus"]);
  assert.deepEqual(brazilianisms("O polvo está a nadar no mar e tu vês. O autocarro é grande."), []);
});

test("words not for small children are caught", () => {
  assert.ok(unsafeWord("הַדִּינוֹזָאוּרִים מֵתוּ"));
  assert.ok(unsafeWord("Os dinossauros morreram"));
  assert.ok(!unsafeWord("הַתַּרְנְגֹלֶת קְרוֹבַת מִשְׁפָּחָה שֶׁל טִי־רֶקְס"));
  assert.ok(!unsafeWord("A armadura do tatu"));
});

const band = { age: 6, maxWords: 45 };
const good = {
  ok: true, safe: true, wow: 8, topic: "animals", idea: "Octopuses have three hearts",
  quote: "Two pump blood through each of the two gills, while the third pumps blood through the body",
  he: { title: "שלושה לבבות!", text: "לתמנון יש שלושה לבבות. שניים עוזרים לו לנשום, ואחד שולח דם לכל הגוף. ולכם יש רק לב אחד!" },
  heNikud: { title: "שְׁלוֹשָׁה לְבָבוֹת!", text: "לַתְּמָנוּן יֵשׁ שְׁלוֹשָׁה לְבָבוֹת. שְׁנַיִם עוֹזְרִים לוֹ לִנְשֹׁם, וְאֶחָד שׁוֹלֵחַ דָּם לְכָל הַגּוּף. וְלָכֶם יֵשׁ רַק לֵב אֶחָד!" },
  pt: { title: "Três corações!", text: "O polvo tem três corações. Dois ajudam-no a respirar e um manda o sangue para o corpo todo. Tu só tens um!" },
};
const opts = { sourceText: article, band, minWow: 7, earlierIdeas: ["A football has 32 panels"], topics: ["animals"] };

test("a good card passes; failures say why", () => {
  // "dam" (blood) is on the list for small children, so use a version without it.
  const ok = structuredClone(good);
  ok.he.text = "לתמנון יש שלושה לבבות. שניים עוזרים לו לנשום, ואחד עובד בשביל כל הגוף. ולכם יש רק לב אחד!";
  ok.heNikud.text = "לַתְּמָנוּן יֵשׁ שְׁלוֹשָׁה לְבָבוֹת. שְׁנַיִם עוֹזְרִים לוֹ לִנְשֹׁם, וְאֶחָד עוֹבֵד בִּשְׁבִיל כָּל הַגּוּף. וְלָכֶם יֵשׁ רַק לֵב אֶחָד!";
  ok.pt.text = "O polvo tem três corações. Dois ajudam-no a respirar e um trabalha para o corpo todo. Tu só tens um!";
  const v = checkCard(ok, opts);
  assert.equal(v.ok, true, v.reason);
  assert.ok(v.nikud);
  assert.match(checkCard(good, opts).reason, /not for small children/);
  assert.match(checkCard({ ...ok, wow: 5 }, opts).reason, /wow/);
  assert.match(checkCard({ ...ok, safe: false }, opts).reason, /age/);
  assert.match(checkCard({ ...ok, quote: "Octopuses are known to play football with crabs on Sundays at the beach" }, opts).reason, /quote/);
  assert.match(checkCard({ ...ok, idea: "A football has 32 panels" }, opts).reason, /repeats/);
  assert.match(checkCard({ ...ok, pt: { ...ok.pt, text: ok.pt.text + " Você está nadando." } }, opts).reason, /Brazilian/);
  const noVowels = checkCard({ ...ok, heNikud: { title: "x", text: "y" } }, opts);
  assert.equal(noVowels.ok, true);
  assert.equal(noVowels.nikud, null);
});

test("starter cards are complete and their nikud matches", () => {
  const cards = JSON.parse(readFileSync(new URL("../site/data/cards.json", import.meta.url)));
  assert.ok(cards.length >= 50);
  const ids = new Set();
  for (const c of cards) {
    assert.ok(!ids.has(c.id), c.id);
    ids.add(c.id);
    for (const k of ["he", "pt"]) assert.equal(c[k].length, 2, c.id);
    assert.ok(["small", "big", "all"].includes(c.age));
    // Starter cards: plain text is exactly the vowelled text. Daily cards may spell a few words shorter with vowels.
    // Starter cards not yet respelled: plain text is exactly the vowelled text. Respelled and daily cards
    // may spell a few words differently (full spelling), which the run checks when it writes them.
    if (c.hn && c.origin === "seed" && !c.spelled) assert.equal(stripNikud(c.hn.join(" ")), c.he.join(" "), c.id);
  }
});
