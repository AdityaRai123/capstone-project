"""Dataset loading and the locked train/test split.

Only *stateless* cleaning happens here (type fixes, dropping identifiers).
Anything that learns from data (imputation, scaling, encoding) lives in
preprocess.py and is fitted inside each training fold.
"""
from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from .config import DATA_PROCESSED, DATA_RAW, SPLIT_SEED, TEST_SIZE


@dataclass
class Dataset:
    name: str
    X: pd.DataFrame
    y: pd.Series
    num_cols: list
    cat_cols: list


def load_telco() -> Dataset:
    df = pd.read_csv(DATA_RAW / "WA_Fn-UseC_-Telco-Customer-Churn.csv")
    df = df.drop(columns=["customerID"])
    # 11 blank strings where tenure == 0 -> NaN; imputed later inside the fold.
    df["TotalCharges"] = pd.to_numeric(df["TotalCharges"], errors="coerce")
    y = (df.pop("Churn") == "Yes").astype(int).rename("churn")
    num_cols = ["tenure", "MonthlyCharges", "TotalCharges"]
    # SeniorCitizen is 0/1 already; treat every remaining column as categorical.
    cat_cols = [c for c in df.columns if c not in num_cols]
    df["SeniorCitizen"] = df["SeniorCitizen"].map({0: "No", 1: "Yes"})
    return Dataset("telco", df, y, num_cols, cat_cols)


def load_bank() -> Dataset:
    df = pd.read_csv(DATA_RAW / "Churn_Modelling.csv")
    # Identifiers carry no signal and are a leakage risk.
    df = df.drop(columns=["RowNumber", "CustomerId", "Surname"])
    y = df.pop("Exited").astype(int).rename("churn")
    cat_cols = ["Geography", "Gender"]
    num_cols = [c for c in df.columns if c not in cat_cols]
    return Dataset("bank", df, y, num_cols, cat_cols)


LOADERS = {"telco": load_telco, "bank": load_bank}


def load(name: str) -> Dataset:
    return LOADERS[name]()


def train_test(ds: Dataset):
    """Stratified locked split. Test indices are persisted so every script
    (and the report) uses exactly the same hold-out customers."""
    idx_path = DATA_PROCESSED / f"{ds.name}_test_idx.npy"
    if idx_path.exists():
        test_idx = np.load(idx_path)
    else:
        _, test_idx = train_test_split(
            ds.X.index.values, test_size=TEST_SIZE, stratify=ds.y,
            random_state=SPLIT_SEED,
        )
        np.save(idx_path, test_idx)
    test_mask = ds.X.index.isin(test_idx)
    return (ds.X[~test_mask], ds.X[test_mask],
            ds.y[~test_mask], ds.y[test_mask])
