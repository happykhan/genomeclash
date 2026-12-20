export const stats = {
  genome_size_mb: [
    "Genome size (Mb)",
    "The length of the DNA in millions of base pairs. A 3 Mb genome contains about three million base pairs.",
  ],
  genes_per_mb: [
    "Genes/Mb",
    "How tightly genes are packed. We divide the annotated gene count by the genome length in millions of base pairs and round down. Pseudogenes are counted separately.",
  ],
  gene_overlap_pct: [
    "Gene overlap (%)",
    "The percentage of neighbouring gene pairs that share at least one DNA base. We compare consecutive genes in position order on each DNA sequence, including genes on opposite strands.",
  ],
  gc_content_pct: [
    "GC content (%)",
    "The percentage of DNA bases that are guanine (G) or cytosine (C). At 50%, half the bases are G or C.",
  ],
  coding_dna_pct: [
    "Coding DNA (%)",
    "The percentage of the genome covered by annotated protein-coding sequences with a protein ID. A base shared by two coding sequences counts just once.",
  ],
  pseudogenes: [
    "Pseudogenes",
    "NCBI counts gene-like sequences thought to have lost their original function. Zero means none were annotated in this record.",
  ],
  trna_per_mb: [
    "tRNA genes/Mb",
    "Transfer RNA brings amino acids to the ribosome to build proteins. This is the number of annotated transfer RNA genes per million DNA base pairs.",
  ],
  rrna_per_mb: [
    "rRNA genes/Mb",
    "Ribosomal RNA forms the core of the ribosome, where proteins are made. This counts individual ribosomal RNA genes per million DNA base pairs.",
  ],
  release_date: [
    "GenBank release",
    "When the complete chromosome sequence first appeared in GenBank, including releases in sections. Plasmids and later revisions don’t count. The paper may have appeared on a different date.",
  ],
};
export type Stat = keyof typeof stats;
export const keys = Object.keys(stats) as Stat[];
export type Card = Record<Stat, number | string | null> & {
  deck: number;
  species: string;
  species_ani?: string | null;
  display_species?: string | null;
  strain?: string | null;
  display_strain_name?: string | null;
  assembly_accession: string;
  genbank_accession?: string | null;
  genbank_sections?: string;
  gram_stain?: string | null;
  phylum?: string | null;
  who_priority?: boolean | string | null;
  factoid?: string | null;
  factoid_parts?: string[];
};
// An ANI match can identify a related species instead of the deposited organism.
export const nameOf = (c: Card) => c.display_species || c.species;
export const rule = (key: Stat) => (key === "release_date" ? "Oldest date wins" : "Higher value wins");
export function display(c: Card, key: Stat) {
  const value = c[key];
  if (value == null || value === "") return "N/A";
  if (key === "genes_per_mb") return Math.floor(Number(value)).toLocaleString("en-US");
  return typeof value === "number" && key !== "pseudogenes" ? value.toFixed(2) : String(value);
}
function points(c: Card, key: Stat) {
  const text = display(c, key);
  const n = key === "release_date" ? -Date.parse(text) : Number(text.replaceAll(",", ""));
  return Number.isFinite(n) ? n : -Infinity;
}
export function compare(a: Card, b: Card, key: Stat) {
  const x = points(a, key),
    y = points(b, key);
  return x === y ? 0 : x > y ? 1 : -1;
}
function wins(card: Card, cards: Card[], key: Stat) {
  return cards.filter((other) => compare(card, other, key) > 0).length;
}
export function balance(cards: Card[]) {
  return cards
    .map((card) => {
      const count = keys.reduce((n, key) => n + wins(card, cards, key), 0);
      return { card, count, rate: count / ((cards.length - 1) * keys.length) };
    })
    .sort((a, b) => b.count - a.count);
}
export function shuffle<T>(items: T[]) {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function cpuPick(card: Card, cards: Card[]) {
  const [a, b] = shuffle(keys);
  return wins(card, cards, a) >= wins(card, cards, b) ? a : b;
}
export type Mode = "solo" | "pair";
export type Result = "win" | "loss" | "tie";
export type Match = {
  deck: number[];
  round: number;
  you: number;
  them: number;
  ties: number;
  result?: Result;
  stat?: Stat;
};
export function start(size: number): Match {
  return {
    deck: shuffle(Array.from({ length: size }, (_, i) => i)),
    round: 1,
    you: 0,
    them: 0,
    ties: 0,
  };
}
export const finished = (m: Match) => Math.max(m.you, m.them) >= 10;
export function score(m: Match, result: Result, stat?: Stat): Match {
  if (m.result || finished(m)) return m;
  return {
    ...m,
    stat,
    result,
    you: m.you + Number(result === "win"),
    them: m.them + Number(result === "loss"),
    ties: m.ties + Number(result === "tie"),
  };
}
export function advance(m: Match, mode: Mode, size: number): Match {
  if (!m.result || finished(m)) return m;
  const step = mode === "solo" ? 2 : 1;
  const rest = m.deck.slice(step);
  return {
    ...m,
    round: m.round + 1,
    result: undefined,
    stat: undefined,
    deck: rest.length < step ? start(size).deck : rest,
  };
}
