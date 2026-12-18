# Customer Churn Prediction on Structured Data

BITE498J Project-II, VIT Vellore (SCORE), Winter 2026–27.

This project asks three questions:

1. **Who is about to leave?** It gives each customer a churn risk score.
2. **Why are they at risk?** It explains each score with SHAP.
3. **Who should get the retention budget?** It targets customers with a cost-sensitive decision threshold.

## Datasets

The raw CSVs are not committed. Download them and put them in `data/raw/`:

| Dataset | File | Source |
|---|---|---|
| IBM Telco Customer Churn (primary) | `WA_Fn-UseC_-Telco-Customer-Churn.csv` | kaggle.com/datasets/blastchar/telco-customer-churn |
| Bank Customer Churn (secondary) | `Churn_Modelling.csv` | kaggle.com/datasets/barelydedicated/bank-customer-churn-modeling |

## Setup

```bash
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # Windows
```

## Run

```bash
python -m src.eda             # EDA figures -> results/figures
python -m src.run_benchmark   # model ladder x imbalance strategy -> results/metrics
python -m src.run_benchmark --datasets telco --models logreg xgb --n-seeds 1   # quick run
python -m src.explain --dataset telco --model xgb --strategy none            # SHAP figures
streamlit run app/app.py      # web app
```

### Web app (Churn Studio)

| Page | What it does |
|---|---|
| Results explorer | Browse past runs, saved in `results/runs/`, as mean ± std tables and charts; compare two runs; view EDA and SHAP figures |
| Run models | Pick models, imbalance strategies and seeds, then run CV live with a progress bar; each run is saved to history |
| Score a customer | Edit a customer's details to get a live risk score, a target / no-action decision and SHAP reasons |
| Retention planner | Set cost inputs to get a cost-vs-threshold curve, savings against fixed 0.5 / target everyone / do nothing, and a budgeted targeting list |

## Methodology

- **Locked hold-out test set:** a stratified 80/20 split. The test indices are saved in `data/processed/` and are never used to select a model.
- **Repeated stratified 5-fold CV** on the training 80%, over 5 seeds. Results are reported as mean ± std.
- **No leakage:** imputation, scaling, one-hot encoding, class weights and SMOTE are all fitted inside each training fold, through sklearn/imblearn pipelines.
- **Model ladder:** Logistic Regression → Decision Tree → Random Forest → XGBoost → LightGBM → CatBoost → soft Voting → Stacking (with a logistic-regression meta-learner).
- **Imbalance:** three strategies are compared: none, balanced class weights and SMOTE.
- **Metrics:** PR-AUC, ROC-AUC, F1, precision, recall, Brier score and ECE. Accuracy is never the headline metric.
- **Cost-sensitive threshold:** chosen on out-of-fold training probabilities to minimise the expected retention cost (`src/evaluate.py`: offer cost, churn loss, save rate).

## Layout

```
src/        config, data, preprocess, models, evaluate, run_benchmark, eda
results/    figures/ and metrics/ (these feed the report directly)
models/     fitted pipelines (.pkl, not committed)
notebooks/  app/  report/
```

## Reference

Roy, J., Singh, S. K., & Shaw, L. (2026). *Customer churn prediction on structured data using FT-Transformer and stacking ensembles* (arXiv:2606.07582) [Preprint]. https://doi.org/10.48550/arXiv.2606.07582
