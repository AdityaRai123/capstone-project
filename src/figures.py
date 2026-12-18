"""Report figures built from saved benchmark outputs (no retraining).

Usage:  python -m src.figures
"""
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.calibration import calibration_curve

from . import evaluate
from .config import FIGURES, METRICS

LABEL = {"logreg": "Logistic Reg.", "tree": "Decision Tree",
         "rf": "Random Forest", "xgb": "XGBoost", "lgbm": "LightGBM",
         "catboost": "CatBoost", "voting": "Voting", "stacking": "Stacking"}
STRAT = {"none": "No correction", "weight": "Class weights", "smote": "SMOTE"}
COL = {"none": "#4C72B0", "weight": "#DD8452", "smote": "#55A868"}
plt.rcParams.update({"figure.dpi": 150, "axes.spines.top": False,
                     "axes.spines.right": False, "font.size": 10})


def model_comparison():
    fig, axes = plt.subplots(1, 2, figsize=(12, 4.6), sharex=False)
    for ax, ds in zip(axes, ["telco", "bank"]):
        s = pd.read_csv(METRICS / f"{ds}_cv_summary.csv")
        order = (s.groupby("model").pr_auc_mean.max().sort_values().index)
        y = np.arange(len(order))
        for i, st in enumerate(["none", "weight", "smote"]):
            d = s[s.strategy == st].set_index("model").loc[order]
            ax.barh(y + (i - 1) * 0.27, d.pr_auc_mean, 0.27,
                    xerr=d.pr_auc_std, color=COL[st], label=STRAT[st],
                    error_kw={"lw": 0.8})
        ax.set_yticks(y, [LABEL[m] for m in order])
        lo = s.pr_auc_mean.min() - 0.05
        ax.set_xlim(max(0, lo), s.pr_auc_mean.max() + 0.04)
        ax.set_xlabel("PR-AUC (5-fold × 5 seeds, mean ± std)")
        ax.set_title(f"{ds.capitalize()} — churn rate "
                     f"{'26.5%' if ds == 'telco' else '20.4%'}")
    fig.legend(*axes[0].get_legend_handles_labels(), loc="lower center", ncol=3, fontsize=9, frameon=False)
    fig.subplots_adjust(bottom=0.2)
    fig.tight_layout(rect=(0, 0.06, 1, 1))
    fig.savefig(FIGURES / "report_model_comparison.png")
    plt.close(fig)


def imbalance_tradeoff():
    """Imbalance strategies: ranking unchanged, recall up, calibration worse."""
    fig, axes = plt.subplots(1, 3, figsize=(12, 3.6))
    metrics = [("pr_auc", "PR-AUC (ranking)"), ("recall", "Recall @ 0.5"),
               ("ece", "ECE (lower = better calibrated)")]
    for ax, (m, title) in zip(axes, metrics):
        for k, ds in enumerate(["telco", "bank"]):
            s = pd.read_csv(METRICS / f"{ds}_cv_summary.csv")
            vals = s.groupby("strategy")[f"{m}_mean"].mean()
            x = np.arange(3) + (k - 0.5) * 0.38
            ax.bar(x, [vals[t] for t in STRAT], 0.38,
                   color=["#4C72B0", "#C44E52"][k], label=ds.capitalize())
        ax.set_xticks(range(3), list(STRAT.values()), fontsize=8)
        ax.set_title(title)
    axes[0].legend(fontsize=8, loc="lower left")
    fig.suptitle("Effect of imbalance handling (averaged over models)", y=1.02)
    fig.tight_layout()
    fig.savefig(FIGURES / "report_imbalance_tradeoff.png", bbox_inches="tight")
    plt.close(fig)


def reliability(model="xgb"):
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.4))
    for ax, ds in zip(axes, ["telco", "bank"]):
        t = pd.read_csv(METRICS / f"{ds}_test_probs.csv")
        ax.plot([0, 1], [0, 1], "k--", lw=0.8, label="perfect")
        for st in STRAT:
            p = t[f"{model}__{st}"]
            fx, fy = calibration_curve(t.y, p, n_bins=10, strategy="quantile")
            ax.plot(fy, fx, "o-", ms=3, color=COL[st],
                    label=f"{STRAT[st]} (ECE {evaluate.ece(t.y, p):.3f})")
        ax.set_xlabel("predicted churn probability")
        ax.set_ylabel("observed churn rate")
        ax.set_title(f"{ds.capitalize()} — {LABEL[model]}, locked test set")
        ax.legend(fontsize=8, loc="upper left")
    fig.tight_layout()
    fig.savefig(FIGURES / f"report_reliability_{model}.png")
    plt.close(fig)


def cost_curves(model="xgb"):
    fig, axes = plt.subplots(1, 2, figsize=(10, 4.2))
    for ax, ds in zip(axes, ["telco", "bank"]):
        oof = pd.read_csv(METRICS / f"{ds}_oof_probs.csv")
        t = pd.read_csv(METRICS / f"{ds}_test_probs.csv")
        for st in STRAT:
            k = f"{model}__{st}"
            thr, grid, _ = evaluate.best_cost_threshold(oof.y, oof[k].values)
            c = [evaluate.expected_cost(t.y, t[k].values, g) for g in grid]
            ax.plot(grid, c, color=COL[st], label=f"{STRAT[st]} (τ*={thr:.2f})")
            ax.axvline(thr, color=COL[st], ls=":", lw=1)
        ax.axvline(0.5, color="grey", lw=0.8)
        none_cost = evaluate.expected_cost(t.y, t[f"{model}__none"].values, 2)
        ax.axhline(none_cost, color="grey", ls="--", lw=0.8)
        ax.text(0.06, none_cost, " no retention programme", va="bottom",
                fontsize=8, color="grey")
        ax.set_xlabel("decision threshold τ")
        ax.set_ylabel("expected cost per customer")
        ax.set_title(f"{ds.capitalize()} — {LABEL[model]} (test set)")
        ax.legend(fontsize=8, loc="upper right")
    fig.suptitle(f"Cost-sensitive threshold: offer {evaluate.OFFER_COST:.0f}, "
                 f"churn loss {evaluate.CHURN_LOSS:.0f}, "
                 f"save rate {evaluate.SAVE_RATE:.0%}  (τ* chosen on OOF "
                 "training predictions)", fontsize=10)
    fig.tight_layout()
    fig.savefig(FIGURES / f"report_cost_curves_{model}.png")
    plt.close(fig)


def lr_ablation():
    p = METRICS / "bank_logreg_feature_ablation.csv"
    if not p.exists():
        return
    d = pd.read_csv(p)
    lab = ["raw features", "+ NumOfProducts\nas category", "+ Age²", "both"]
    val = d["PR-AUC"].str.split("±").str[0].astype(float)
    s = pd.read_csv(METRICS / "bank_cv_summary.csv")
    xgb = s[(s.model == "xgb") & (s.strategy == "none")].pr_auc_mean.iloc[0]
    fig, ax = plt.subplots(figsize=(6.5, 3.6))
    ax.bar(lab, val, color="#4C72B0")
    ax.axhline(xgb, color="#C44E52", ls="--")
    ax.text(3.4, xgb, f"XGBoost {xgb:.3f}", ha="right", va="bottom",
            color="#C44E52", fontsize=9)
    for i, v in enumerate(val):
        ax.text(i, v + 0.005, f"{v:.3f}", ha="center", fontsize=9)
    ax.set_ylim(0.4, 0.75)
    ax.set_ylabel("PR-AUC (CV)")
    ax.set_title("Bank: Logistic Regression gap is non-linearity, not model family",
                 fontsize=10)
    fig.tight_layout()
    fig.savefig(FIGURES / "report_bank_logreg_ablation.png")
    plt.close(fig)


if __name__ == "__main__":
    model_comparison()
    imbalance_tradeoff()
    reliability("xgb")
    cost_curves("xgb")
    lr_ablation()
    print("figures written to", FIGURES)
