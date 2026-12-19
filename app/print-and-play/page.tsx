export default function PrintAndPlayPage() {
  return (
    <section className="about">
      <h1>Print and Play</h1>
      <p>
        Choose one clinical microbiology deck of 18 cards or mix all 54. Each deck fills two double-sided A4 sheets.
        The number on the front helps you sort the cards after a game. All backs are identical.
      </p>
      <h2 className="howto-heading">Choose a deck</h2>
      <ul className="deck-files">
        {[
          ["Staphylococcus epidermidis", "Streptococcus agalactiae"],
          ["Streptococcus pyogenes", "Proteus mirabilis"],
          ["Moraxella catarrhalis", "Enterococcus faecalis"],
        ].map(([a, b], i) => (
          <li key={a}>
            <a href={`/print/genome-clash-deck-${i + 1}.pdf`} download>Deck {i + 1} PDF</a>
            <span>Includes <i>{a}</i> and <i>{b}</i></span>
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
        Already printed the previous three 18-card decks? Keep the first sheet of each and
        replace the second with the <a href="/print/genome-clash-clinical-update.pdf" download>
          clinical update PDF (3 sheets)</a>. It includes 20 new cards and seven returning cards.
      </p>
      <p>
        Print double-sided at 100% scale and flip on the long edge. Each four-page deck
        alternates fronts and backs. Check alignment on the first sheet, then cut along the
        borders. Each card measures 63.5 × 88.9 mm (2.5 × 3.5 inches).
      </p>
      <h2 className="howto-heading">Send to a print shop</h2>
      <p>
        This RGB PDF alternates individual fronts and backs. It includes a 3 mm bleed,
        trim boxes and crop marks. Ask your printer to confirm the colour profile and proof one card.
      </p>
      <p>
        <a className="download-link" href="/print/genome-clash-press.pdf" download>
          All three decks · 108-page press PDF
        </a>
      </p>
    </section>
  );
}
