import Link from "next/link";

export default function HowToPlayPage() {
  return (
    <section className="about">
      <h1>How to play</h1>
      <p>
        Pick Deck 1, 2 or 3 to play with 18 cards, or choose All to mix all 54.
        Each selection has its own score. On two phones, choose the same deck.
      </p>
      <p>
        First to 10 points wins. Take turns choosing one of nine stats before revealing your cards. Higher values
        win, except for release dates: the oldest wins. A missing value (N/A) loses to any known value.
      </p>
      <h2 className="howto-heading">Solo</h2>
      <p>
        You go first. Tap a stat to read its definition, then confirm your choice. On its turn the
        computer samples two stats at random and picks the one that beats more cards in the selected deck. It
        only sees its own card. Reveal its choice to score.
      </p>
      <h2 className="howto-heading">Two phones</h2>
      <p>
        Choose Two phones on each device and start a new match together. Decide who calls first. Read
        your values aloud. Each person records the result from their own perspective. The phones keep
        separate scores. Use Undo to correct the last round.
      </p>
      <h2 className="howto-heading">Scoring</h2>
      <p>
        The winner earns one point. Genes/Mb rounds down to a whole number. Equal displayed values, including two missing values, are a tie.
        Nobody scores on a tie. Discard both cards, switch callers and draw again. Reshuffle when there
        aren’t enough cards left. Solo uses one shared deck; phones shuffle independently.
      </p>
      <h2 className="howto-heading">Explore or print</h2>
      <p>
        In the <Link href="/deck">deck explorer</Link>, tap stats to learn without playing. The star on
        USA300 FPR3757 marks methicillin-resistant <i>Staphylococcus aureus</i> (MRSA), a
        <a href="https://www.who.int/news/item/17-05-2024-who-updates-list-of-drug-resistant-bacteria-most-threatening-to-human-health"> WHO 2024 priority category</a>.
        For tabletop play, <Link href="/print-and-play">print the deck</Link>,
        deal one card to each player per round and keep score on paper.
      </p>
    </section>
  );
}
