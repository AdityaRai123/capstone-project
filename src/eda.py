"""Exploratory data analysis figures + summary tables for both datasets.

Usage:  python -m src.eda
"""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

from . import data
from .config import FIGURES, METRICS

sns.set_theme(style="whitegrid")


def churn_rate_by(ds, col, ax):
    df = ds.X.assign(churn=ds.y)
    if col in ds.num_cols and df[col].nunique() > 12:
        df[col] = pd.qcut(df[col], 5, duplicates="drop").astype(str)
    rates = df.groupby(col, observed=True)["churn"].mean().sort_values()
    rates.plot.barh(ax=ax, color="#4C72B0")
    ax.axvline(ds.y.mean(), color="#C44E52", ls="--", lw=1)
    ax.set_title(col, fontsize=10)
    ax.set_xlabel("churn rate")
    ax.set_ylabel("")


def run(name):
    ds = data.load(name)
    df = ds.X.assign(churn=ds.y)

    overview = pd.DataFrame({
        "dtype": ds.X.dtypes.astype(str),
        "missing": ds.X.isna().sum(),
        "unique": ds.X.nunique(),
        "role": ["numeric" if c in ds.num_cols else "categorical"
                 for c in ds.X.columns],
    })
    overview.to_csv(METRICS / f"{name}_eda_overview.csv")

    # Numeric distributions split by churn.
    n = len(ds.num_cols)
    fig, axes = plt.subplots(1, n, figsize=(4 * n, 3.2))
    for ax, col in zip(axes if n > 1 else [axes], ds.num_cols):
        sns.kdeplot(data=df, x=col, hue="churn", common_norm=False,
                    fill=True, ax=ax)
        ax.set_title(col, fontsize=10)
    fig.suptitle(f"{name}: numeric features by churn")
    fig.tight_layout()
    fig.savefig(FIGURES / f"{name}_eda_numeric.png", dpi=150)
    plt.close(fig)

    # Churn rate by each feature (dashed line = overall rate).
    cols = ds.cat_cols + ds.num_cols
    ncol = 4
    nrow = -(-len(cols) // ncol)
    fig, axes = plt.subplots(nrow, ncol, figsize=(16, 2.8 * nrow))
    for ax, col in zip(axes.flat, cols):
        churn_rate_by(ds, col, ax)
    for ax in list(axes.flat)[len(cols):]:
        ax.axis("off")
    fig.suptitle(f"{name}: churn rate by feature "
                 f"(overall {ds.y.mean():.1%})")
    fig.tight_layout()
    fig.savefig(FIGURES / f"{name}_eda_churn_rate.png", dpi=150)
    plt.close(fig)

    # Numeric correlations.
    fig, ax = plt.subplots(figsize=(1.2 * n + 3, 1.0 * n + 2))
    sns.heatmap(df[ds.num_cols + ["churn"]].corr(), annot=True, fmt=".2f",
                cmap="vlag", center=0, ax=ax)
    ax.set_title(f"{name}: correlation")
    fig.tight_layout()
    fig.savefig(FIGURES / f"{name}_eda_corr.png", dpi=150)
    plt.close(fig)

    print(f"{name}: {len(df)} rows, churn {ds.y.mean():.3f}, "
          f"missing {int(ds.X.isna().sum().sum())}")


if __name__ == "__main__":
    for d in data.LOADERS:
        run(d)
