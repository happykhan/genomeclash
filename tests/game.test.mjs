import { test } from "node:test";
import assert from "node:assert/strict";
import cards from "../public/data/genomes.json" with { type: "json" };
import references from "../data/reference_genomes.json" with { type: "json" };
import {
  advance,
  balance,
  compare,
  cpuPick,
  display,
  finished,
  keys,
  nameOf,
  score,
  start,
} from "../app/game.ts";

test("card identities come from the reviewed assembly records, never the ANI match", () => {
  const byId = new Map(references.map(row => [row.assembly_accession, row]));
  assert.equal(cards.length, byId.size);
  assert.equal(new Set(cards.map(c => c.assembly_accession)).size, cards.length);
  for (const card of cards) {
    const ref = byId.get(card.assembly_accession);
    assert.ok(ref);
    for (const key of ["taxonomy_id", "taxid_input", "species", "phylum", "gram_stain", "who_priority", "deck"]) {
      assert.equal(card[key], ref[key], `${card.assembly_accession}: ${key}`);
    }
    assert.ok(card.display_species && card.species.startsWith(card.display_species));
    assert.equal(nameOf(card), card.display_species);
    assert.equal(nameOf({...card, display_species: null}), card.species);
  }
  const cga = cards.find(c => c.strain === "CGA009");
  assert.equal(cga.gram_stain, "Gram-negative");
  assert.equal(cga.phylum, "Pseudomonadota");
  assert.equal(cards.find(c => c.strain === "26695").phylum, "Campylobacterota");
  assert.deepEqual(cards.filter(c => c.who_priority).map(c => c.strain), ["FPR3757"]);
});

test("cards score the original GenBank date and retain assembly provenance", () => {
  for (const c of cards) {
    const ref = references.find(r => r.assembly_accession === c.assembly_accession);
    assert.equal(c.assembly_release_date, ref.release_date);
    assert.equal(c.release_date, ref.genbank_release_date);
    assert.ok(c.genbank_accession && Number.isFinite(Date.parse(c.release_date)));
  }
  const sakai = cards.find(c => c.genbank_accession === "BA000007");
  assert.equal(sakai.assembly_release_date, "2018-06-08");
  assert.equal(display(sakai, "release_date"), "2001-03-07");
  assert.equal(compare(sakai, { release_date: "2005-01-01" }, "release_date"), 1);
  assert.equal(cards.find(c => c.genbank_accession === "AL111168").release_date, "2000-02-10");
});

test("scientific names in factoids are marked for italics without changing the text", () => {
  for (const c of cards) {
    const names = c.factoid.match(/E\. coli|Salmonella|Enterobacter cloacae/g) ?? [];
    const parts = c.factoid_parts ?? [c.factoid];
    assert.equal(parts.join(""), c.factoid);
    assert.deepEqual(parts.filter((_, i) => i % 2), names);
  }
});

test("three full duplex decks each have 18 species and a competitive stat per card", () => {
  assert.equal(cards.length, 54);
  for (const number of [1, 2, 3]) {
    const group = cards.filter(c => c.deck === number);
    assert.equal(group.length, 18);
    assert.equal(new Set(group.map(nameOf)).size, 18);
    for (const card of group) {
      assert.ok(card.factoid && card.strain);
      assert.ok(keys.some(k => group.filter(b => compare(card, b, k) > 0).length >= 10));
    }
  }
});

test("comparisons use displayed precision, dates run backwards and missing values lose", () => {
  const a = { genome_size_mb: 1.234, release_date: "2000-01-01", genes_per_mb: 1055.9 };
  const b = { genome_size_mb: 1.231, release_date: "2001-01-01", genes_per_mb: 970.78 };
  assert.equal(display(a, "genome_size_mb"), "1.23");
  assert.equal(compare(a, b, "genome_size_mb"), 0);
  assert.equal(display(a, "genes_per_mb"), "1,055");
  assert.equal(display(b, "genes_per_mb"), "970");
  assert.equal(compare(a, b, "genes_per_mb"), 1);
  assert.equal(compare(a, { genes_per_mb: 1055 }, "genes_per_mb"), 0);
  assert.equal(compare(a, b, "release_date"), 1);
  assert.equal(compare({}, b, "release_date"), -1);
  assert.equal(compare({}, {}, "release_date"), 0);
});

test("a round scores once, ties rotate callers, and ten ends the match", () => {
  let m = score(start(cards.length), "tie", "trna_per_mb");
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
    m = advance(score(m, "tie", "rrna_per_mb"), "solo", cards.length);
  }
  assert.equal(m.deck.length, cards.length);
});

test("the balance table counts exactly one win per non-tied comparison", () => {
  assert.equal(keys.length, 9);
  for (const card of cards) {
    assert.ok(Number.isInteger(card.genes_per_mb));
    for (const key of keys) assert.notEqual(display(card, key), "N/A");
  }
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
