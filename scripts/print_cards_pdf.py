#!/usr/bin/env python3
"""Generate a print-and-play PDF of all genome cards (A4, standard playing-card size)."""

from __future__ import annotations

import argparse
import json
from dataclasses import dataclass
import math
from pathlib import Path
from typing import List, Sequence

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch, mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

CARD_WIDTH = 2.5 * inch
CARD_HEIGHT = 3.5 * inch
COLS = 3
ROWS = 3

FONT_DIR = Path("fonts")
DISPLAY_REGULAR = FONT_DIR / "Space_Grotesk" / "static" / "SpaceGrotesk-Regular.ttf"
DISPLAY_BOLD = FONT_DIR / "Space_Grotesk" / "static" / "SpaceGrotesk-Bold.ttf"
BODY_REGULAR = FONT_DIR / "IBM_Plex_Serif" / "IBMPlexSerif-Regular.ttf"
BODY_SEMIBOLD = FONT_DIR / "IBM_Plex_Serif" / "IBMPlexSerif-SemiBold.ttf"
BODY_ITALIC = FONT_DIR / "IBM_Plex_Serif" / "IBMPlexSerif-Italic.ttf"

FONT_DISPLAY = "SpaceGrotesk"
FONT_DISPLAY_BOLD = "SpaceGrotesk-Bold"
FONT_BODY = "IBMPlexSerif"
FONT_BODY_SEMIBOLD = "IBMPlexSerif-SemiBold"
FONT_BODY_ITALIC = "IBMPlexSerif-Italic"


def hex_color(value: str) -> colors.Color:
    value = value.lstrip("#")
    return colors.HexColor(f"#{value}")


@dataclass
class GenomeRow:
    deck: int
    species: str
    display_species: str | None
    assembly_accession: str | None
    strain: str | None
    display_strain_name: str | None
    phylum: str | None
    gram_stain: str | None
    who_priority: bool
    genome_size_mb: float
    genes_per_mb: int
    gene_overlap_pct: float
    coding_dna_pct: float
    pseudogenes: int
    trna_per_mb: float
    rrna_per_mb: float
    gc_content_pct: float
    release_date: str | None
    factoid: str | None


METRICS = [
    ("Genome size (Mb)", "genome_size_mb"),
    ("Genes/Mb", "genes_per_mb"),
    ("Gene overlap (%)", "gene_overlap_pct"),
    ("GC content (%)", "gc_content_pct"),
    ("Coding DNA (%)", "coding_dna_pct"),
    ("Pseudogenes", "pseudogenes"),
    ("tRNA genes/Mb", "trna_per_mb"),
    ("rRNA genes/Mb", "rrna_per_mb"),
    ("Release date · oldest wins", "release_date"),
]


def load_rows(path: Path) -> List[GenomeRow]:
    data = json.loads(path.read_text())
    rows: List[GenomeRow] = []
    for row in data:
        rows.append(
            GenomeRow(
                deck=int(row["deck"]),
                species=row.get("species", "Unknown"),
                display_species=row.get("display_species"),
                assembly_accession=row.get("assembly_accession"),
                strain=row.get("strain"),
                display_strain_name=row.get("display_strain_name"),
                phylum=row.get("phylum"),
                gram_stain=row.get("gram_stain"),
                who_priority=parse_bool(row.get("who_priority")),
                genome_size_mb=float(row["genome_size_mb"]),
                genes_per_mb=int(row["genes_per_mb"]),
                gene_overlap_pct=float(row["gene_overlap_pct"]),
                coding_dna_pct=float(row["coding_dna_pct"]),
                pseudogenes=int(row["pseudogenes"]),
                trna_per_mb=float(row["trna_per_mb"]),
                rrna_per_mb=float(row["rrna_per_mb"]),
                gc_content_pct=float(row["gc_content_pct"]),
                release_date=row["release_date"],
                factoid=row.get("factoid"),
            )
        )
    return rows


def wrap_text(text: str, font: str, size: float, max_width: float) -> List[str]:
    words = text.split()
    lines: List[str] = []
    current = []
    for word in words:
        candidate = " ".join(current + [word])
        if stringWidth(candidate, font, size) <= max_width:
            current.append(word)
        else:
            if current:
                lines.append(" ".join(current))
            current = [word]
    if current:
        lines.append(" ".join(current))
    return lines


def draw_italic_line(c: canvas.Canvas, x: float, y: float, text: str, font: str, size: float) -> None:
    c.saveState()
    c.setFont(font, size)
    c.translate(x, y)
    c.transform(1, 0, 0.18, 1, 0, 0)
    c.drawString(0, 0, text)
    c.restoreState()


def draw_star(c: canvas.Canvas, cx: float, cy: float, outer: float, inner: float) -> None:
    points = []
    for i in range(10):
        angle = (i * 36) - 90
        radius = outer if i % 2 == 0 else inner
        rad = angle * 3.1415926535 / 180
        x = cx + radius * (math.cos(rad))
        y = cy + radius * (math.sin(rad))
        points.append((x, y))
    path = c.beginPath()
    path.moveTo(points[0][0], points[0][1])
    for x, y in points[1:]:
        path.lineTo(x, y)
    path.close()
    c.drawPath(path, stroke=0, fill=1)


def format_metric(value: float | int | str | None) -> str:
    if value is None:
        return "N/A"
    if isinstance(value, str):
        return value
    if isinstance(value, float):
        return f"{value:.2f}"
    return f"{int(value)}"


def parse_bool(value: object) -> bool:
    if isinstance(value, bool):
        return value
    if value is None:
        return False
    return str(value).strip().lower() in {"1", "true", "yes", "y"}


def gram_key_from_value(value: str | None) -> str:
    gram = (value or "").lower()
    if "positive" in gram:
        return "positive"
    if "negative" in gram:
        return "negative"
    if "no cell wall" in gram or "acid-fast" in gram:
        return "neutral"
    return "neutral"


def gram_border_color(key: str, fallback: colors.Color) -> colors.Color:
    if key == "positive":
        return colors.Color(0.47, 0.34, 0.79, alpha=0.9)
    if key == "negative":
        return colors.Color(0.86, 0.4, 0.52, alpha=0.9)
    return colors.Color(0.43, 0.46, 0.49, alpha=0.8)


def gram_label_from_key(key: str, raw: str | None) -> tuple[str, str]:
    if key == "positive":
        return "GRAM +", "Gram-positive"
    if key == "negative":
        return "GRAM −", "Gram-negative"
    return (raw or "Atypical").upper(), raw or "Atypical"


def gram_pill_colors(key: str) -> tuple[colors.Color, colors.Color]:
    if key == "positive":
        return colors.Color(0.47, 0.34, 0.79, alpha=0.18), hex_color("2f1f61")
    if key == "negative":
        return colors.Color(0.86, 0.4, 0.52, alpha=0.18), hex_color("6b2338")
    return colors.Color(0.43, 0.46, 0.49, alpha=0.18), hex_color("2f3438")


def phylum_colors(phylum: str) -> tuple[colors.Color, colors.Color]:
    key = phylum.strip().lower()
    palette = {
        "bacillota": (colors.Color(0.13, 0.42, 0.36, alpha=0.16), hex_color("1f4f44")),
        "pseudomonadota": (colors.Color(0.75, 0.43, 0.13, alpha=0.16), hex_color("6d3e11")),
        "actinomycetota": (colors.Color(0.81, 0.29, 0.28, alpha=0.16), hex_color("6a1f1e")),
        "bacteroidota": (colors.Color(0.15, 0.51, 0.67, alpha=0.16), hex_color("0c4f68")),
        "campylobacterota": (colors.Color(0.21, 0.56, 0.42, alpha=0.16), hex_color("1f5a43")),
        "chlamydiota": (colors.Color(0.69, 0.54, 0.19, alpha=0.16), hex_color("6a4e12")),
        "mycoplasmatota": (colors.Color(0.47, 0.5, 0.53, alpha=0.16), hex_color("3f454b")),
    }
    return palette.get(key, (colors.Color(0.07, 0.12, 0.16, alpha=0.08), hex_color("3d4a55")))


def chunked(rows: Sequence[GenomeRow], size: int) -> List[List[GenomeRow]]:
    return [list(rows[i : i + size]) for i in range(0, len(rows), size)]


def draw_card(c: canvas.Canvas, x: float, y: float, row: GenomeRow) -> None:
    # Palette loosely matches the web UI
    card_bg = hex_color("fff9f0")
    card_border = hex_color("1f2326")
    accent = hex_color("ff8f2f")
    ink = hex_color("12202a")
    ink_soft = hex_color("3d4a55")
    factoid_bg = colors.Color(0.07, 0.12, 0.16, alpha=0.06)

    radius = 14
    padding = 10
    top_offset = 11

    gram_key = gram_key_from_value(row.gram_stain)
    gram_border = gram_border_color(gram_key, card_border)
    c.setFillColor(card_bg)
    c.setStrokeColor(gram_border)
    c.setLineWidth(2.2)
    c.roundRect(x + 1.1, y + 1.1, CARD_WIDTH - 2.2, CARD_HEIGHT - 2.2, radius, stroke=1, fill=1)

    if row.who_priority:
        c.setFillColor(accent)
        draw_star(c, x + CARD_WIDTH - padding - 32, y + CARD_HEIGHT - padding - 6, 5, 2.4)

    # Title
    title_x = x + padding
    title_y = y + CARD_HEIGHT - padding - 10 - top_offset
    display_species = row.display_species or row.species
    phylum = row.phylum or "Unknown phylum"
    phylum_bg, phylum_text = phylum_colors(phylum)

    # Phylum badge
    badge_height = 14
    wide = len(phylum) > 18 or gram_key == "neutral"
    badge_padding = 3 if wide else 6
    badge_font = 6.4 if wide else 7.2
    badge_y = title_y + 8
    c.setFont(FONT_DISPLAY, badge_font)
    badge_text_width = stringWidth(phylum.upper(), FONT_DISPLAY, badge_font)
    badge_width = badge_text_width + badge_padding * 2
    c.setFillColor(phylum_bg)
    c.setStrokeColor(colors.Color(0, 0, 0, alpha=0))
    c.roundRect(title_x, badge_y, badge_width, badge_height, 8, stroke=0, fill=1)
    c.setFillColor(phylum_text)
    c.drawString(title_x + badge_padding, badge_y + 4, phylum.upper())

    # Gram indicator pill
    gram_text, gram_label = gram_label_from_key(gram_key, row.gram_stain)
    gram_bg, gram_text_color = gram_pill_colors(gram_key)
    gram_width = stringWidth(gram_text, FONT_DISPLAY, badge_font) + badge_padding * 2
    gram_x = title_x + badge_width + 6
    c.setFillColor(gram_bg)
    c.roundRect(gram_x, badge_y, gram_width, badge_height, 8, stroke=0, fill=1)
    c.setFillColor(gram_text_color)
    c.drawString(gram_x + badge_padding, badge_y + 4, gram_text)
    c.setFont(FONT_DISPLAY_BOLD, 7.2)
    c.setFillColor(ink_soft)
    tag = f"Deck {row.deck}"
    if gram_x + gram_width + 3 > x + CARD_WIDTH - padding - stringWidth(tag, FONT_DISPLAY_BOLD, 7.2):
        raise ValueError(f"Labels too wide: {row.assembly_accession}")
    c.drawRightString(x + CARD_WIDTH - padding, badge_y + 4, tag)

    title_y -= 9
    c.setFillColor(ink)
    width = CARD_WIDTH - 2 * padding
    size = min(12.5, (width - 2) / stringWidth(display_species, FONT_DISPLAY_BOLD, 1))
    if size < 9:
        raise ValueError(f"Species name too long: {display_species}")
    draw_italic_line(c, title_x, title_y, display_species, FONT_DISPLAY_BOLD, size)
    title_y -= 12

    subtitle = row.assembly_accession or "Reference genome"
    strain = row.display_strain_name or row.strain
    c.setFillColor(ink_soft)
    if strain:
        subtitle += f" • {strain}"
    size = min(8.2, width / stringWidth(subtitle, FONT_DISPLAY, 1))
    if size < 7:
        raise ValueError(f"Strain label too long: {subtitle}")
    c.setFont(FONT_DISPLAY, size)
    c.drawString(title_x, title_y, subtitle)

    # Metrics
    metrics_top = title_y - 16
    for i, (label, key) in enumerate(METRICS):
        value = getattr(row, key)
        text = f"{value:,}" if key == "genes_per_mb" else format_metric(value)
        label_size = 7.8 if key == "release_date" else 8.8
        value_size = 9 if key == "release_date" else 10
        if stringWidth(label, FONT_DISPLAY, label_size) + stringWidth(text, FONT_DISPLAY_BOLD, value_size) + 4 > width:
            raise ValueError(f"Metric too wide: {row.assembly_accession} {key}")
        c.setFillColor(ink_soft)
        c.setFont(FONT_DISPLAY, label_size)
        c.drawString(title_x, metrics_top, label)
        c.setFillColor(ink)
        c.setFont(FONT_DISPLAY_BOLD, value_size)
        c.drawRightString(x + CARD_WIDTH - padding, metrics_top, text)
        c.setStrokeColor(hex_color("929897" if i % 3 == 2 else "d8d5cc"))
        c.setLineWidth(0.5)
        c.line(title_x, metrics_top - 4, x + CARD_WIDTH - padding, metrics_top - 4)
        metrics_top -= 15

    # Factoid box
    factoid_height = 45
    factoid_y = y + padding
    c.setFillColor(factoid_bg)
    c.setStrokeColor(colors.Color(0.07, 0.12, 0.16, alpha=0.15))
    c.roundRect(
        x + padding,
        factoid_y,
        CARD_WIDTH - 2 * padding,
        factoid_height,
        6,
        stroke=1,
        fill=1,
    )

    factoid_text = row.factoid or "Factoid coming soon."
    c.setFillColor(ink)
    c.setFont(FONT_BODY, 8.2)
    width = CARD_WIDTH - 2 * padding - 8
    lines = wrap_text(factoid_text, FONT_BODY, 8.2, width)
    if len(lines) > 4 or any(stringWidth(line, FONT_BODY, 8.2) > width for line in lines):
        raise ValueError(f"Factoid too long for {row.assembly_accession}")
    text_y = factoid_y + (factoid_height + (len(lines) - 1) * 10) / 2 - 3
    for line in lines:
        c.drawString(x + padding + 4, text_y, line)
        text_y -= 10


def draw_card_back(c: canvas.Canvas, x: float, y: float) -> None:
    c.saveState()
    c.translate(x + CARD_WIDTH / 2, y + CARD_HEIGHT / 2)
    cream = hex_color("fff9f0")
    accent = hex_color("ff8224")
    ink = hex_color("12202a")
    c.setFillColor(cream)
    c.setStrokeColor(ink)
    c.setLineWidth(2)
    c.roundRect(-89, -125, 178, 250, 14, stroke=1, fill=1)
    c.setLineWidth(0.65)
    c.roundRect(-83, -119, 166, 238, 10)
    # Mirrored strands and diamond pips frame the mark.
    for _ in range(2):
        c.setStrokeColor(ink)
        c.setLineWidth(0.8)
        for i in range(10):
            h = 67 + 3 * i
            c.bezier(-82, h, -24, h + 40, 24, h - 36, 82, h + 4)
        c.setFillColor(accent)
        for dx in (-70, 70):
            c.saveState()
            c.translate(dx, 109)
            c.rotate(45)
            c.rect(-3, -3, 6, 6, fill=1, stroke=0)
            c.restoreState()
        c.rotate(180)
    c.drawImage("app/icon.png", -41, -28, 82, 82, mask="auto")
    c.setFillColor(ink)
    c.setFont(FONT_DISPLAY_BOLD, 18)
    c.drawCentredString(0, -46, "Genome Clash")
    c.restoreState()


def build_press(rows: List[GenomeRow], output: Path) -> None:
    bleed, margin = 3 * mm, 8 * mm
    w, h = CARD_WIDTH, CARD_HEIGHT
    output.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(output), pagesize=(w + 2 * margin, h + 2 * margin), initialFontName=FONT_DISPLAY)
    c.setTitle("Genome Clash | Nine-stat deck | 3 mm bleed")
    c.setTrimBox((margin, margin, margin + w, margin + h))
    c.setBleedBox((margin - bleed, margin - bleed, margin + w + bleed, margin + h + bleed))
    for row in rows:
        for back in (False, True):
            c.translate(margin, margin)
            c.setFillColor(hex_color("fff9f0"))
            c.rect(-bleed, -bleed, w + 2 * bleed, h + 2 * bleed, fill=1, stroke=0)
            # Keep the fine coloured frame inside the trim tolerance.
            c.saveState()
            c.translate(4, 4)
            c.scale((w - 8) / w, (h - 8) / h)
            if back:
                draw_card_back(c, 0, 0)
            else:
                draw_card(c, 0, 0, row)
            c.restoreState()
            c.setStrokeColorCMYK(0, 0, 0, 1)
            c.setLineWidth(0.25)
            for x, dx in [(0, -1), (w, 1)]:
                for y, dy in [(0, -1), (h, 1)]:
                    c.line(x + dx * 4 * mm, y, x + dx * 7 * mm, y)
                    c.line(x, y + dy * 4 * mm, x, y + dy * 7 * mm)
            c.showPage()
    c.save()


def compute_grid(page_width: float, page_height: float) -> tuple[float, float, float, float]:
    margin_x = 0.2 * inch
    margin_y = 0.3 * inch
    gap_x = (page_width - 2 * margin_x - COLS * CARD_WIDTH) / (COLS - 1)
    gap_y = (page_height - 2 * margin_y - ROWS * CARD_HEIGHT) / (ROWS - 1)

    if gap_x < 0 or gap_y < 0:
        raise ValueError("Card layout does not fit on the page with current margins.")

    return margin_x, margin_y, gap_x, gap_y


def build_pdf(rows: List[GenomeRow], output: Path, include_backs: bool) -> None:
    page_width, page_height = A4
    margin_x, margin_y, gap_x, gap_y = compute_grid(page_width, page_height)

    register_fonts()
    output.parent.mkdir(parents=True, exist_ok=True)
    c = canvas.Canvas(str(output), pagesize=A4, initialFontName=FONT_DISPLAY)
    numbers = sorted({row.deck for row in rows})
    c.setTitle("Genome Clash | Deck " + ", ".join(map(str, numbers)) + " | A4")

    per_page = COLS * ROWS
    for page_rows in chunked(rows, per_page):
        c.setFont(FONT_DISPLAY_BOLD, 8)
        c.setFillColor(hex_color("3d4a55"))
        c.drawCentredString(page_width / 2, page_height - 13, f"Genome Clash   /   Deck {page_rows[0].deck}")
        for idx, row in enumerate(page_rows):
            col = idx % COLS
            row_idx = idx // COLS
            x = margin_x + col * (CARD_WIDTH + gap_x)
            y = page_height - margin_y - CARD_HEIGHT - row_idx * (CARD_HEIGHT + gap_y)
            draw_card(c, x, y, row)
        c.showPage()

        if include_backs:
            for idx in range(len(page_rows)):
                # Mirror columns for duplex alignment.
                col = (COLS - 1) - (idx % COLS)
                row_idx = idx // COLS
                x = margin_x + col * (CARD_WIDTH + gap_x)
                y = page_height - margin_y - CARD_HEIGHT - row_idx * (CARD_HEIGHT + gap_y)
                draw_card_back(c, x, y)
            c.showPage()

    c.save()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Generate a print-ready PDF of Genome Clash cards.")
    parser.add_argument("--press", help="Also generate individual fronts and backs with 3 mm bleed.")
    parser.add_argument("--split", action="store_true", help="Also write a duplex A4 PDF per deck.")
    parser.add_argument(
        "--input",
        default="public/data/genomes.json",
        help="Input JSON file (default: public/data/genomes.json)",
    )
    parser.add_argument(
        "--output",
        default="public/print/genome-clash-cards.pdf",
        help="Output PDF path (default: public/print/genome-clash-cards.pdf)",
    )
    parser.add_argument(
        "--include-backs",
        action="store_true",
        help="Add a mirrored back page after each front page for duplex printing.",
    )
    return parser.parse_args()


def register_fonts() -> None:
    missing = [
        p for p in (DISPLAY_REGULAR, DISPLAY_BOLD, BODY_REGULAR, BODY_SEMIBOLD, BODY_ITALIC) if not p.exists()
    ]
    if missing:
        missing_list = ", ".join(str(p) for p in missing)
        raise FileNotFoundError(
            "Missing font files required for PDF rendering: "
            f"{missing_list}. Place the font files under the 'fonts/' directory."
        )

    pdfmetrics.registerFont(TTFont(FONT_DISPLAY, str(DISPLAY_REGULAR)))
    pdfmetrics.registerFont(TTFont(FONT_DISPLAY_BOLD, str(DISPLAY_BOLD)))
    pdfmetrics.registerFont(TTFont(FONT_BODY, str(BODY_REGULAR)))
    pdfmetrics.registerFont(TTFont(FONT_BODY_SEMIBOLD, str(BODY_SEMIBOLD)))
    pdfmetrics.registerFont(TTFont(FONT_BODY_ITALIC, str(BODY_ITALIC)))


def main() -> int:
    args = parse_args()
    rows = load_rows(Path(args.input))
    if not rows:
        print("No genomes found in input JSON.")
        return 1
    rows.sort(key=lambda row: row.deck)
    output = Path(args.output)
    if args.split:
        groups = [[row for row in rows if row.deck == number] for number in (1, 2, 3)]
        if any(len(group) != 2 * COLS * ROWS for group in groups) or len(rows) != 54:
            raise ValueError("Expected three decks of 18 cards each")
    build_pdf(rows, output, args.include_backs)
    if args.split:
        for number, group in enumerate(groups, 1):
            build_pdf(group, output.with_name(f"genome-clash-deck-{number}.pdf"), True)
        # All changes from the first 54-card edition are on the second sheets.
        replacements = [row for group in groups for row in group[COLS * ROWS:]]
        build_pdf(replacements, output.with_name("genome-clash-clinical-update.pdf"), True)
    if args.press:
        build_press(rows, Path(args.press))
    print(f"Wrote PDF to {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
