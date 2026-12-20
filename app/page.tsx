"use client";

import { useEffect, useState } from "react";
import DeckSelect, { decks } from "./components/DeckSelect";
import GenomeCard from "./components/GenomeCard";
import {
  Match,
  Mode,
  Stat,
  advance,
  compare,
  cpuPick,
  display,
  finished,
  keys,
  nameOf,
  rule,
  score,
  start,
  stats,
} from "./game";

type Session = { mode: Mode; solo: Match; pair: Match; undo?: Match };
const storageKey = "genome-clash-v1";
const storageFor = (n: number) => n ? `${storageKey}-deck-${n}` : storageKey;
const versionFor = (n: number) => `genbank:${keys.join(",")}:${decks[n].map(c => c.assembly_accession).join(",")}`;

function valid(m: Match, mode: Mode, size: number) {
  return (
    m &&
    Array.isArray(m.deck) &&
    m.deck.length >= (mode === "solo" ? 2 : 1) &&
    m.deck.every((i) => Number.isInteger(i) && i >= 0 && i < size) &&
    [m.you, m.them, m.ties, m.round].every((n) => Number.isInteger(n) && n >= 0) &&
    (!m.result || ["win", "loss", "tie"].includes(m.result)) &&
    (m.stat === undefined || keys.includes(m.stat))
  );
}

function load(n: number): Session {
  const cards = decks[n];
  const version = versionFor(n);
  try {
    const saved = JSON.parse(localStorage.getItem(storageFor(n)) || "null");
    if (saved?.solo && `genbank:${saved.version}` === version) {
      // A completed round was scored using the old assembly dates.
      if (saved.solo.stat === "release_date") delete saved.solo.stat;
      saved.version = version;
    }
    // The original 34 cards retain their indices. Finish the current draw pile
    // before shuffling in the expansion.
    const original = decks[0].slice(0, 34).filter(c => !n || c.deck === n)
      .map(c => c.assembly_accession).join(",");
    // The clinical edition replaces only the expansion slots. Keep scores
    // and draw order, but don't show a past result against a replacement.
    if (saved?.solo && saved.version !== version &&
        saved.version?.startsWith(`${keys.join(",")}:${original},`) &&
        saved.version.split(":")[1].split(",").length === cards.length) {
      delete saved.solo.stat;
      saved.version = version;
    }
    if (!n && saved?.solo && [original, `${keys.join(",")}:${original}`].includes(saved.version)) {
      if (saved.version === original || saved.solo.stat === "release_date") delete saved.solo.stat;
      saved.version = version;
    }
    if (
      saved?.version === version &&
      ["solo", "pair"].includes(saved.mode) &&
      valid(saved.solo, "solo", cards.length) &&
      valid(saved.pair, "pair", cards.length) &&
      (!saved.undo || valid(saved.undo, "pair", cards.length))
    )
      return saved;
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
  return { mode: "solo", solo: start(cards.length), pair: start(cards.length) };
}

export default function HomePage() {
  const [number, setNumber] = useState(0);
  const cards = decks[number];
  const [savedSession, setSession] = useState<Session>();
  function chooseDeck(n: number, mode?: Mode) {
    const next = load(n);
    setNumber(n);
    setSession({ ...next, mode: mode ?? next.mode });
  }
  useEffect(() => {
    let n = 0;
    try {
      const last = Number(localStorage.getItem(`${storageKey}-selection`));
      if (decks[last]) n = last;
    } catch { /* Storage is optional. */ }
    chooseDeck(n);
  }, []);
  useEffect(() => {
    if (savedSession) {
      try {
        localStorage.setItem(`${storageKey}-selection`, String(number));
        localStorage.setItem(storageFor(number), JSON.stringify({ ...savedSession, version: versionFor(number) }));
      } catch {
        /* Play in memory. */
      }
    }
  }, [savedSession, number]);
  if (cards.length < 2)
    return <p role="alert">The deck needs at least two cards. Please check back later.</p>;
  if (!savedSession) return <p role="status">Shuffling cards…</p>;
  const session = savedSession;
  const { mode } = session;
  const solo = mode === "solo";
  const m = session[mode];
  const card = cards[m.deck[0]],
    opponent = cards[m.deck[1]];
  const cpuTurn = solo && m.round % 2 === 0;
  const other = solo ? "Computer" : "Friend";
  const done = finished(m);
  function update(next: Match, undo = session.undo) {
    setSession({ ...session, [mode]: next, undo });
  }
  function play(stat: Stat) {
    const result = compare(card, opponent, stat);
    update(score(m, result > 0 ? "win" : result < 0 ? "loss" : "tie", stat));
  }
  function restart() {
    if (done || window.confirm("Start a new match and clear this score?")) {
      setSession({ ...session, [mode]: start(cards.length), undo: solo ? session.undo : undefined });
    }
  }
  const message = done
    ? m.you === 10
      ? "You won the match!"
      : `${other} wins the match`
    : m.result
      ? { win: "You won the round", loss: `${other} wins the round`, tie: "Tie · no points" }[m.result]
      : cpuTurn
        ? "Computer’s turn"
        : solo
          ? "Choose a stat"
          : "Compare your cards";

  return (
    <section className={`game ${m.result ? "scored" : ""}`}>
      <div className="console">
        <div className="modes" aria-label="Game mode" role="group">
          <button aria-pressed={solo} onClick={() => setSession({ ...session, mode: "solo" })}>
            Solo
          </button>
          <button aria-pressed={!solo} onClick={() => setSession({ ...session, mode: "pair" })}>
            Two phones
          </button>
          <DeckSelect value={number} onChange={(n) => chooseDeck(n, mode)} />
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div className="score">
            You <strong>{m.you}</strong> <span>:</span> <strong>{m.them}</strong> {other}
          </div>
          <div className="summary">
            Round {m.round} · {m.ties} {m.ties === 1 ? "tie" : "ties"} · First to 10
          </div>
          <h1>{message}</h1>
          <span className="sr">Your card: {nameOf(card)}</span>
          {m.stat && (
            <div className="outcome">
              <b>{stats[m.stat][0]}</b> · {rule(m.stat)}
              <div>
                You <strong>{display(card, m.stat)}</strong>
              </div>
              <div>
                <i>{nameOf(opponent)}</i> <strong>{display(opponent, m.stat)}</strong>
              </div>
            </div>
          )}
          {!m.result && (
            <p>
              {solo
                ? cpuTurn
                  ? "Reveal the computer’s choice to score."
                  : "Tap a stat to learn about it, then play it."
                : "Open on both phones. Take turns calling a stat, then each record the result."}
            </p>
          )}
        </div>
        <div className="actions">
          {m.result ? (
            <button
              className="next"
              onClick={() => (done ? restart() : update(advance(m, mode, cards.length)))}
            >
              {done ? "Play again" : "Next round"}
            </button>
          ) : cpuTurn ? (
            <button className="next" onClick={() => play(cpuPick(opponent, cards))}>
              Reveal choice
            </button>
          ) : (
            !solo && (
              <>
                <button className="next" onClick={() => update(score(m, "win"), m)}>
                  I won
                </button>
                <button onClick={() => update(score(m, "tie"), m)}>Tie</button>
                <button onClick={() => update(score(m, "loss"), m)}>I lost</button>
              </>
            )
          )}
          {!solo && session.undo && (
            <button onClick={() => setSession({ ...session, pair: session.undo!, undo: undefined })}>
              Undo
            </button>
          )}
        </div>
      </div>
      <GenomeCard
        card={card}
        onPlay={solo && !m.result && !cpuTurn ? play : undefined}
        selected={m.stat}
      />
      {!done && (
        <button className="reset" onClick={restart}>
          New match
        </button>
      )}
    </section>
  );
}
