import themes from "../../data/themes.json";

export default function PrintAndPlayPage() {
  return (
    <section className="about">
      <h1>Print and Play</h1>
      <p>
        Each deck has 18 cards and fits on two sheets of A4. Play one theme or shuffle all 54 cards together.
      </p>
      <h2 className="howto-heading">Choose a deck</h2>
      <ul className="deck-files">
        {themes.map(({ name, description }, i) => (
          <li key={name}>
            <a href={`/print/genome-clash-deck-${i + 1}.pdf`} download>
              {i + 1}. {name} <span>PDF ↓</span>
            </a>
            <p>{description}</p>
          </li>
        ))}
      </ul>
      <p>
        <a className="download-link" href="/print/genome-clash-cards.pdf" download>
          All three decks · 6 sheets
        </a>
      </p>
      <h2 className="howto-heading">Print at home</h2>
      <p>
        Print double-sided at 100% scale, flip on the long edge and cut along the card borders.
      </p>
      <h2 className="howto-heading">Send to a print shop</h2>
      <p>
        The print shop PDF includes all 54 cards at 63.5 × 88.9 mm with 3 mm bleed and crop marks.
      </p>
      <p>
        <a className="download-link" href="/print/genome-clash-press.pdf" download>
          All three decks · 108-page press PDF
        </a>
      </p>
    </section>
  );
}
