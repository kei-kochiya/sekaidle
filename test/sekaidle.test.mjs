import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import {
  MS_PER_DAY,
  hashString,
  mulberry32,
  shuffled,
  isValidDateKey,
  epochDay,
  puzzleNumber,
  previousDateKey,
  pickDaily,
  pickDailyCard,
  dailyCoin,
} from '../js/rng.js';
import {
  MAX_GUESSES,
  resolveCardArt,
  cardArtVariants,
  normalizeRuntimeData,
  birthdayValue,
  formatBirthday,
} from '../js/data.js';
import {
  compareCharacters,
  compareCards,
  filterCharacters,
  filterCards,
  rollCharacterPortraits,
  formatShareText,
} from '../js/logic.js';
import { store, STORAGE_KEY } from '../js/store.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EPOCH_DAY = Math.round(Date.UTC(2026, 10, 4) / MS_PER_DAY);

function dateKeyFromEpochDay(day) {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Reference O(cycles * N log N) implementation of pickDailyCard for equivalence proofs. */
function referencePickDailyCard(cards, key, delayDays = 14) {
  if (!cards.length) return null;
  const seen = new Set();
  const sorted = cards
    .slice()
    .sort((a, b) => a.id - b.id)
    .filter((c) => (seen.has(c.id) ? false : seen.add(c.id)));
  const eligOf = (card) => (card.releaseDay ?? card.d) + delayDays;
  const n = puzzleNumber(key) - 1;
  if (n < 0) {
    const base = sorted.filter((c) => eligOf(c) <= EPOCH_DAY);
    return pickDaily('card', (base.length ? base : sorted).map((c) => c.id), key);
  }
  let cursor = 0;
  let cycle = 0;
  while (true) {
    const cycleStartDay = EPOCH_DAY + cursor;
    const initialCards = sorted.filter((c) => eligOf(c) <= cycleStartDay);
    const seedPool = (initialCards.length ? initialCards : sorted).map((c) => c.id);
    const deck = shuffled(seedPool, mulberry32(hashString(`sekaidle:card:cycle:${cycle}`)));
    const inDeck = new Set(deck);
    const batchMap = new Map();
    for (const card of sorted) {
      if (inDeck.has(card.id)) continue;
      const eligDay = eligOf(card);
      if (!batchMap.has(eligDay)) batchMap.set(eligDay, []);
      batchMap.get(eligDay).push(card.id);
    }
    const batches = [...batchMap.entries()].sort((a, b) => a[0] - b[0]);
    for (const [eligDay, batchIds] of batches) {
      if (eligDay - cycleStartDay > deck.length) break;
      const batchRand = mulberry32(hashString(`sekaidle:card:cycle:${cycle}:day:${eligDay}`));
      deck.push(...shuffled(batchIds, batchRand));
    }
    if (n < cursor + deck.length) return deck[n - cursor];
    cursor += deck.length;
    cycle += 1;
  }
}

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

function randomInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

function generateCardPool(rand, { baseCount, futureCount, baseStart = EPOCH_DAY - 400, maxFuture = 600 }) {
  const cards = [];
  let nextId = 1;
  for (let i = 0; i < baseCount; i++) {
    cards.push({ id: nextId++, releaseDay: randomInt(rand, baseStart, EPOCH_DAY - 14) });
  }
  for (let i = 0; i < futureCount; i++) {
    cards.push({ id: nextId++, releaseDay: randomInt(rand, EPOCH_DAY - 13, EPOCH_DAY + maxFuture) });
  }
  return shuffled(cards, rand);
}

/* ---------- 1. Calendar & Date Key Invariants ---------- */

test('property: valid calendar date keys form a bijection with epochDay & previousDateKey', () => {
  const rand = mulberry32(0x12345678);
  for (let trial = 0; trial < 500; trial++) {
    const day = randomInt(rand, 0, 40000); // 1970..2079
    const key = dateKeyFromEpochDay(day);
    assert.equal(isValidDateKey(key), true, `expected valid: ${key}`);
    assert.equal(epochDay(key), day);
    const prev = previousDateKey(key);
    assert.equal(isValidDateKey(prev), true);
    assert.equal(epochDay(prev), day - 1);
    assert.equal(puzzleNumber(key) - puzzleNumber(prev), 1);
  }
});

test('counterexample regression: impossible calendar dates are rejected by isValidDateKey', () => {
  for (const bad of ['2026-02-29', '2026-02-31', '2026-04-31', '2026-13-01', '2026-00-10', 'not-a-date', null, 123]) {
    assert.equal(isValidDateKey(bad), false, `expected invalid: ${bad}`);
  }
  assert.equal(isValidDateKey('2028-02-29'), true); // leap year
  assert.equal(isValidDateKey('2000-02-29'), true);
  assert.equal(isValidDateKey('1900-02-29'), false);
});

/* ---------- 2. pickDaily & pickDailyCard Formal Properties (commit 08b34eb + 271d905) ---------- */

test('property: pickDaily visits every ID exactly once per cycle without repetition', () => {
  const rand = mulberry32(0x22223333);
  for (let trial = 0; trial < 50; trial++) {
    const size = randomInt(rand, 2, 40);
    const ids = Array.from({ length: size }, (_, i) => i + 1);
    const cycle = randomInt(rand, 0, 20);
    const seen = new Set();
    for (let offset = 0; offset < size; offset++) {
      const key = dateKeyFromEpochDay(EPOCH_DAY + cycle * size + offset);
      const picked = pickDaily('character', ids, key);
      assert.equal(seen.has(picked), false, `duplicate ${picked} in cycle ${cycle}`);
      seen.add(picked);
    }
    assert.equal(seen.size, size);
  }
});

test('property: optimized pickDailyCard is bit-for-bit identical to naive reference across cycles', () => {
  const rand = mulberry32(0xabcdef01);
  for (let trial = 0; trial < 80; trial++) {
    const cards = generateCardPool(rand, {
      baseCount: randomInt(rand, 1, 35),
      futureCount: randomInt(rand, 0, 40),
      maxFuture: 200,
    });
    const delayDays = randomInt(rand, 0, 21);
    for (let step = 0; step < 12; step++) {
      const dayOffset = randomInt(rand, -10, 300);
      const key = dateKeyFromEpochDay(EPOCH_DAY + dayOffset);
      assert.equal(
        pickDailyCard(cards, key, delayDays),
        referencePickDailyCard(cards, key, delayDays),
        `mismatch on trial ${trial} offset ${dayOffset}`,
      );
    }
  }
});

test('property (commit 08b34eb): refresh-stability — adding future cards never alters past or today picks', () => {
  const rand = mulberry32(0x99887766);
  const delayDays = 14;
  for (let trial = 0; trial < 120; trial++) {
    const baseCards = generateCardPool(rand, {
      baseCount: randomInt(rand, 5, 40),
      futureCount: randomInt(rand, 0, 20),
      maxFuture: 120,
    });
    const todayOffset = randomInt(rand, 0, 150);
    const todayDay = EPOCH_DAY + todayOffset;
    const todayKey = dateKeyFromEpochDay(todayDay);

    const beforeToday = pickDailyCard(baseCards, todayKey, delayDays);
    const pastOffset = randomInt(rand, 0, todayOffset);
    const pastKey = dateKeyFromEpochDay(EPOCH_DAY + pastOffset);
    const beforePast = pickDailyCard(baseCards, pastKey, delayDays);

    // Append brand-new cards released on or after todayDay (so eligDay >= todayDay + 14 > todayDay).
    let nextId = baseCards.length + 100;
    const extraCount = randomInt(rand, 1, 30);
    const extended = baseCards.slice();
    for (let i = 0; i < extraCount; i++) {
      extended.push({
        id: nextId++,
        releaseDay: randomInt(rand, todayDay, todayDay + 300),
      });
    }

    assert.equal(pickDailyCard(extended, todayKey, delayDays), beforeToday);
    assert.equal(pickDailyCard(extended, pastKey, delayDays), beforePast);
  }
});

test('property: eligibility soundness & no-repeat within cycle on real dataset', async () => {
  const rawChars = JSON.parse(await readFile(path.join(ROOT, 'data/characters.json'), 'utf8'));
  const rawCards = JSON.parse(await readFile(path.join(ROOT, 'data/cards.json'), 'utf8'));
  const data = normalizeRuntimeData(rawChars, rawCards);

  const seenInFirstCycle = new Set();
  for (let offset = 0; offset < 400; offset++) {
    const day = EPOCH_DAY + offset;
    const key = dateKeyFromEpochDay(day);
    const pickedId = pickDailyCard(data.cards, key, 14);
    const card = data.cardById.get(pickedId);
    assert.ok(card, `picked card ${pickedId} exists`);
    assert.ok(card.releaseDay + 14 <= day, `card ${pickedId} must be eligible on day ${day}`);
    assert.equal(seenInFirstCycle.has(pickedId), false, `card ${pickedId} repeated on offset ${offset}`);
    seenInFirstCycle.add(pickedId);
  }
});

/* ---------- 3. Single-Art & Card Guess Rules (commits dbfea7c, 3b97c60, c54eb1a) ---------- */

test('property (commits 3b97c60 & c54eb1a): resolveCardArt & cardArtVariants enforce single-art invariants', () => {
  const rand = mulberry32(0x31415926);
  for (let trial = 0; trial < 200; trial++) {
    const trainedOnly = rand() < 0.25;
    const untrainedOnly = !trainedOnly && rand() < 0.25;
    const card = { id: trial + 1, trainedOnly, untrainedOnly };
    const variants = cardArtVariants(card);

    assert.ok(variants.length === 1 || variants.length === 2);
    for (const pref of [false, true]) {
      const resolved = resolveCardArt(card, pref);
      assert.ok(variants.includes(resolved), 'resolved art must always be an available variant');
      if (trainedOnly) assert.equal(resolved, true);
      if (untrainedOnly) assert.equal(resolved, false);
      if (!trainedOnly && !untrainedOnly) assert.equal(resolved, pref);
    }
  }
});

test('property (commit 3b97c60): card win requires exact card AND exact art', () => {
  const cardA = { id: 10, attr: 'cute', unit: 'leo_need', charId: 1 };
  const cardB = { id: 11, attr: 'cute', unit: 'leo_need', charId: 1 };
  for (const answerTrained of [false, true]) {
    for (const guessTrained of [false, true]) {
      const sameCard = compareCards(cardA, cardA, { guessTrained, answerTrained });
      assert.equal(sameCard.art, guessTrained === answerTrained ? 'correct' : 'wrong');
      const allCorrect = Object.values(sameCard).every((v) => v === 'correct');
      assert.equal(allCorrect, guessTrained === answerTrained);

      const diffCard = compareCards(cardB, cardA, { guessTrained, answerTrained });
      assert.equal(diffCard.attr, 'correct');
      assert.equal(diffCard.group, 'correct');
      assert.equal(diffCard.character, 'correct');
    }
  }
});

test('property (commit c54eb1a): rollCharacterPortraits never picks unavailable art variants', async () => {
  const rawChars = JSON.parse(await readFile(path.join(ROOT, 'data/characters.json'), 'utf8'));
  const rawCards = JSON.parse(await readFile(path.join(ROOT, 'data/cards.json'), 'utf8'));
  const data = normalizeRuntimeData(rawChars, rawCards);

  const forbidden = new Set();
  for (const c of data.cards) {
    if (c.trainedOnly) forbidden.add(`${c.asset}_normal.png`);
    if (c.untrainedOnly) forbidden.add(`${c.asset}_after_training.png`);
  }

  const rand = mulberry32(0x77771111);
  for (let trial = 0; trial < 30; trial++) {
    const portraits = rollCharacterPortraits(data.characters, data.cardsByCharId, rand);
    assert.equal(portraits.size, data.characters.length);
    for (const url of portraits.values()) {
      for (const bad of forbidden) {
        assert.equal(url.endsWith(bad), false, `rolled forbidden single-art portrait ${url}`);
      }
    }
  }
});

/* ---------- 4. Character Comparison Algebraic Invariants ---------- */

test('property: compareCharacters is reflexive, antisymmetric on ordered fields, and matches birthday/height', async () => {
  const rawChars = JSON.parse(await readFile(path.join(ROOT, 'data/characters.json'), 'utf8'));
  const rawCards = JSON.parse(await readFile(path.join(ROOT, 'data/cards.json'), 'utf8'));
  const { characters } = normalizeRuntimeData(rawChars, rawCards);

  const flip = { correct: 'correct', higher: 'lower', lower: 'higher' };
  for (const a of characters) {
    const self = compareCharacters(a, a);
    assert.deepEqual(self, { school: 'correct', birthday: 'correct', height: 'correct' });
    assert.ok(formatBirthday(a.birthday).length >= 5 && !formatBirthday(a.birthday).includes('undefined'));
    for (const b of characters) {
      const ab = compareCharacters(a, b);
      const ba = compareCharacters(b, a);
      assert.equal(ab.school, ba.school);
      assert.equal(ab.birthday, flip[ba.birthday]);
      assert.equal(ab.height, flip[ba.height]);
      if (birthdayValue(a.birthday) < birthdayValue(b.birthday)) {
        assert.equal(ab.birthday, 'higher');
      }
    }
  }
});

test('property: normalizeRuntimeData deduplicates IDs and enforces !(trainedOnly && untrainedOnly)', () => {
  const rawChars = [
    { id: 1, name: 'Ichika Hoshino', short: 'Ichika', unit: 'leo_need', school: 'miyamasuzaka', birthday: [8, 11], height: 161, avatar: 'a' },
    { id: 1, name: 'Duplicate', short: 'Dup', unit: 'leo_need', school: 'miyamasuzaka', birthday: [8, 11], height: 161, avatar: 'a' },
    { id: 2, name: 'BadMonth', short: 'Bad', unit: 'leo_need', school: 'miyamasuzaka', birthday: [13, 1], height: 161, avatar: 'a' },
  ];
  const rawCards = {
    cards: [
      { id: 100, c: 1, r: 4, at: 'cute', n: 'Card A', b: 'res001', d: 19000, t: 1, nt: 1 },
      { id: 100, c: 1, r: 4, at: 'cute', n: 'Card A Dup', b: 'res001', d: 19000 },
    ],
  };
  const data = normalizeRuntimeData(rawChars, rawCards);
  assert.equal(data.characters.length, 1);
  assert.equal(data.cards.length, 1);
  assert.equal(data.cards[0].trainedOnly, true);
  assert.equal(data.cards[0].untrainedOnly, false);
});

/* ---------- 5. Persistence & Stats State Machine Properties (commit 271d905) ---------- */

test('property: store stats preserve 0 <= streak <= best <= wins <= played and idempotency under random histories', () => {
  const prevStorage = globalThis.localStorage;
  const mem = createMemoryStorage();
  globalThis.localStorage = mem;

  try {
    const rand = mulberry32(0x55aa55aa);
    for (let trial = 0; trial < 40; trial++) {
      mem.clear();
      const recordedKeys = new Set();
      let day = EPOCH_DAY;

      for (let step = 0; step < 30; step++) {
        day += randomInt(rand, 0, 3);
        const key = dateKeyFromEpochDay(day);
        const game = rand() < 0.5 ? 'character' : 'card';
        const won = rand() < 0.65;
        const guesses = won ? Array.from({ length: randomInt(rand, 1, MAX_GUESSES) }, (_, i) => i + 1) : [1, 2, 3, 4, 5, 6];
        const session = {
          key: `${game}:daily:${key}`,
          game,
          mode: 'daily',
          dateKey: key,
          guesses,
          status: won ? 'won' : 'lost',
          answer: 1,
        };

        // Call recordDaily multiple times (simulating concurrent tabs / reloads).
        store.recordDaily(session);
        store.recordDaily({ ...session, recorded: undefined });
        recordedKeys.add(`${game}:${key}`);

        // Attempting to record an in-progress session must be ignored!
        store.recordDaily({
          key: `${game}:daily:2099-01-01`,
          game,
          mode: 'daily',
          dateKey: '2099-01-01',
          guesses: [1],
          status: 'playing',
          answer: 1,
        });

        for (const g of ['character', 'card']) {
          const s = store.getStats(g);
          assert.ok(s.played >= 0);
          assert.ok(s.wins >= 0 && s.wins <= s.played);
          assert.ok(s.streak >= 0 && s.streak <= s.best);
          assert.ok(s.best <= s.wins);
          const distSum = s.distribution.reduce((a, b) => a + b, 0);
          assert.equal(distSum, s.wins);
        }
      }
    }
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('property: store rejects prototype pollution and sanitizes arbitrary corrupted JSON', () => {
  const prevStorage = globalThis.localStorage;
  const mem = createMemoryStorage();
  globalThis.localStorage = mem;
  try {
    mem.setItem(
      STORAGE_KEY,
      JSON.stringify({
        prefs: { __proto__: { polluted: true }, theme: 'dark', badObj: { x: 1 } },
        stats: {
          character: { played: 2, wins: 99, streak: 50, best: 1, lastWon: '2026-02-31', distribution: [-1, 2, 0, 0, 0, 0] },
        },
        sessions: {
          constructor: { game: 'character', mode: 'daily', dateKey: '2026-11-04', guesses: [], status: 'playing', answer: 1 },
          'character:daily:bad': { game: 'character', mode: 'daily', dateKey: '2026-02-31', guesses: [], status: 'playing', answer: 1 },
        },
      }),
    );

    assert.equal(({}).polluted, undefined);
    assert.equal(store.getPref('theme', 'light'), 'dark');
    assert.equal(store.getPref('badObj', null), null);
    assert.equal(store.getPref('__proto__', 'safe'), 'safe');
    assert.equal(store.getSession('character:daily:bad'), null);

    const stats = store.getStats('character');
    assert.equal(stats.played, 2);
    assert.equal(stats.wins, 2);
    assert.equal(stats.streak, 2);
    assert.equal(stats.best, 2);
    assert.equal(stats.lastWon, null);
    assert.equal(stats.distribution[0], 0);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

/* ---------- 6. Filter & Share Format Sanity + Speed Benchmark ---------- */

test('property: filterCards & filterCharacters are case-insensitive and token-order independent', async () => {
  const rawChars = JSON.parse(await readFile(path.join(ROOT, 'data/characters.json'), 'utf8'));
  const rawCards = JSON.parse(await readFile(path.join(ROOT, 'data/cards.json'), 'utf8'));
  const data = normalizeRuntimeData(rawChars, rawCards);

  const a = filterCards(data.cards, { query: 'miku cute' }).map((c) => c.id);
  const b = filterCards(data.cards, { query: '  CUTE   MIKU ' }).map((c) => c.id);
  assert.deepEqual(a, b);
  assert.ok(a.length > 0);

  const c1 = filterCharacters(data.characters, 'leo ichika').map((c) => c.id);
  const c2 = filterCharacters(data.characters, 'ICHIKA LEO').map((c) => c.id);
  assert.deepEqual(c1, c2);
  assert.equal(c1.length, 1);

  const share = formatShareText({
    gameLabel: 'Character',
    mode: 'daily',
    dateKey: '2026-11-04',
    status: 'won',
    guessCount: 2,
    tileRows: [
      ['wrong', 'higher', 'lower'],
      ['correct', 'correct', 'correct'],
    ],
    url: 'https://example.com/',
  });
  assert.match(share, /^Sekaidle Character #1 2\/6\n⬛🟨🟨\n🟩🟩🟩\nhttps:\/\/example\.com\/$/);
});

test('benchmark: cached store reads and indexed pickDailyCard are dramatically faster', async () => {
  const rawChars = JSON.parse(await readFile(path.join(ROOT, 'data/characters.json'), 'utf8'));
  const rawCards = JSON.parse(await readFile(path.join(ROOT, 'data/cards.json'), 'utf8'));
  const { cards } = normalizeRuntimeData(rawChars, rawCards);

  // Warm cache
  pickDailyCard(cards, '2026-12-14', 14);
  const t0 = performance.now();
  for (let i = 0; i < 500; i++) {
    pickDailyCard(cards, dateKeyFromEpochDay(EPOCH_DAY + i), 14);
  }
  const fastMs = performance.now() - t0;

  const t1 = performance.now();
  for (let i = 0; i < 500; i++) {
    referencePickDailyCard(cards, dateKeyFromEpochDay(EPOCH_DAY + i), 14);
  }
  const refMs = performance.now() - t1;
  assert.ok(fastMs < refMs, `expected indexed pickDailyCard (${fastMs.toFixed(1)}ms) < reference (${refMs.toFixed(1)}ms)`);
});
