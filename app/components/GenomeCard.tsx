"use client";

import { useRef, useState } from "react";
import { Card, Stat, display, keys, nameOf, rule, stats } from "../game";

export default function GenomeCard({
  card,
  onPlay,
  selected,
}: {
  card: Card;
  onPlay?: (key: Stat) => void;
  selected?: Stat;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [key, setKey] = useState<Stat>(keys[0]);
  const gram = card.gram_stain?.toLowerCase() || "";
  const group = gram.includes("positive")
    ? "positive"
    : gram.includes("negative")
      ? "negative"
      : "neutral";
  const strain = card.display_strain_name || card.strain;
  const factoid = card.factoid_parts?.map((part, i) =>
    i % 2 ? <i key={i}>{part}</i> : part
  ) ?? card.factoid;
  return (
    <article className="card" aria-label={nameOf(card)}>
      <div className={`card-frame gram-${group}`}>
        <div className="card-title">
          <div className="card-title__meta">
            <span className="gram-indicator">
              {group === "neutral"
                ? card.gram_stain || "Unknown"
                : group === "positive"
                  ? "Gram +"
                  : "Gram −"}
            </span>
            <span className={`phylum-badge phylum-${card.phylum?.toLowerCase()}`}>{card.phylum}</span>
            {String(card.who_priority) === "true" && <small>★ WHO priority</small>}
            <span className="deck-number">Deck {card.deck}</span>
          </div>
          <h2>{nameOf(card)}</h2>
          <p>
            {card.assembly_accession}
            {strain && ` · ${strain}`}
          </p>
        </div>
        <div className="card-metrics">
          {keys.map((k) => (
            <button
              type="button"
              key={k}
              className={`metric ${selected === k ? "picked" : ""}`}
              aria-haspopup="dialog"
              onClick={() => {
                setKey(k);
                dialog.current?.showModal();
              }}
            >
              <span>
                {stats[k][0]}
                {k === "release_date" && <small> · oldest</small>}
              </span>
              <strong>{display(card, k)}</strong>
              <b aria-hidden="true">{onPlay ? "›" : "ⓘ"}</b>
            </button>
          ))}
        </div>
        {card.factoid && (
          <>
            <div className="card-factoid">{factoid}</div>
            <details key={card.assembly_accession} className="compact-fact">
              <summary>Card fact</summary>
              {factoid}
            </details>
          </>
        )}
      </div>
      <dialog ref={dialog} aria-labelledby="definition">
        <h2 id="definition">{stats[key][0]}</h2>
        <p>{stats[key][1]}</p>
        {key === "release_date" && card.genbank_accession && (
          <p>
            GenBank: {card.genbank_accession}
            {card.genbank_sections && ` (original sections: ${card.genbank_sections})`}
          </p>
        )}
        <p>
          <i>{nameOf(card)}</i>: <strong>{display(card, key)}</strong>
        </p>
        <p>{rule(key)}.</p>
        <div className="actions">
          <button onClick={() => dialog.current?.close()}>{onPlay ? "Go back" : "Close"}</button>
          {onPlay && (
            <button
              className="next"
              onClick={() => {
                dialog.current?.close();
                onPlay(key);
              }}
            >
              Play this stat
            </button>
          )}
        </div>
      </dialog>
    </article>
  );
}
