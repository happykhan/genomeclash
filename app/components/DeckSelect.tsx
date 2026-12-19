import cards from "../../public/data/genomes.json";

export const decks = [cards, ...[1, 2, 3].map((n) => cards.filter((c) => c.deck === n))];

export default function DeckSelect({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <select
      className="deck-select"
      aria-label="Choose deck"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      {decks.map((group, i) => (
        <option key={i} value={i}>
          {i ? `Deck ${i}` : "All"} · {group.length}
        </option>
      ))}
    </select>
  );
}
