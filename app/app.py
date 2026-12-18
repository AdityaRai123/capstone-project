"""Churn Studio — Streamlit front-end.

Run:  .venv/Scripts/streamlit run app/app.py
"""
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import altair as alt
import joblib
import numpy as np
import pandas as pd
import streamlit as st

from src import data, evaluate, explain, models, runs
from src.config import CV_SEEDS, FIGURES, METRICS, MODELS_DIR, N_FOLDS

st.set_page_config(page_title="Churn Studio", page_icon="📉", layout="wide")

MODEL_LABELS = {
    "logreg": "Logistic Regression", "tree": "Decision Tree",
    "rf": "Random Forest", "xgb": "XGBoost", "lgbm": "LightGBM",
    "catboost": "CatBoost", "voting": "Voting ensemble",
    "stacking": "Stacking ensemble",
}
STRAT_LABELS = {"none": "No correction", "weight": "Class weights",
                "smote": "SMOTE"}
HEADLINE = ["pr_auc", "roc_auc", "f1", "recall", "precision", "brier", "ece"]


# ---------------------------------------------------------------- helpers
@st.cache_data
def load_split(name):
    ds = data.load(name)
    X_tr, X_te, y_tr, y_te = data.train_test(ds)
    return ds, X_tr, X_te, y_tr, y_te


@st.cache_resource
def load_model(path: str):
    return joblib.load(path)


def saved_models(dataset):
    out = {}
    for p in sorted(MODELS_DIR.glob(f"{dataset}__*.pkl")):
        _, m, s = p.stem.split("__")
        out[f"{MODEL_LABELS.get(m, m)} · {STRAT_LABELS.get(s, s)}"] = (m, s, p)
    return out


def import_cli_results(dataset):
    """Expose the results/metrics benchmark files as a history entry."""
    folds_p = METRICS / f"{dataset}_cv_folds.csv"
    if not folds_p.exists():
        return
    stamp = time.strftime("%Y%m%d-%H%M%S",
                          time.localtime(folds_p.stat().st_mtime))
    if any(r["id"].startswith(stamp) for r in runs.list_runs()):
        return
    folds = pd.read_csv(folds_p)
    test_p = METRICS / f"{dataset}_test.csv"
    test = pd.read_csv(test_p) if test_p.exists() else None
    rid = runs.save_run(dataset, {
        "models": sorted(folds.model.unique()),
        "strategies": sorted(folds.strategy.unique()),
        "seeds": sorted(int(s) for s in folds.seed.unique()),
        "n_folds": int(folds.fold.nunique())}, folds, test, source="cli")
    # Rename so the id carries the benchmark's own timestamp (dedup key).
    (runs.RUNS_DIR / rid).rename(runs.RUNS_DIR / f"{stamp}_{dataset}_cli")
    cfg = runs.RUNS_DIR / f"{stamp}_{dataset}_cli" / "config.json"
    cfg.write_text(cfg.read_text().replace(rid, f"{stamp}_{dataset}_cli"))


def fmt_summary(summary):
    df = summary.copy()
    out = pd.DataFrame({
        "Model": df.model.map(lambda m: MODEL_LABELS.get(m, m)),
        "Imbalance": df.strategy.map(lambda s: STRAT_LABELS.get(s, s)),
    })
    for m in HEADLINE:
        if f"{m}_mean" in df:
            out[m.upper().replace("_", "-")] = [
                f"{a:.3f} ± {b:.3f}" for a, b in
                zip(df[f"{m}_mean"], df[f"{m}_std"].fillna(0))]
    return out


def score_chart(summary, metric="pr_auc"):
    df = summary.assign(
        Model=summary.model.map(lambda m: MODEL_LABELS.get(m, m)),
        Imbalance=summary.strategy.map(lambda s: STRAT_LABELS.get(s, s)),
        lo=summary[f"{metric}_mean"] - summary[f"{metric}_std"].fillna(0),
        hi=summary[f"{metric}_mean"] + summary[f"{metric}_std"].fillna(0),
    )
    order = (df.groupby("Model")[f"{metric}_mean"].max()
             .sort_values(ascending=False).index.tolist())
    base = alt.Chart(df).encode(
        y=alt.Y("Model:N", sort=order, title=None),
        yOffset="Imbalance:N", color=alt.Color("Imbalance:N"))
    lo_x = max(0.0, float(df.lo.min()) - 0.02)
    bars = base.mark_bar().encode(
        x=alt.X(f"{metric}_mean:Q", title=metric.upper().replace("_", "-"),
                scale=alt.Scale(domain=[lo_x, min(1.0, float(df.hi.max()) + 0.01)],
                                clamp=True)),
        tooltip=["Model", "Imbalance",
                 alt.Tooltip(f"{metric}_mean:Q", format=".4f", title="mean"),
                 alt.Tooltip(f"{metric}_std:Q", format=".4f", title="std")])
    errs = base.mark_rule(color="black").encode(x="lo:Q", x2="hi:Q")
    return (bars + errs).properties(height=alt.Step(12))


# ---------------------------------------------------------------- sidebar
st.sidebar.title("📉 Churn Studio")
dataset = st.sidebar.selectbox(
    "Dataset", list(data.LOADERS),
    format_func={"telco": "IBM Telco (telecom)",
                 "bank": "Bank customers"}.get)
page = st.sidebar.radio("Page", ["Results explorer", "Run models",
                                 "Score a customer", "Retention planner"])
ds, X_tr, X_te, y_tr, y_te = load_split(dataset)
st.sidebar.caption(f"{len(ds.y):,} customers · churn rate {ds.y.mean():.1%}  \n"
                   f"train {len(y_tr):,} · locked test {len(y_te):,}")


# ======================================================= Results explorer
if page == "Results explorer":
    import_cli_results(dataset)
    st.title("Results explorer")
    history = [r for r in runs.list_runs() if r["dataset"] == dataset]
    tab_runs, tab_cmp, tab_fig = st.tabs(["Past runs", "Compare runs",
                                          "Figures"])
    with tab_runs:
        if not history:
            st.info("No runs yet for this dataset — use **Run models** or "
                    "`python -m src.run_benchmark`.")
        else:
            labels = {r["id"]: f"{r['created']} · {r['source']} · "
                               f"{len(r['models'])} models × "
                               f"{len(r['strategies'])} strategies × "
                               f"{len(r['seeds'])} seeds" for r in history}
            rid = st.selectbox("Run", list(labels), format_func=labels.get)
            run = runs.load_run(rid)
            metric = st.radio("Chart metric", HEADLINE[:4], horizontal=True,
                              format_func=lambda m: m.upper().replace("_", "-"))
            c1, c2 = st.columns([3, 2])
            with c1:
                st.subheader("Cross-validation (training 80%)")
                st.caption(f"{run['config']['n_folds']}-fold × "
                           f"{len(run['config']['seeds'])} seeds, mean ± std, "
                           "threshold 0.5. Sorted by PR-AUC.")
                st.dataframe(fmt_summary(run["summary"]), hide_index=True,
                             width="stretch")
            with c2:
                st.altair_chart(score_chart(run["summary"], metric),
                                width="stretch")
            if "test" in run:
                st.subheader("Locked test set (20%)")
                st.caption("Scored once after refitting on the full training "
                           "set. 'cost' = threshold chosen on out-of-fold "
                           "training predictions to minimise retention cost.")
                t = run["test"].copy()
                t["model"] = t.model.map(lambda m: MODEL_LABELS.get(m, m))
                t["strategy"] = t.strategy.map(lambda s: STRAT_LABELS.get(s, s))
                st.dataframe(t.round(4), hide_index=True,
                             width="stretch")
            with st.expander("Per-fold raw metrics"):
                st.dataframe(run["folds"].round(4), hide_index=True)
            st.download_button("Download summary CSV",
                               run["summary"].to_csv(index=False),
                               file_name=f"{rid}_summary.csv")

    with tab_cmp:
        if len(history) < 2:
            st.info("Need at least two runs to compare.")
        else:
            ids = [r["id"] for r in history]
            a, b = st.columns(2)
            ra = a.selectbox("Run A", ids, index=0)
            rb = b.selectbox("Run B", ids, index=1)
            sa = runs.load_run(ra)["summary"]
            sb = runs.load_run(rb)["summary"]
            m = sa.merge(sb, on=["model", "strategy"], suffixes=("_A", "_B"))
            if m.empty:
                st.warning("These runs share no model/strategy combinations.")
            else:
                cmp = pd.DataFrame({
                    "Model": m.model.map(lambda x: MODEL_LABELS.get(x, x)),
                    "Imbalance": m.strategy.map(lambda x: STRAT_LABELS.get(x, x)),
                })
                for k in ("pr_auc", "roc_auc", "f1"):
                    cmp[f"{k} A"] = m[f"{k}_mean_A"].round(4)
                    cmp[f"{k} B"] = m[f"{k}_mean_B"].round(4)
                    cmp[f"Δ {k}"] = (m[f"{k}_mean_B"] - m[f"{k}_mean_A"]).round(4)
                st.dataframe(cmp, hide_index=True, width="stretch")

    with tab_fig:
        figs = sorted(FIGURES.glob(f"{dataset}_*.png"))
        if not figs:
            st.info("No figures yet — run `python -m src.eda`.")
        for f in figs:
            st.markdown(f"**{f.stem.replace(dataset + '_', '')}**")
            st.image(str(f), width="stretch")


# ============================================================ Run models
elif page == "Run models":
    st.title("Run models")
    st.caption("Repeated stratified k-fold on the training 80%. All "
               "preprocessing is fitted inside each fold. Results are saved "
               "to the run history.")
    c1, c2, c3 = st.columns([3, 2, 1])
    chosen = c1.multiselect("Models", list(models.MODEL_NAMES),
                            default=["logreg", "rf", "xgb"],
                            format_func=MODEL_LABELS.get)
    strategies = c2.multiselect("Imbalance handling", list(models.STRATEGIES),
                                default=["weight"],
                                format_func=STRAT_LABELS.get)
    n_seeds = c3.number_input("Seeds", 1, len(CV_SEEDS), 1)
    also_test = st.checkbox("Also refit on full training set, score the "
                            "locked test set and save the model", value=True)
    if "stacking" in chosen:
        st.warning("Stacking trains 4 models × 5 inner folds per fit — "
                   "expect about a minute per seed.")

    if st.button("▶ Run", type="primary", disabled=not (chosen and strategies)):
        seeds = CV_SEEDS[:n_seeds]
        total = len(chosen) * len(strategies) * N_FOLDS * len(seeds)
        bar = st.progress(0.0, text="Starting…")
        live = st.empty()
        done = {"n": 0}
        fold_frames, test_rows, rows_live = [], [], []
        t_start = time.time()

        for name in chosen:
            for strat in strategies:
                label = f"{MODEL_LABELS[name]} · {STRAT_LABELS[strat]}"

                def tick(label=label):
                    done["n"] += 1
                    bar.progress(done["n"] / total,
                                 text=f"{label} — fold {done['n']}/{total}")

                build_fn = (lambda s, name=name, strat=strat: models.build(
                    name, strat, ds.num_cols, ds.cat_cols, seed=s))
                t0 = time.time()
                folds, oof = evaluate.cross_validate(
                    build_fn, X_tr, y_tr, strat, seeds, N_FOLDS, callback=tick)
                folds.insert(0, "strategy", strat)
                folds.insert(0, "model", name)
                fold_frames.append(folds)

                row = {"Model": MODEL_LABELS[name],
                       "Imbalance": STRAT_LABELS[strat],
                       "PR-AUC": folds.pr_auc.mean(),
                       "ROC-AUC": folds.roc_auc.mean(),
                       "F1": folds.f1.mean(), "Recall": folds.recall.mean()}

                if also_test:
                    thr, _, _ = evaluate.best_cost_threshold(y_tr, oof)
                    pipe = evaluate.fit_pipeline(build_fn(seeds[0]), X_tr,
                                                 y_tr, strat)
                    joblib.dump(pipe, MODELS_DIR / f"{dataset}__{name}__{strat}.pkl")
                    prob = pipe.predict_proba(X_te)[:, 1]
                    for rule, t in (("0.5", 0.5), ("cost", thr)):
                        test_rows.append({
                            "model": name, "strategy": strat,
                            "threshold_rule": rule, "threshold": t,
                            **evaluate.metrics(y_te, prob, t),
                            "cost_per_customer":
                                evaluate.expected_cost(y_te, prob, t)})
                    row["Test PR-AUC"] = evaluate.metrics(y_te, prob)["pr_auc"]
                row["Time (s)"] = round(time.time() - t0, 1)
                rows_live.append(row)
                live.dataframe(pd.DataFrame(rows_live).round(4),
                               hide_index=True, width="stretch")

        bar.progress(1.0, text=f"Done in {time.time() - t_start:.0f}s")
        all_folds = pd.concat(fold_frames, ignore_index=True)
        rid = runs.save_run(dataset, {"models": chosen,
                                      "strategies": strategies,
                                      "seeds": seeds, "n_folds": N_FOLDS},
                            all_folds,
                            pd.DataFrame(test_rows) if test_rows else None)
        load_model.clear()
        st.success(f"Saved as run `{rid}` — see **Results explorer**.")
        st.altair_chart(score_chart(runs.summarise(all_folds)),
                        width="stretch")


# ======================================================= Score a customer
elif page == "Score a customer":
    st.title("Score a customer")
    avail = saved_models(dataset)
    if not avail:
        st.info("No trained models for this dataset yet — use **Run models**.")
        st.stop()
    default = next((i for i, k in enumerate(avail)
                    if k.startswith("XGBoost · No correction")), 0)
    key = st.selectbox("Model", list(avail), index=default)
    m_name, m_strat, m_path = avail[key]
    pipe = load_model(str(m_path))

    c_pick, c_btn = st.columns([4, 1])
    if "cust_idx" not in st.session_state or \
            st.session_state.get("cust_ds") != dataset:
        st.session_state.cust_idx = int(X_te.index[0])
        st.session_state.cust_ds = dataset
    if c_btn.button("🎲 Random customer"):
        st.session_state.cust_idx = int(np.random.choice(X_te.index))
    idx = c_pick.selectbox("Start from test-set customer",
                           list(X_te.index),
                           index=list(X_te.index).index(st.session_state.cust_idx),
                           format_func=lambda i: f"#{i} (actually "
                           f"{'churned' if y_te[i] else 'stayed'})")
    st.session_state.cust_idx = idx
    base = X_te.loc[idx]

    st.subheader("Customer profile")
    st.caption("Edit any field — the score updates live.")
    vals, cols = {}, st.columns(4)
    for i, col in enumerate(ds.X.columns):
        w = cols[i % 4]
        if col in ds.cat_cols:
            opts = sorted(ds.X[col].dropna().unique().tolist(), key=str)
            vals[col] = w.selectbox(col, opts, index=opts.index(base[col]),
                                    key=f"{dataset}_{idx}_{col}")
        else:
            v = base[col]
            v = float(ds.X[col].median()) if pd.isna(v) else float(v)
            is_int = pd.api.types.is_integer_dtype(ds.X[col])
            vals[col] = w.number_input(
                col, value=int(v) if is_int else v,
                step=1 if is_int else 1.0, key=f"{dataset}_{idx}_{col}")
    row = pd.DataFrame([vals], columns=ds.X.columns).astype(ds.X.dtypes)
    prob = float(pipe.predict_proba(row)[0, 1])

    st.divider()
    cA, cB, cC = st.columns(3)
    with cA.container(border=True):
        st.subheader("Cost settings")
        offer = st.number_input("Retention offer cost", 0.0, 10000.0,
                                evaluate.OFFER_COST, 10.0)
        loss = st.number_input("Loss if customer churns", 0.0, 100000.0,
                               evaluate.CHURN_LOSS, 50.0)
        save = st.slider("Offer success rate", 0.0, 1.0,
                         evaluate.SAVE_RATE, 0.05)
    # Threshold from out-of-fold training probabilities when available.
    oof_p = METRICS / f"{dataset}_oof_probs.csv"
    col_key = f"{m_name}__{m_strat}"
    thr, thr_src = None, ""
    if oof_p.exists():
        oof = pd.read_csv(oof_p)
        if col_key in oof:
            thr, _, _ = evaluate.best_cost_threshold(
                oof.y, oof[col_key].values, offer_cost=offer,
                churn_loss=loss, save_rate=save)
            thr_src = "cost-optimal on out-of-fold training predictions"
    if thr is None:
        p_tr = pipe.predict_proba(X_tr)[:, 1]
        thr, _, _ = evaluate.best_cost_threshold(
            y_tr, p_tr, offer_cost=offer, churn_loss=loss, save_rate=save)
        thr_src = "cost-optimal on training predictions (no OOF available)"
    ev = prob * save * loss - offer
    with cB.container(border=True):
        st.subheader("Churn risk")
        st.metric("Probability of churn", f"{prob:.1%}")
        st.progress(prob)
        st.caption(f"Base rate in data: {ds.y.mean():.1%}")
    with cC.container(border=True):
        st.subheader("Decision")
        if prob >= thr:
            st.error(f"🎯 **Target with retention offer**  \n"
                     f"risk {prob:.2f} ≥ threshold {thr:.2f}")
        else:
            st.success(f"✅ **No action**  \nrisk {prob:.2f} < threshold {thr:.2f}")
        st.metric("Expected value of an offer", f"{ev:,.0f}",
                  help="p × success rate × loss − offer cost. Only meaningful "
                       "if probabilities are calibrated: class weights and "
                       "SMOTE inflate them, so trust the threshold decision, "
                       "which is learned on that model's own outputs.")
        if m_strat != "none":
            st.caption("⚠️ This model was trained with "
                       f"{STRAT_LABELS[m_strat].lower()}, so its probabilities "
                       "are inflated — the expected value overstates risk.")
        st.caption(f"Threshold: {thr_src}.")

    st.subheader("Why? — SHAP explanation")
    with st.spinner("Explaining…"):
        bg = X_tr.sample(200, random_state=0)
        sv, Xt = explain.shap_values(pipe, row, bg)
        g = explain.group_to_original(sv, Xt.columns, ds.num_cols,
                                      ds.cat_cols).iloc[0]
    contrib = pd.DataFrame({
        "feature": g.index,
        "value": [str(vals[f]) if f in vals else "" for f in g.index],
        "shap": g.values})
    contrib["label"] = contrib.feature + " = " + contrib.value
    contrib["direction"] = np.where(contrib.shap > 0, "raises churn risk",
                                    "lowers churn risk")
    top = contrib.reindex(contrib.shap.abs().sort_values(ascending=False)
                          .index).head(10)
    chart = alt.Chart(top).mark_bar().encode(
        x=alt.X("shap:Q", title="contribution (log-odds / probability units)"),
        y=alt.Y("label:N", sort=alt.EncodingSortField("shap", op="sum",
                                                      order="descending"),
                title=None),
        color=alt.Color("direction:N", scale=alt.Scale(
            domain=["raises churn risk", "lowers churn risk"],
            range=["#d62728", "#2ca02c"])),
        tooltip=["label", alt.Tooltip("shap:Q", format=".3f")])
    st.altair_chart(chart, width="stretch")
    ups = top[top.shap > 0].head(3)
    if len(ups):
        st.markdown("**Top reasons this customer may leave:** " +
                    "; ".join(f"`{r.label}`" for r in ups.itertuples()))


# ====================================================== Retention planner
elif page == "Retention planner":
    st.title("Retention planner")
    st.caption("Who should get the retention budget? Thresholds are chosen on "
               "out-of-fold *training* predictions, then applied to the locked "
               "test set — the numbers below are honest hold-out estimates.")
    oof_p, test_p = (METRICS / f"{dataset}_oof_probs.csv",
                     METRICS / f"{dataset}_test_probs.csv")
    if not (oof_p.exists() and test_p.exists()):
        st.info("Run the full benchmark first: `python -m src.run_benchmark`.")
        st.stop()
    oof, tst = pd.read_csv(oof_p), pd.read_csv(test_p)
    keys = [c for c in tst.columns if c != "y"]
    fmt = lambda k: (f"{MODEL_LABELS.get(k.split('__')[0])} · "
                     f"{STRAT_LABELS.get(k.split('__')[1])}")
    c1, c2, c3, c4 = st.columns(4)
    key = c1.selectbox("Model", keys, format_func=fmt,
                       index=keys.index("xgb__none") if "xgb__none" in keys else 0)
    offer = c2.number_input("Offer cost", 0.0, 10000.0, evaluate.OFFER_COST, 10.0)
    loss = c3.number_input("Loss per churner", 0.0, 100000.0,
                           evaluate.CHURN_LOSS, 50.0)
    save = c4.slider("Offer success rate", 0.0, 1.0, evaluate.SAVE_RATE, 0.05)
    kw = dict(offer_cost=offer, churn_loss=loss, save_rate=save)

    thr, grid, _ = evaluate.best_cost_threshold(oof.y, oof[key].values, **kw)
    y, p = tst.y.values, tst[key].values
    test_costs = np.array([evaluate.expected_cost(y, p, t, **kw) for t in grid])
    c_model = evaluate.expected_cost(y, p, thr, **kw)
    c_half = evaluate.expected_cost(y, p, 0.5, **kw)
    c_none = evaluate.expected_cost(y, p, 1.01, **kw)
    c_all = evaluate.expected_cost(y, p, -0.01, **kw)
    per = 1000

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Chosen threshold", f"{thr:.2f}")
    k2.metric(f"Cost per {per} customers", f"{c_model * per:,.0f}",
              f"{(c_model - c_none) * per:,.0f} vs. do nothing",
              delta_color="inverse")
    k3.metric("vs. fixed 0.5 threshold", f"{c_half * per:,.0f}",
              f"{(c_model - c_half) * per:,.0f}", delta_color="inverse")
    k4.metric("vs. target everyone", f"{c_all * per:,.0f}",
              f"{(c_model - c_all) * per:,.0f}", delta_color="inverse")

    curve = pd.DataFrame({"threshold": grid, "cost": test_costs * per})
    line = alt.Chart(curve).mark_line().encode(
        x="threshold:Q", y=alt.Y("cost:Q", title=f"cost per {per} customers"))
    rules = alt.Chart(pd.DataFrame({
        "threshold": [thr, 0.5], "rule": ["cost-optimal (from OOF)", "0.5"]}
    )).mark_rule(strokeDash=[4, 3]).encode(x="threshold:Q", color="rule:N")
    st.altair_chart((line + rules).properties(height=320),
                    width="stretch")

    st.subheader("Targeting list (locked test set)")
    X_show = X_te.copy()
    X_show.insert(0, "churn_prob", p)
    X_show.insert(1, "offer_value", p * save * loss - offer)
    X_show.insert(2, "target", p >= thr)
    X_show.insert(3, "actually_churned", y.astype(bool))
    X_show = X_show.sort_values("offer_value", ascending=False)
    budget = st.slider("Budget: number of offers", 0, len(X_show),
                       int(X_show.target.sum()))
    sel = X_show.head(budget)
    b1, b2, b3 = st.columns(3)
    b1.metric("Offers sent", f"{budget:,}")
    b2.metric("Churners reached", f"{int(sel.actually_churned.sum()):,} / "
              f"{int(y.sum()):,}")
    b3.metric("Precision of list",
              f"{sel.actually_churned.mean():.1%}" if budget else "–")
    st.dataframe(sel.round(3), width="stretch", height=360)
    st.download_button("Download targeting list", sel.to_csv(),
                       file_name=f"{dataset}_{key}_targets.csv")
