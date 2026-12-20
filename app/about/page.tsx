import Link from "next/link";

export default function AboutPage() {
  return (
    <section className="about">
      <h1>About Genome Clash</h1>
      <p>
        Genome Clash is an educational card game. Each card represents one bacterial strain.
        The accession beneath its name identifies the assembly used for the sequence statistics.
        The date comes from the original GenBank chromosome record, including earlier releases
        in sections. Tap GenBank release to see the source accession.
      </p>
      <p>
        <Link href="/deck">Explore the deck</Link> to browse and compare cards.
      </p>
      <p>
        This edition uses a snapshot of <a href="https://www.ncbi.nlm.nih.gov/refseq/">NCBI RefSeq</a>.
        It includes older versions for <i>Rhodopseudomonas palustris</i> CGA009 and <i>Coxiella burnetii</i> RSA 493.
        RefSeq has suppressed the records for <i>Helicobacter pylori</i> 26695 and <i>Haemophilus influenzae</i> Rd KW20
        because of numerous frameshifted proteins. Their annotation counts deserve extra caution.
      </p>
      <h2 className="howto-heading">Reading the labels</h2>
      <p>
        Names follow <a href="https://www.ncbi.nlm.nih.gov/taxonomy">NCBI Taxonomy</a>.
        Older books may call Bacillota, Pseudomonadota, Actinomycetota and Bacteroidota
        by their earlier names: Firmicutes, Proteobacteria, Actinobacteria and Bacteroidetes, respectively.
        The classification of <a href="https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi?id=100226"><i>Streptomyces coelicolor</i> A3(2)</a> is debated.
      </p>
      <p>
        Gram labels describe typical staining or cell envelope features. <i>Chlamydia</i>, <i>Rickettsia</i>, <i>Coxiella</i> and
        <i> Legionella</i> can be difficult to see with a routine Gram stain. <i>Mycobacterium tuberculosis</i> is
        acid-fast. <i>Mycoplasmoides genitalium</i>, also called <i>Mycoplasma genitalium</i>, lacks a cell wall.
      </p>
      <p>
        Genome Clash is intended for learning, exploration, and scientific curiosity. It is not
        affiliated with NCBI.
      </p>
      <p>
        Made with ❤️ by <a href="https://happykhan.com" target="_blank" rel="noopener noreferrer">Nabil-Fareed Alikhan</a>. Source code available on <a href="https://github.com/happykhan/genomeclash" target="_blank" rel="noopener noreferrer">GitHub</a>.
      </p>
      <div className="about-rules">
        <h2>Quick Rules</h2>
        <ul>
          <li>Play solo, on two phones or with the print-and-play deck.</li>
          <li>Each player draws one card; one player chooses a stat to compare.</li>
          <li>Higher value wins, except the oldest GenBank release wins. Ties score no points.</li>
          <li>Winner scores 1 point; both players draw new cards.</li>
          <li>N/A counts as the lowest value. First to 10 points wins.</li>
        </ul>
      </div>
    </section>
  );
}
