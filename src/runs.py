"""Run history: every benchmark (CLI or app) is saved under results/runs/<id>/
with its config, per-fold metrics, and summary, so past results can be
browsed and compared later."""
import json
from datetime import datetime

import pandas as pd

from .config import RESULTS

RUNS_DIR = RESULTS / "runs"
RUNS_DIR.mkdir(parents=True, exist_ok=True)


def summarise(folds: pd.DataFrame) -> pd.DataFrame:
    s = (folds.drop(columns=["seed", "fold"], errors="ignore")
         .groupby(["model", "strategy"]).agg(["mean", "std"]))
    s.columns = [f"{m}_{st}" for m, st in s.columns]
    return s.sort_values("pr_auc_mean", ascending=False).reset_index()


def save_run(dataset: str, config: dict, folds: pd.DataFrame,
             test: pd.DataFrame | None = None, source: str = "app") -> str:
    run_id = datetime.now().strftime("%Y%m%d-%H%M%S") + f"_{dataset}_{source}"
    d = RUNS_DIR / run_id
    d.mkdir(parents=True)
    meta = {"id": run_id, "dataset": dataset, "source": source,
            "created": datetime.now().isoformat(timespec="seconds"), **config}
    (d / "config.json").write_text(json.dumps(meta, indent=2))
    folds.to_csv(d / "folds.csv", index=False)
    summarise(folds).to_csv(d / "summary.csv", index=False)
    if test is not None:
        test.to_csv(d / "test.csv", index=False)
    return run_id


def list_runs() -> list[dict]:
    out = []
    for d in sorted(RUNS_DIR.iterdir(), reverse=True):
        cfg = d / "config.json"
        if cfg.exists():
            out.append(json.loads(cfg.read_text()))
    return out


def load_run(run_id: str) -> dict:
    d = RUNS_DIR / run_id
    res = {"config": json.loads((d / "config.json").read_text()),
           "folds": pd.read_csv(d / "folds.csv"),
           "summary": pd.read_csv(d / "summary.csv")}
    if (d / "test.csv").exists():
        res["test"] = pd.read_csv(d / "test.csv")
    return res
