import cards from "../../public/data/genomes.json";
import themes from "../../data/themes.json";

export const decks = [cards, ...themes.map((_, i) => cards.filter((c) => c.deck === i + 1))];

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
          {i ? `${i}. ${themes[i - 1].short}` : `All · ${group.length}`}
        </option>
      ))}
    </select>
  );
}
