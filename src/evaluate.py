"""Metrics, the repeated-CV runner, and the cost-sensitive threshold."""
import numpy as np
import pandas as pd
from sklearn.metrics import (average_precision_score, brier_score_loss,
                             f1_score, precision_score, recall_score,
                             roc_auc_score)
from sklearn.model_selection import StratifiedKFold
from sklearn.utils.class_weight import compute_sample_weight


def ece(y_true, prob, n_bins: int = 10) -> float:
    """Expected calibration error with equal-width bins."""
    y_true, prob = np.asarray(y_true), np.asarray(prob)
    bins = np.linspace(0, 1, n_bins + 1)
    ids = np.clip(np.digitize(prob, bins) - 1, 0, n_bins - 1)
    total = 0.0
    for b in range(n_bins):
        m = ids == b
        if m.any():
            total += m.mean() * abs(y_true[m].mean() - prob[m].mean())
    return float(total)


def metrics(y_true, prob, threshold: float = 0.5) -> dict:
    pred = (prob >= threshold).astype(int)
    return {
        "f1": f1_score(y_true, pred),
        "precision": precision_score(y_true, pred, zero_division=0),
        "recall": recall_score(y_true, pred),
        "roc_auc": roc_auc_score(y_true, prob),
        "pr_auc": average_precision_score(y_true, prob),
        "brier": brier_score_loss(y_true, prob),
        "ece": ece(y_true, prob),
    }


def fit_pipeline(pipe, X, y, strategy: str):
    if strategy == "weight":
        pipe.fit(X, y, clf__sample_weight=compute_sample_weight("balanced", y))
    else:
        pipe.fit(X, y)
    return pipe


def cross_validate(build_fn, X, y, strategy, seeds, n_folds=5, callback=None):
    """Repeated stratified k-fold. Returns (per-fold metrics DataFrame,
    out-of-fold probabilities averaged over seeds). `callback()` is called
    after every fold (used for progress bars)."""
    rows, oof = [], np.zeros((len(seeds), len(y)))
    for si, seed in enumerate(seeds):
        skf = StratifiedKFold(n_splits=n_folds, shuffle=True, random_state=seed)
        for fold, (tr, va) in enumerate(skf.split(X, y)):
            pipe = fit_pipeline(build_fn(seed), X.iloc[tr], y.iloc[tr], strategy)
            prob = pipe.predict_proba(X.iloc[va])[:, 1]
            oof[si, va] = prob
            rows.append({"seed": seed, "fold": fold, **metrics(y.iloc[va], prob)})
            if callback:
                callback()
    return pd.DataFrame(rows), oof.mean(axis=0)


# ---------------------------------------------------------------- cost model
# Illustrative defaults (currency units per customer); the app lets users
# change them. A retention offer costs OFFER_COST; a churner who leaves costs
# CHURN_LOSS (lost margin / CLV); an offer to a true churner succeeds with
# probability SAVE_RATE.
OFFER_COST = 100.0
CHURN_LOSS = 500.0
SAVE_RATE = 0.40


def expected_cost(y_true, prob, threshold, offer_cost=OFFER_COST,
                  churn_loss=CHURN_LOSS, save_rate=SAVE_RATE) -> float:
    y_true = np.asarray(y_true)
    target = prob >= threshold
    tp = np.sum(target & (y_true == 1))
    fp = np.sum(target & (y_true == 0))
    fn = np.sum(~target & (y_true == 1))
    cost = (tp * (offer_cost + (1 - save_rate) * churn_loss)
            + fp * offer_cost + fn * churn_loss)
    return float(cost / len(y_true))


def best_cost_threshold(y_true, prob, grid=None, **cost_kw):
    grid = np.linspace(0.05, 0.95, 91) if grid is None else grid
    costs = np.array([expected_cost(y_true, prob, t, **cost_kw) for t in grid])
    return float(grid[costs.argmin()]), grid, costs
