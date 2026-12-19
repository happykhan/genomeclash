export default function PrintAndPlayPage() {
  return (
    <section className="about">
      <h1>Print and Play</h1>
      <p>
        All 34 cards have nine stats and a matching Helix Ace back. Each card measures
        63.5 × 88.9 mm (2.5 × 3.5 inches).
      </p>
      <h2 className="howto-heading">Print at home</h2>
      <p>
        Use four sheets of A4. Print double-sided at 100% scale and flip on the long edge.
        Test the first two pages on one sheet, check alignment, then cut along the card edges.
      </p>
      <p>
        <a className="download-link" href="/print/genome-clash-cards.pdf" download>
          Download A4 PDF · 8 pages
        </a>
      </p>
      <h2 className="howto-heading">Send to a print shop</h2>
      <p>
        This RGB PDF alternates individual fronts and backs. It includes a 3 mm bleed,
        trim boxes and crop marks. Ask your printer to confirm the colour profile and proof one card.
      </p>
      <p>
        <a className="download-link" href="/print/genome-clash-press.pdf" download>
          Download press PDF · 68 pages
        </a>
      </p>
    </section>
  );
}
