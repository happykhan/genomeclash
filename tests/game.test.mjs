import { test } from "node:test";
import assert from "node:assert/strict";
import cards from "../public/data/genomes.json" with { type: "json" };
import {
  advance,
  balance,
  compare,
  cpuPick,
  display,
  finished,
  keys,
  score,
  start,
} from "../app/game.ts";

test("comparisons use displayed precision, dates run backwards and missing values lose", () => {
  const a = { genome_size_mb: 1.234, release_date: "2000-01-01", total_cdss: 3 };
  const b = { genome_size_mb: 1.231, release_date: "2001-01-01", total_cdss: 2 };
  assert.equal(display(a, "genome_size_mb"), "1.23");
  assert.equal(compare(a, b, "genome_size_mb"), 0);
  assert.equal(compare(a, b, "total_cdss"), 1);
  assert.equal(compare(a, b, "release_date"), 1);
  assert.equal(compare({}, b, "release_date"), -1);
  assert.equal(compare({}, {}, "release_date"), 0);
});

test("a round scores once, ties rotate callers, and ten ends the match", () => {
  let m = score(start(cards.length), "tie", "trna");
  assert.equal(m.ties, 1);
  assert.equal(m.you + m.them, 0);
  assert.equal(score(m, "win"), m);
  m = advance(m, "solo", cards.length);
  assert.equal(m.round, 2);
  assert.equal(m.deck.length, cards.length - 2);
  for (let i = 0; i < 10; i++) {
    m = score(m, "loss", cpuPick(cards[m.deck[1]], cards));
    assert.equal(finished(m), i === 9);
    m = advance(m, "solo", cards.length);
  }
  assert.equal(m.them, 10);
  assert.equal(m.result, "loss");
  assert.equal(score(m, "win"), m);
});

test("solo deals each card once before reshuffling, phones draw one each", () => {
  let m = start(cards.length);
  assert.equal(new Set(m.deck).size, cards.length);
  const pair = advance(score(m, "win"), "pair", cards.length);
  assert.deepEqual(pair.deck, m.deck.slice(1));
  for (let i = 0; i < Math.floor(cards.length / 2); i++) {
    assert.notEqual(m.deck[0], m.deck[1]);
    m = advance(score(m, "tie", "trna"), "solo", cards.length);
  }
  assert.equal(m.deck.length, cards.length);
});

test("the balance table counts exactly one win per non-tied comparison", () => {
  let decisive = 0;
  for (const [i, a] of cards.entries())
    for (const b of cards.slice(i + 1))
      for (const k of keys) {
        const result = compare(a, b, k);
        assert.equal(result + compare(b, a, k), 0);
        if (result) decisive++;
      }
  assert.equal(
    balance(cards).reduce((total, item) => total + item.count, 0),
    decisive,
  );
});
