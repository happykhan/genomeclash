import tempfile
import unittest
from pathlib import Path

from scripts.genome_metrics import parse_gff


class CardMetrics(unittest.TestCase):
    def test_neighbours_coverage_and_density(self):
        # Nested intervals, shared endpoints and two independent sequences.
        features = [
            ("a", "gene", 1, 100),
            ("a", "gene", 10, 20),
            ("a", "gene", 30, 60),
            ("b", "gene", 1, 30),
            ("b", "gene", 30, 90),
            ("a", "CDS", 1, 100),
            ("a", "CDS", 10, 20),
            ("a", "CDS", 90, 120),
            ("b", "CDS", 1, 60),
            ("b", "pseudogene", 100, 200),
            ("a", "tRNA", 150, 160),
            ("b", "rRNA", 250, 280),
        ]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "example.gff"
            path.write_text("".join(
                f"{seq}\t.\t{kind}\t{start}\t{stop}\t.\t+\t.\tprotein_id=test\n"
                for seq, kind, start, stop in reversed(features)
            ) + "b\t.\tCDS\t100\t200\t.\t+\t.\tpseudo=true\n")
            self.assertEqual(parse_gff(path, 3000), {
                "genes_per_mb": 1666,
                "gene_overlap_pct": 66.67,
                "coding_dna_pct": 6.0,
                "pseudogenes": 1,
                "trna_per_mb": 333.33,
                "rrna_per_mb": 333.33,
            })
