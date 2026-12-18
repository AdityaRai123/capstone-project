"""Benchmark the model ladder x imbalance strategies on both datasets.

Protocol
  1. Locked 80/20 stratified split (test set never used for selection).
  2. Repeated stratified 5-fold CV on the training 80% -> mean +/- std.
  3. Cost-optimal threshold chosen on out-of-fold training probabilities.
  4. Refit on the full training set, score once on the locked test set at
     both threshold 0.5 and the cost-optimal threshold.

Usage:  python -m src.run_benchmark [--datasets telco bank] [--models ...]
                                    [--strategies ...] [--n-seeds 5]
"""
import argparse
import time

import joblib
import numpy as np
import pandas as pd

from . import data, evaluate, models, runs
from .config import CV_SEEDS, METRICS, MODELS_DIR, N_FOLDS


def run(dataset, model_names, strategies, seeds):
    ds = data.load(dataset)
    X_tr, X_te, y_tr, y_te = data.train_test(ds)
    print(f"\n=== {dataset}: train {len(y_tr)} (churn {y_tr.mean():.3f}), "
          f"test {len(y_te)} (churn {y_te.mean():.3f})")

    fold_rows, test_rows, oof_probs, test_probs = [], [], {}, {}
    for name in model_names:
        for strat in strategies:
            t0 = time.time()
            build_fn = lambda s: models.build(name, strat, ds.num_cols,
                                              ds.cat_cols, seed=s)
            folds, oof = evaluate.cross_validate(build_fn, X_tr, y_tr, strat,
                                                 seeds, N_FOLDS)
            folds.insert(0, "strategy", strat)
            folds.insert(0, "model", name)
            fold_rows.append(folds)

            thr, _, _ = evaluate.best_cost_threshold(y_tr, oof)
            pipe = evaluate.fit_pipeline(build_fn(seeds[0]), X_tr, y_tr, strat)
            prob = pipe.predict_proba(X_te)[:, 1]
            key = f"{name}__{strat}"
            oof_probs[key], test_probs[key] = oof, prob
            joblib.dump(pipe, MODELS_DIR / f"{dataset}__{key}.pkl")

            for label, t in (("0.5", 0.5), ("cost", thr)):
                test_rows.append({
                    "model": name, "strategy": strat, "threshold_rule": label,
                    "threshold": t, **evaluate.metrics(y_te, prob, t),
                    "cost_per_customer": evaluate.expected_cost(y_te, prob, t),
                })
            print(f"  {name:9s} {strat:7s} CV PR-AUC "
                  f"{folds.pr_auc.mean():.3f}±{folds.pr_auc.std():.3f}  "
                  f"ROC-AUC {folds.roc_auc.mean():.3f}  "
                  f"F1 {folds.f1.mean():.3f}  thr* {thr:.2f}  "
                  f"({time.time() - t0:.0f}s)")

    folds = pd.concat(fold_rows, ignore_index=True)
    folds.to_csv(METRICS / f"{dataset}_cv_folds.csv", index=False)
    summary = (folds.drop(columns=["seed", "fold"])
               .groupby(["model", "strategy"]).agg(["mean", "std"]))
    summary.columns = [f"{m}_{s}" for m, s in summary.columns]
    summary.sort_values("pr_auc_mean", ascending=False).to_csv(
        METRICS / f"{dataset}_cv_summary.csv")
    pd.DataFrame(test_rows).to_csv(METRICS / f"{dataset}_test.csv", index=False)
    runs.save_run(dataset, {"models": list(model_names),
                            "strategies": list(strategies),
                            "seeds": list(seeds), "n_folds": N_FOLDS},
                  folds, pd.DataFrame(test_rows), source="cli")
    pd.DataFrame(oof_probs).assign(y=y_tr.values).to_csv(
        METRICS / f"{dataset}_oof_probs.csv", index=False)
    pd.DataFrame(test_probs).assign(y=y_te.values).to_csv(
        METRICS / f"{dataset}_test_probs.csv", index=False)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--datasets", nargs="+", default=["telco", "bank"])
    p.add_argument("--models", nargs="+", default=list(models.MODEL_NAMES))
    p.add_argument("--strategies", nargs="+", default=list(models.STRATEGIES))
    p.add_argument("--n-seeds", type=int, default=len(CV_SEEDS))
    a = p.parse_args()
    for d in a.datasets:
        run(d, a.models, a.strategies, CV_SEEDS[: a.n_seeds])


if __name__ == "__main__":
    main()
