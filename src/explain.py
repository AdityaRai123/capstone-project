"""SHAP explanations: global feature ranking + per-customer reasons.

Works on a fitted pipeline ("pre" -> [smote] -> "clf"). Tree models use
TreeExplainer; linear models use LinearExplainer.

Usage:  python -m src.explain --dataset telco --model xgb --strategy weight
"""
import argparse

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap

from . import data
from .config import FIGURES, METRICS, MODELS_DIR


def explainer_for(pipe, X_background):
    """Linear/Tree explainers where exact; model-agnostic permutation
    explainer (in transformed feature space) for voting/stacking."""
    clf = pipe.named_steps["clf"]
    pre = pipe.named_steps["pre"]
    Xb = pd.DataFrame(pre.transform(X_background),
                      columns=pre.get_feature_names_out())
    if hasattr(clf, "coef_"):
        return shap.LinearExplainer(clf, Xb)
    if hasattr(clf, "estimators_") and not hasattr(clf, "tree_") \
            and type(clf).__name__ in ("VotingClassifier", "StackingClassifier"):
        bg = shap.sample(Xb, 100, random_state=0)
        f = lambda a: clf.predict_proba(pd.DataFrame(a, columns=Xb.columns))[:, 1]
        return shap.PermutationExplainer(f, bg)
    return shap.TreeExplainer(clf)


def shap_values(pipe, X, X_background):
    pre = pipe.named_steps["pre"]
    Xt = pd.DataFrame(pre.transform(X), columns=pre.get_feature_names_out(),
                      index=X.index)
    exp = explainer_for(pipe, X_background)
    if isinstance(exp, shap.PermutationExplainer):
        sv = exp(Xt.values, max_evals=2 * Xt.shape[1] + 1, silent=True).values
    else:
        sv = exp.shap_values(Xt)
    if isinstance(sv, list):          # older API: one array per class
        sv = sv[1]
    sv = np.asarray(sv)
    if sv.ndim == 3:                  # (n, features, classes)
        sv = sv[:, :, 1]
    return sv, Xt


def group_to_original(sv, columns, num_cols, cat_cols):
    """Sum SHAP values of one-hot columns back to their source feature.
    Returns DataFrame (n_rows x original features)."""
    mapping = {}
    for c in columns:
        if c in num_cols:
            mapping[c] = c
            continue
        # longest categorical name that prefixes the one-hot column
        owners = [o for o in cat_cols if c.startswith(o + "_")]
        mapping[c] = max(owners, key=len) if owners else c
    df = pd.DataFrame(np.atleast_2d(sv), columns=columns)
    return df.T.groupby(mapping).sum().T


def top_reasons(sv_row, x_row, k=3):
    """Top-k features pushing this customer towards churn."""
    order = np.argsort(-sv_row)[:k]
    return [(x_row.index[i], float(x_row.iloc[i]), float(sv_row[i]))
            for i in order if sv_row[i] > 0]


def run(dataset, model, strategy):
    ds = data.load(dataset)
    X_tr, X_te, _, _ = data.train_test(ds)
    pipe = joblib.load(MODELS_DIR / f"{dataset}__{model}__{strategy}.pkl")
    bg = X_tr.sample(min(500, len(X_tr)), random_state=0)
    sv, Xt = shap_values(pipe, X_te, bg)

    tag = f"{dataset}_{model}_{strategy}"
    plt.figure()
    shap.summary_plot(sv, Xt, show=False, max_display=15)
    plt.tight_layout()
    plt.savefig(FIGURES / f"{tag}_shap_summary.png", dpi=150)
    plt.close()

    imp = (pd.Series(np.abs(sv).mean(0), index=Xt.columns)
           .sort_values(ascending=False).rename("mean_abs_shap"))
    imp.to_csv(METRICS / f"{tag}_shap_importance.csv")
    print(imp.head(10).to_string())


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--dataset", default="telco")
    p.add_argument("--model", default="xgb")
    p.add_argument("--strategy", default="weight")
    a = p.parse_args()
    run(a.dataset, a.model, a.strategy)
