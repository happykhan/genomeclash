"use client";

import { useState } from "react";
import DeckSelect, { decks } from "../components/DeckSelect";
import GenomeCard from "../components/GenomeCard";
import { balance, Card, compare, display, keys, nameOf, stats } from "../game";

const rankings = decks.map((cards) => {
  const ranking = balance(cards);
  const alphabetic = [...ranking].sort((a, b) => nameOf(a.card).localeCompare(nameOf(b.card)));
  return { ranking, alphabetic };
});
const percent = (n: number) => `${(100 * n).toFixed(1)}%`;
const formerNames: Record<string, string> = {
  Bacillota: "Firmicutes",
  Pseudomonadota: "Proteobacteria",
  Actinomycetota: "Actinobacteria",
  Bacteroidota: "Bacteroidetes",
};

function deckLabel(card: Card) {
  const name = nameOf(card);
  const strain = card.display_strain_name || card.strain;
  return strain && decks[0].some((other) => other !== card && nameOf(other) === name)
    ? `${name} · ${strain}`
    : name;
}

export default function Deck() {
  const [number, setNumber] = useState(0);
  const cards = decks[number];
  const { ranking, alphabetic } = rankings[number];
  const [query, setQuery] = useState("");
  const [ranked, setRanked] = useState(false);
  const [current, setCurrent] = useState(alphabetic[0]);
  const [against, setAgainst] = useState("");
  const other = alphabetic.find((x) => x.card.assembly_accession === against);
  const matches = (ranked ? ranking : alphabetic).filter(({ card: c }) =>
    [
      nameOf(c), c.species, c.strain, c.display_strain_name, c.phylum,
      formerNames[c.phylum ?? ""], c.assembly_accession, c.gram_stain,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  if (!current) return <p role="alert">No cards available.</p>;
  const a = current.card;
  return (
    <section className="explorer">
      <div className="catalog">
        <div className="catalog-heading">
          <h1>Explore</h1>
          <DeckSelect value={number} onChange={(n) => {
            setNumber(n);
            setCurrent(rankings[n].alphabetic[0]);
            setAgainst("");
            setQuery("");
          }} />
        </div>
        <input
          type="search"
          aria-label="Search the deck"
          placeholder="Species, strain, phylum or accession"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="sort">
          <span role="status">
            {matches.length} of {cards.length}
          </span>
          <select
            aria-label="Sort cards"
            value={ranked ? "rank" : "name"}
            onChange={(e) => setRanked(e.target.value === "rank")}
          >
            <option value="name">Name A–Z</option>
            <option value="rank">Highest win rate</option>
          </select>
        </div>
        <div className="choices">
          {matches.map((item) => (
            <button
              key={item.card.assembly_accession}
              aria-pressed={current === item}
              onClick={() => {
                if (item === other) setAgainst(a.assembly_accession);
                setCurrent(item);
              }}
            >
              <i>{deckLabel(item.card)}</i> <span>{percent(item.rate)}</span>
            </button>
          ))}
          {!matches.length && (
            <p>
              No matches. <button onClick={() => setQuery("")}>Clear search</button>
            </p>
          )}
        </div>
        <details>
          <summary>How balanced is the deck?</summary>
          <p>
            Each card faces every other card on all {keys.length} stats. The percentage is the share of
            those {(cards.length - 1) * keys.length} comparisons it wins. Ties count as neither a win nor
            a loss. Rates range from {percent(ranking[ranking.length - 1].rate)} to{" "}
            {percent(ranking[0].rate)}. Choosing a stat changes your odds.
          </p>
        </details>
      </div>
      <div className="viewer">
        <select
          aria-label="Compare against"
          value={against}
          onChange={(e) => setAgainst(e.target.value)}
        >
          <option value="">Single card · choose another to compare</option>
          {alphabetic
            .filter((item) => item !== current)
            .map(({ card }) => (
              <option key={card.assembly_accession} value={card.assembly_accession}>
                {deckLabel(card)}
              </option>
            ))}
        </select>
        {other ? (
          <div className="comparison" aria-live="polite">
            <h2>
              <i>{deckLabel(a)}</i> vs <i>{deckLabel(other.card)}</i>
            </h2>
            <table>
              <caption>Winning values are bold and marked ✓. Oldest GenBank release wins.</caption>
              <thead>
                <tr>
                  <th>Stat</th>
                  <th>{deckLabel(a)}</th>
                  <th>{deckLabel(other.card)}</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => {
                  const winner = compare(a, other.card, k);
                  return (
                    <tr key={k}>
                      <th scope="row">
                        {stats[k][0]}
                        {!winner && " (tie)"}
                      </th>
                      {[a, other.card].map((card, i) => (
                        <td key={card.assembly_accession}>
                          {winner === (i ? -1 : 1) ? (
                            <strong>✓ {display(card, k)}</strong>
                          ) : (
                            display(card, k)
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <button onClick={() => setAgainst("")}>Back to card</button>
          </div>
        ) : (
          <>
            <GenomeCard card={a} />
            <p aria-live="polite">
              {nameOf(a)} wins {current.count} of {(cards.length - 1) * keys.length} comparisons. Tap a
              stat for its definition.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
