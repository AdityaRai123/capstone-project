"""Project-wide paths and constants."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_RAW = ROOT / "data" / "raw"
DATA_PROCESSED = ROOT / "data" / "processed"
RESULTS = ROOT / "results"
FIGURES = RESULTS / "figures"
METRICS = RESULTS / "metrics"
MODELS_DIR = ROOT / "models"

for _d in (DATA_PROCESSED, FIGURES, METRICS, MODELS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

# Locked hold-out test set: never touched during model selection.
TEST_SIZE = 0.20
SPLIT_SEED = 42

# Cross-validation protocol on the training portion.
N_FOLDS = 5
CV_SEEDS = [42, 123, 456, 789, 1011]

DATASETS = ("telco", "bank")
