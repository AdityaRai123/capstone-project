"""Model ladder (simple -> complex) and imbalance strategies.

Imbalance strategies, compared explicitly rather than assumed:
  * "none"   - plain fit
  * "weight" - balanced sample weights, computed from the training fold labels
  * "smote"  - SMOTE oversampling applied after preprocessing, inside the fold
"""
from catboost import CatBoostClassifier
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from lightgbm import LGBMClassifier
from sklearn.ensemble import (RandomForestClassifier, StackingClassifier,
                              VotingClassifier)
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeClassifier
from xgboost import XGBClassifier

from .preprocess import make_preprocessor

N_JOBS = 4  # conservative: 16 GB RAM

STRATEGIES = ("none", "weight", "smote")


def _base(name: str, seed: int):
    if name == "logreg":
        return LogisticRegression(max_iter=2000, C=1.0)
    if name == "tree":
        return DecisionTreeClassifier(max_depth=6, min_samples_leaf=20,
                                      random_state=seed)
    if name == "rf":
        return RandomForestClassifier(n_estimators=300, max_depth=12,
                                      min_samples_leaf=5, n_jobs=N_JOBS,
                                      random_state=seed)
    if name == "xgb":
        return XGBClassifier(n_estimators=300, max_depth=4, learning_rate=0.05,
                             subsample=0.8, colsample_bytree=0.8,
                             eval_metric="logloss", n_jobs=N_JOBS,
                             random_state=seed)
    if name == "lgbm":
        return LGBMClassifier(n_estimators=300, num_leaves=15,
                              learning_rate=0.05, subsample=0.8,
                              subsample_freq=1, colsample_bytree=0.8,
                              n_jobs=N_JOBS, random_state=seed, verbose=-1)
    if name == "catboost":
        return CatBoostClassifier(iterations=500, depth=6, learning_rate=0.05,
                                  thread_count=N_JOBS, random_seed=seed,
                                  verbose=0, allow_writing_files=False)
    if name == "voting":
        members = ["logreg", "rf", "xgb", "lgbm", "catboost"]
        return VotingClassifier([(m, _base(m, seed)) for m in members],
                                voting="soft")
    if name == "stacking":
        members = ["rf", "xgb", "lgbm", "catboost"]
        return StackingClassifier(
            [(m, _base(m, seed)) for m in members],
            final_estimator=LogisticRegression(max_iter=2000),
            cv=5, stack_method="predict_proba", n_jobs=1,
        )
    raise ValueError(f"unknown model {name}")


MODEL_NAMES = ("logreg", "tree", "rf", "xgb", "lgbm", "catboost",
               "voting", "stacking")


def build(name: str, strategy: str, num_cols, cat_cols, seed: int = 42):
    """Return an unfitted pipeline. For strategy == 'weight', call
    fit(X, y, clf__sample_weight=w) — see evaluate.fit_pipeline."""
    pre = make_preprocessor(num_cols, cat_cols)
    clf = _base(name, seed)
    if strategy == "smote":
        return ImbPipeline([("pre", pre),
                            ("smote", SMOTE(random_state=seed)),
                            ("clf", clf)])
    if strategy in ("none", "weight"):
        return Pipeline([("pre", pre), ("clf", clf)])
    raise ValueError(f"unknown strategy {strategy}")
