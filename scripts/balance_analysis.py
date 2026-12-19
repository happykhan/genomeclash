#!/usr/bin/env python3
"""Genome Clash balance analysis: win rates, card strength, correlations, and plots."""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import List

import numpy as np
import pandas as pd
import seaborn as sns
import matplotlib

matplotlib.use("Agg")
from matplotlib import pyplot as plt

STATS = [
    "genome_size_mb",
    "genes_per_mb",
    "gene_overlap_pct",
    "gc_content_pct",
    "coding_dna_pct",
    "pseudogenes",
    "trna_per_mb",
    "rrna_per_mb",
    "release_date_num",
]


def load_data(path: Path) -> pd.DataFrame:
    df = pd.read_json(path)
    df["release_date_num"] = -pd.to_datetime(df["release_date"]).map(pd.Timestamp.toordinal)
    return df


def win_matrix(values: np.ndarray) -> np.ndarray:
    wins = (values[:, None] > values[None, :]).astype(int)
    np.fill_diagonal(wins, 0)
    return wins


def compute_stat_winrates(df: pd.DataFrame, stats: List[str]) -> pd.Series:
    rates = {}
    for stat in stats:
        values = df[stat].to_numpy()
        wins = win_matrix(values)
        rates[stat] = wins.sum() / (wins.size - len(df))
    return pd.Series(rates).sort_values(ascending=False)


def compute_card_strength(df: pd.DataFrame, stats: List[str]) -> pd.DataFrame:
    strengths = {}
    for stat in stats:
        values = df[stat].to_numpy()
        strengths[stat] = win_matrix(values).sum(axis=1)

    strength_df = pd.DataFrame(strengths)
    strength_df["total_wins"] = strength_df.sum(axis=1)
    strength_df["win_rate"] = strength_df["total_wins"] / ((len(df) - 1) * len(stats))
    strength_df["best_stat_wins"] = strength_df[stats].max(axis=1)
    strength_df["accession"] = df["assembly_accession"]
    strength_df["display"] = df.get("display_species", pd.Series(index=df.index)).fillna("")
    strength_df["species"] = df["species"].values
    strength_df["label"] = strength_df["display"].where(strength_df["display"].str.len() > 0, strength_df["species"])
    return strength_df.sort_values("total_wins", ascending=False)


def compute_coverage(df: pd.DataFrame, stats: List[str], threshold: float = 0.4) -> pd.Series:
    coverage = {}
    for i, row in df.iterrows():
        wins = 0
        for stat in stats:
            values = df[stat].to_numpy()
            stat_wins = win_matrix(values)[i].sum() / (len(df) - 1)
            if stat_wins >= threshold:
                wins += 1
        coverage[row["species"]] = wins
    return pd.Series(coverage).sort_values()


def compute_rarity(strength_df: pd.DataFrame) -> pd.DataFrame:
    z = (strength_df["total_wins"] - strength_df["total_wins"].mean()) / strength_df["total_wins"].std()
    strength_df = strength_df.copy()
    strength_df["rarity"] = pd.cut(
        z,
        bins=[-np.inf, -1, 1, np.inf],
        labels=["Common", "Rare", "Legendary"],
    )
    return strength_df


def ensure_out_dir(path: Path) -> None:
    path.mkdir(parents=True, exist_ok=True)


def plot_distributions(df: pd.DataFrame, stats: List[str], out_dir: Path) -> None:
    stats_no_date = [s for s in stats if s != "release_date_num"]

    plt.figure(figsize=(10, 6))
    df[stats_no_date].boxplot(rot=45)
    plt.tight_layout()
    plt.savefig(out_dir / "stat_distributions.png", dpi=200)
    plt.close()

    if "release_date_num" in stats:
        plt.figure(figsize=(5, 6))
        df[["release_date_num"]].boxplot(rot=45)
        plt.tight_layout()
        plt.savefig(out_dir / "release_date_distribution.png", dpi=200)
        plt.close()

    # Standardized view for cross-stat comparison
    standardized = (df[stats] - df[stats].mean()) / df[stats].std(ddof=0)
    plt.figure(figsize=(10, 6))
    standardized.boxplot(rot=45)
    plt.tight_layout()
    plt.savefig(out_dir / "stat_distributions_standardized.png", dpi=200)
    plt.close()


def plot_rank_heatmap(df: pd.DataFrame, stats: List[str], out_dir: Path) -> None:
    ranked = df[stats].rank()
    plt.figure(figsize=(10, 8))
    sns.heatmap(ranked, cmap="coolwarm", cbar=True)
    plt.tight_layout()
    plt.savefig(out_dir / "rank_heatmap.png", dpi=200)
    plt.close()


def plot_correlation(df: pd.DataFrame, stats: List[str], out_dir: Path) -> None:
    corr = df[stats].corr()
    plt.figure(figsize=(8, 6))
    sns.heatmap(corr, annot=True, fmt=".2f", cmap="vlag", center=0)
    plt.tight_layout()
    plt.savefig(out_dir / "stat_correlation.png", dpi=200)
    plt.close()


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Genome Clash balance diagnostics.")
    parser.add_argument("--input", default="public/data/genomes.json", help="Input JSON path.")
    parser.add_argument("--out-dir", default="data/balance", help="Output directory.")
    parser.add_argument("--coverage-threshold", type=float, default=0.4, help="Coverage threshold.")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    df = load_data(Path(args.input))
    if df.empty:
        print("No data found in input JSON.")
        return 1

    out_dir = Path(args.out_dir)
    ensure_out_dir(out_dir)

    stat_winrates = compute_stat_winrates(df, STATS)
    stat_winrates.to_csv(out_dir / "stat_winrates.csv", header=["winrate"])

    strength_df = compute_card_strength(df, STATS)
    strength_df.to_csv(out_dir / "card_strength.csv", index=False)

    coverage = compute_coverage(df, STATS, args.coverage_threshold)
    coverage.to_csv(out_dir / "coverage.csv", header=["strong_stats"])

    rarity_df = compute_rarity(strength_df)
    rarity_df[["label", "rarity", "total_wins"]].to_csv(out_dir / "rarity.csv", index=False)

    corr = df[STATS].corr()
    corr.to_csv(out_dir / "stat_correlation.csv")

    plot_distributions(df, STATS, out_dir)
    plot_rank_heatmap(df, STATS, out_dir)
    plot_correlation(df, STATS, out_dir)

    print(f"Wrote balance outputs to {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
