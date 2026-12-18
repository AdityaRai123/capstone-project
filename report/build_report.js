// Review-1 report as .docx
const fs = require("fs");
const sharp = require("sharp");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, ShadingType, BorderStyle, ImageRun, PageBreak, Footer, Header, PageNumber,
  TableOfContents, LevelFormat, VerticalAlign,
} = require("docx");

const REPO = "D:/capstone project/capstone project";
const FIG = REPO + "/results/figures/";
const IMG = __dirname + "/img/";
const OUT = REPO + "/report/Review1_Report_23BIT0019.docx";
const FONT = "Times New Roman";
const W = 9026; // content width in DXA (A4, 1" margins)

// ---------------------------------------------------------------- helpers
const P = (text, o = {}) => new Paragraph({
  alignment: o.align ?? AlignmentType.JUSTIFIED, spacing: { after: 120, line: 360 },
  children: (Array.isArray(text) ? text : [text]).map(t => typeof t === "string" ? new TextRun(t) : new TextRun(t)),
  ...(o.extra || {}),
});
const H1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const bullet = (runs, ref = "bullets") => new Paragraph({
  numbering: { reference: ref, level: 0 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 80, line: 360 },
  children: (Array.isArray(runs) ? runs : [runs]).map(t => typeof t === "string" ? new TextRun(t) : new TextRun(t)),
});
const num = (runs, ref) => bullet(runs, ref);

let figNo = 0, tabNo = 0;
async function figure(file, caption, widthIn = 6.2) {
  const meta = await sharp(file).metadata();
  const w = Math.round(widthIn * 96), h = Math.round(w * meta.height / meta.width);
  figNo++;
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
      children: [new ImageRun({ type: "png", data: fs.readFileSync(file), transformation: { width: w, height: h },
        altText: { title: `Figure ${figNo}`, description: caption, name: `figure${figNo}` } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 },
      children: [new TextRun({ text: `Figure ${figNo}: `, bold: true, size: 20 }), new TextRun({ text: caption, italics: true, size: 20 })] }),
  ];
}
const border = { style: BorderStyle.SINGLE, size: 4, color: "8C9A99" };
const borders = { top: border, bottom: border, left: border, right: border };
function table(caption, header, rows, widths, opts = {}) {
  tabNo++;
  const total = widths.reduce((a, b) => a + b, 0);
  const cell = (t, i, isHead, last) => new TableCell({
    borders, width: { size: widths[i], type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
    shading: isHead ? { fill: "0F3D3E", type: ShadingType.CLEAR, color: "auto" } : undefined,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ keepNext: !last, keepLines: true, alignment: (opts.center && i > 0) ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [new TextRun({ text: String(t), bold: isHead, color: isHead ? "FFFFFF" : undefined, size: 21,
        italics: typeof t === "string" && t.startsWith("_") })].map(r => r) })],
  });
  const clean = t => (typeof t === "string" && t.startsWith("_")) ? t.slice(1) : t;
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 80 }, keepNext: true,
      children: [new TextRun({ text: `Table ${tabNo}: `, bold: true, size: 20 }), new TextRun({ text: caption, italics: true, size: 20 })] }),
    new Table({
      width: { size: total, type: WidthType.DXA }, columnWidths: widths,
      rows: [
        new TableRow({ tableHeader: true, cantSplit: true, children: header.map((t, i) => cell(t, i, true, false)) }),
        ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((t, i) => {
          const c = cell(clean(t), i, false, ri === rows.length - 1);
          return c;
        }) })),
      ],
    }),
    new Paragraph({ spacing: { after: 120 }, children: [] }),
  ];
}

(async () => {
  const children = [];

  // ---------------------------------------------------------------- title page
  const center = (t, size, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 120 },
    children: [new TextRun({ text: t, size, bold: o.bold, italics: o.italics, color: o.color })] });
  children.push(
    new Paragraph({ spacing: { before: 1200 }, children: [] }),
    center("Customer Churn Prediction on Structured Data", 40, { bold: true, color: "0F3D3E", after: 240 }),
    center("Review-1 Report", 28, { after: 600 }),
    center("BITE498J Project-II / Internship", 24),
    center("Winter Semester 2026–27", 24, { after: 600 }),
    center("Submitted by", 22, { italics: true }),
    center("Aditya Rai (23BIT0019)", 26, { bold: true }),
    center("B.Tech. Information Technology", 24, { after: 480 }),
    center("Under the guidance of", 22, { italics: true }),
    center("Dr. Senthilkumar T", 26, { bold: true }),
    center("Associate Professor Grade 1, SCORE", 24, { after: 1200 }),
    center("School of Computer Science Engineering and Information Systems (SCORE)", 24),
    center("Vellore Institute of Technology, Vellore", 24),
    center("December 2026", 24),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // ---------------------------------------------------------------- contents
  children.push(
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: "Contents", bold: true, size: 32 })] }),
    new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-2" }),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // ---------------------------------------------------------------- abstract
  children.push(
    H1("Abstract"),
    P("Subscription businesses in telecommunications and banking lose 20–40% of customers a year, yet retention action is usually taken only after a customer has left. This project builds a churn prediction system for structured customer data that answers three questions: who is about to leave, why, and who is worth spending a limited retention budget on."),
    P("Existing work reports single models on single datasets, measures success with accuracy or F1 at a fixed 0.5 threshold, and rarely explains individual predictions or connects scores to retention cost (Imani et al., 2025). This project does not propose a new classifier. It benchmarks eight models of increasing complexity — logistic regression, decision tree, random forest, XGBoost, LightGBM, CatBoost, soft voting and stacking — under one leakage-free protocol on two public datasets: IBM Telco (7,043 customers) and Bank Customer Churn (10,000 customers). Each model is trained three ways: without correction, with class weighting, and with SMOTE. Evaluation uses repeated stratified 5-fold cross-validation over five seeds plus a locked 20% test set, and reports PR-AUC, ROC-AUC, F1, recall, Brier score and expected calibration error (ECE). SHAP explains every prediction, and the decision threshold is chosen to minimise expected retention cost."),
    P("The preliminary results answer the project's central question with a qualified \"it depends on the data\". On Telco, logistic regression (PR-AUC 0.661 ± 0.024) is statistically indistinguishable from the best ensemble (0.668 ± 0.025). On Bank, it trails gradient boosting badly (0.467 vs 0.703); encoding two non-linear features closes about 70% of that gap. Class weighting and SMOTE never improve ranking quality on either dataset, but raise calibration error two- to sevenfold, which matters once probabilities drive cost decisions. All components run in a Streamlit application that trains models live, browses past runs, explains individual customers and plans a retention budget."),
    P([{ text: "Keywords: ", bold: true }, "customer churn prediction; structured data; class imbalance; ensemble learning; explainable AI; cost-sensitive classification; probability calibration"]),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // ---------------------------------------------------------------- 1 intro
  children.push(
    H1("1. Introduction"),
    H2("1.1 Background and motivation"),
    P("Retaining an existing customer is widely reported to cost five to twenty-five times less than acquiring a new one. Subscription businesses already hold structured records of every customer — demographics, contract terms, services, tenure and billing — but these are rarely used to act before a customer leaves. A system that flags at-risk customers early, explains each flag and recommends where a limited budget should go turns that stored data into a retention decision."),
    H2("1.2 Problem statement"),
    P("Automating the retention decision with machine learning is hard for three reasons. Churn data is imbalanced (20–27% churners here), so accuracy rewards a model that predicts \"no churn\" for everyone. No algorithm wins consistently across datasets, and published studies use incompatible protocols, so model choice is unreliable. Most models return only a probability, with no reason attached and no link to what an intervention costs. This project builds a churn prediction system for structured data that is accurate under imbalance, explainable per customer and aligned with retention cost."),
    H2("1.3 Objectives"),
    P("The five objectives committed at the Zeroth Review are unchanged:"),
    num("A reproducible, leakage-free preprocessing and evaluation pipeline, validated on two public datasets.", "obj"),
    num("A benchmark of at least five model families under stratified 5-fold cross-validation with a held-out test set, reported as mean ± standard deviation of F1, ROC-AUC, PR-AUC and recall.", "obj"),
    num("A comparison of at least two class-imbalance strategies (class weighting vs SMOTE).", "obj"),
    num("SHAP explanations at global and individual-customer level.", "obj"),
    num("A cost-sensitive decision threshold, its gain over the default 0.5 threshold, and an interactive web application.", "obj"),
    H2("1.4 Scope"),
    P("In scope: two static, one-row-per-customer datasets; classical and ensemble classifiers; SHAP; a cost model with user-set parameters; a local Streamlit prototype. Out of scope: real company data, production deployment, and sequential (time-series) churn modelling, which these datasets cannot support because they contain no time dimension."),
  );

  // ---------------------------------------------------------------- 2 literature
  children.push(
    H1("2. Literature Survey and Research Gap"),
    P("Prior work falls into three groups: classical single classifiers, tree-based ensembles and boosting, and attention-based deep models for tables. Table 1 summarises the seven core studies; the reference list holds the full set."),
    ...table("Core studies and their limitations", ["Study", "Method", "Key finding", "Limitation relevant here"], [
      ["Roy et al. (2026), arXiv preprint", "FT-Transformer + XGBoost, calibration-aware out-of-fold stacking", "F1 62.10%, ROC-AUC 0.861, ECE 0.038 on Bank (10,000)", "One dataset, no held-out test set; calibrated probabilities never used for a decision"],
      ["El Attar & El-Hajj (2026)", "Seven classifiers + soft voting + SHAP, SMOTE", "F1 0.84, XGBoost ROC-AUC 0.932 on Telco; threshold 0.528", "SMOTE only; threshold set on precision/recall, not cost; one dataset"],
      ["Imani et al. (2025)", "Systematic review of 240 papers (2020–2024)", "XGBoost and LightGBM dominate", "Names the gaps: no common protocol, few profit metrics, weak deployment and interpretability"],
      ["Manzoor et al. (2025), arXiv preprint", "e-Profits: per-customer profit metric from CLV and retention probability", "Ranking by profit reorders models relative to AUC and F1", "An evaluation metric, not a decision layer; needs survival data"],
      ["Adiputra et al. (2025)", "CTGAN + ENN hybrid sampling with cost-sensitive learning, six datasets", "Best mean rank across 30 scenarios vs SMOTE and GAN variants", "ENN discards real data; weakest on the bank dataset"],
      ["Chang et al. (2024)", "CRISP-DM; five classical classifiers + LIME/SHAP on Telco", "Random forest best (91.66% accuracy)", "Accuracy-centred, default threshold, no boosting"],
      ["Moradi et al. (2024)", "Two-level stacking tuned by Whale Optimization", "Beats telecom baselines", "High cost and complexity; no interpretability or cost analysis"],
    ], [1900, 2400, 2300, 2426]),
    H2("2.1 Research gap"),
    num([{ text: "No common protocol. ", bold: true }, "Studies compare single models on single datasets with differing preprocessing and metrics, so claimed superiority does not transfer (Imani et al., 2025)."], "gap"),
    num([{ text: "Explanations stop at global importance. ", bold: true }, "Few systems give a per-customer reason a retention team can act on."], "gap"),
    num([{ text: "Profit-aware decisions are recommended but not implemented. ", bold: true }, "Cost-sensitive evaluation is formalised (Verbraken et al., 2013; Manzoor et al., 2025), yet applied systems still deploy a 0.5 threshold."], "gap"),
    H2("2.2 Position relative to Roy et al. (2026)"),
    P("Roy et al. share this project's subject and are cited as a reference point, not extended. They ask whether a more complex hybrid scores higher; this project asks what a business should deploy and whether it can explain itself. It uses two datasets where they use one, keeps a locked test set they omit (their Section IX-C acknowledges the resulting optimism), and turns probabilities into a cost-based decision where they stop at the score."),
  );

  // ---------------------------------------------------------------- 3 methodology
  children.push(
    H1("3. Methodology"),
    P("One pipeline runs every model under identical conditions, from the raw CSV to a decision a retention team can act on (Figure 1)."),
    ...(await figure(IMG + "architecture.png", "System architecture. Everything inside the shaded box is refitted on each training fold, so no statistic from a validation fold or the test set reaches a model.")),
    H2("3.1 Datasets"),
    ...table("Datasets", ["Dataset", "Customers", "Features", "Churn rate", "Role"], [
      ["IBM Telco Customer Churn", "7,043", "3 numeric, 16 categorical", "26.5%", "Primary: telecom"],
      ["Bank Customer Churn", "10,000", "8 numeric, 2 categorical", "20.4%", "Secondary: cross-domain check"],
    ], [2526, 1300, 2200, 1300, 1700]),
    P("Stateless cleaning only happens before the split: Telco's TotalCharges is converted to numeric (11 blanks where tenure is 0 become missing) and identifiers are dropped (customerID; RowNumber, CustomerId, Surname)."),
    H2("3.2 Evaluation protocol"),
    num([{ text: "Locked test set. ", bold: true }, "A stratified 80/20 split with seed 42; the test indices are saved to disk and never used for any choice."], "proto"),
    num([{ text: "Repeated cross-validation. ", bold: true }, "Stratified 5-fold CV on the training 80%, repeated over seeds 42, 123, 456, 789 and 1011 — 25 fits per configuration, reported as mean ± standard deviation."], "proto"),
    num([{ text: "No leakage. ", bold: true }, "Median/mode imputation, standard scaling, one-hot encoding, class weights and SMOTE all sit inside a scikit-learn or imbalanced-learn pipeline, so they are fitted on the training fold only."], "proto"),
    num([{ text: "Metrics. ", bold: true }, "PR-AUC is the headline because it focuses on the churn class. ROC-AUC, F1, precision and recall are reported alongside, plus Brier score and ECE (10 equal-width bins) for calibration. Accuracy is not reported as a headline: predicting \"no churn\" for everyone already scores 73.5–79.6%."], "proto"),
    H2("3.3 Model ladder and imbalance strategies"),
    P("Eight models, simple to complex: logistic regression; decision tree (depth 6); random forest (300 trees, depth 12); XGBoost, LightGBM and CatBoost (300–500 boosting rounds); soft voting over LR, RF and the three boosters; and stacking of RF and the three boosters with a logistic-regression meta-learner. Every model is run three ways: no correction, balanced class weights computed from the training fold, and SMOTE applied after preprocessing. That gives 8 × 3 × 2 = 48 configurations and 1,200 cross-validation fits."),
    H2("3.4 Cost-sensitive decision threshold"),
    P("Targeting a customer costs an offer c; losing a churner costs L; an offer to a true churner succeeds with probability s. Expected cost per customer at threshold τ is:"),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 200 },
      children: [new TextRun({ text: "C(τ) = [ TP·(c + (1 − s)·L) + FP·c + FN·L ] / N", italics: true, size: 26 })] }),
    P("τ* is chosen on out-of-fold training predictions over a grid of 0.05–0.95, then applied once to the test set. Placeholder values are c = 100, L = 500 and s = 0.40, so a perfectly calibrated model should target customers with churn probability above c / (sL) = 0.5. All three are adjustable in the application."),
    H2("3.5 Explainability"),
    P("SHAP uses TreeExplainer for tree models, LinearExplainer for logistic regression and a permutation explainer for the voting and stacking ensembles. One-hot columns are summed back to their source feature, so a reason reads as \"Contract = Month-to-month\", not as a dummy column."),
    H2("3.6 Implementation"),
    P("Python 3.11 with scikit-learn 1.9, imbalanced-learn, XGBoost 3.2, LightGBM 4.7, CatBoost 1.2, SHAP 0.51 and Streamlit, on an RTX 4070 laptop (i9-13900HX, 16 GB RAM). Source modules: data, preprocess, models, evaluate, run_benchmark, explain, eda, figures, runs and the app."),
  );

  // ---------------------------------------------------------------- 4 results
  children.push(
    H1("4. Implementation Status and Preliminary Results"),
    P("The full pipeline and all 48 configurations (1,200 cross-validation fits) have run. All the work committed in the 30-day plan before Review-1 is done, along with most of what was scheduled for Review-2."),
    ...table("Implementation status", ["Component", "Status"], [
      ["Data loading, locked split, leak-free preprocessing", "Done"],
      ["Exploratory data analysis, both datasets", "Done"],
      ["Eight-model ladder × three imbalance strategies × two datasets", "Done"],
      ["Cost-sensitive threshold and cost curves", "Done"],
      ["SHAP: global and per-customer, all model types", "Done"],
      ["Streamlit application (four pages)", "Working prototype"],
      ["Deep-learning baselines (MLP / TabNet / TabPFN)", "Awaiting guide's decision"],
    ], [6526, 2500]),
    H2("4.1 Model comparison"),
    ...(await figure(IMG + "model_comparison.png", "Cross-validated PR-AUC by model, mean ± 1 standard deviation over 25 fits, no imbalance correction.")),
    P("On Telco, seven of eight models fall within one standard deviation of each other; only the single decision tree is clearly worse. On Bank, the four gradient-boosted models and stacking form the top group (0.698–0.705), and logistic regression falls 0.24 behind. On the locked test set the leaders are the same: stacking 0.657 on Telco, and XGBoost 0.718 on Bank (uncorrected models)."),
    H2("4.2 Why logistic regression fails on Bank"),
    P("SHAP shows that NumOfProducts is XGBoost's second-strongest feature on Bank (Figure 3), but a weak one for logistic regression. Its effect is U-shaped: churn is about 8% for two products and 80–100% for three or four. A straight-line model cannot represent that, and Age has a similar bend. Adding two engineered inputs to logistic regression confirms the cause (Table 4)."),
    ...(await figure(FIG + "bank_xgb_none_shap_summary.png", "SHAP summary for XGBoost on Bank (locked test set). High NumOfProducts values (red) push predictions in both directions.", 4.8)),
    ...table("Logistic regression on Bank with engineered inputs (CV PR-AUC)", ["Logistic regression input", "CV PR-AUC"], [
      ["Raw features", "0.467 ± 0.020"],
      ["+ NumOfProducts as a category", "0.617 ± 0.019"],
      ["+ Age²", "0.536 ± 0.022"],
      ["Both", "0.653 ± 0.017"],
      ["_XGBoost, raw features (reference)", "_0.703 ± 0.017"],
    ], [5526, 3500], { center: true }),
    P("Two features recover about 70% of the gap. The gap comes from the shape of the data, not from logistic regression being a weaker model family."),
    H2("4.3 Class imbalance: weighting and SMOTE do not improve ranking"),
    ...table("Imbalance strategies, averaged over all eight models (CV means)", ["Dataset", "Strategy", "PR-AUC", "Recall @ 0.5", "ECE"], [
      ["Telco", "No correction", "0.655", "0.521", "0.035"],
      ["Telco", "Class weights", "0.654", "0.766", "0.129"],
      ["Telco", "SMOTE", "0.645", "0.662", "0.080"],
      ["Bank", "No correction", "0.663", "0.436", "0.024"],
      ["Bank", "Class weights", "0.657", "0.721", "0.163"],
      ["Bank", "SMOTE", "0.651", "0.624", "0.096"],
    ], [1500, 2326, 1700, 1800, 1700], { center: true }),
    P("Neither correction improves PR-AUC on either dataset. Both raise recall at a fixed 0.5 threshold, but only by inflating predicted probabilities: calibration error rises two- to sevenfold (Figure 4). The same recall is available from the uncorrected model by lowering its threshold, without losing calibration."),
    ...(await figure(FIG + "report_reliability_xgb.png", "Reliability diagrams for XGBoost on the locked test set. Class-weighted predictions sit far below the diagonal, overstating real risk.")),
    H2("4.4 Cost-sensitive threshold (locked test set, XGBoost)"),
    P("Expected cost per customer, with c = 100, L = 500 and s = 0.40. With no retention programme the cost is 132.7 on Telco and 101.8 on Bank."),
    ...table("Expected cost per customer at the 0.5 and cost-optimal thresholds", ["Dataset", "Strategy", "ECE", "τ*", "Cost at 0.5", "Cost at τ*"], [
      ["Telco", "No correction", "0.025", "0.46", "126.2", "126.5"],
      ["Telco", "Class weights", "0.124", "0.72", "130.7", "126.6"],
      ["Telco", "SMOTE", "0.049", "0.62", "127.8", "126.6"],
      ["Bank", "No correction", "0.018", "0.47", "94.1", "94.5"],
      ["Bank", "Class weights", "0.157", "0.78", "100.7", "94.4"],
      ["Bank", "SMOTE", "0.074", "0.65", "95.9", "94.0"],
    ], [1300, 2026, 1200, 1200, 1650, 1650], { center: true }),
    ...(await figure(FIG + "report_cost_curves_xgb.png", "Expected cost against threshold on the test set for XGBoost; dotted lines mark τ* chosen on out-of-fold training predictions.")),
    P("A targeted programme saves 5–8% per customer compared with doing nothing. For calibrated models, τ* lands near the theoretical break-even of 0.5, so the cost threshold changes little. For weighted models, the 0.5 default is costly, and τ* recovers almost the full loss (Bank: 100.7 → 94.4). The cost threshold is therefore what makes an imbalance-corrected model safe to deploy."),
    H2("4.5 Main churn drivers (SHAP, XGBoost)"),
    ...table("Top five churn drivers by mean |SHAP|", ["Rank", "Telco", "Bank"], [
      ["1", "Month-to-month contract", "Age"],
      ["2", "Short tenure", "Number of products"],
      ["3", "High monthly charges", "Inactive membership"],
      ["4", "No online security", "Customer in Germany"],
      ["5", "Fibre-optic internet", "Account balance"],
    ], [1000, 4013, 4013]),
    P("The Telco drivers agree with El Attar & El-Hajj (2026), whose top features were contract type, tenure and technical support."),
    H2("4.6 Web application"),
    P("The Streamlit application has four pages:"),
    bullet([{ text: "Results explorer: ", bold: true }, "browses every saved run as mean ± standard deviation tables and charts, and compares two runs side by side."]),
    bullet([{ text: "Run models: ", bold: true }, "trains any chosen set of models, strategies and seeds live, with a progress bar, and saves the run to history."]),
    bullet([{ text: "Score a customer: ", bold: true }, "loads a test customer, lets every field be edited, and shows the churn probability, a target/no-action decision and the SHAP reasons."]),
    bullet([{ text: "Retention planner: ", bold: true }, "draws the cost curve for user-set costs and builds a downloadable, budget-limited targeting list."]),
  );

  // ---------------------------------------------------------------- 5 discussion
  children.push(
    H1("5. Discussion, Limitations and Open Questions"),
    H2("5.1 What a company should deploy"),
    P("The evidence so far points to one rule: match the model to the shape of the data, not to the leaderboard. On Telco, logistic regression is as good as any ensemble and is the simplest to explain and maintain. On Bank, a single gradient-boosted model (XGBoost) is the best choice: stacking adds 0.002 PR-AUC, a tenth of a standard deviation, at many times the training cost. In both cases the deployed model should be left uncorrected for imbalance, so that its probabilities stay calibrated, and paired with a cost-derived threshold."),
    P("The XGBoost results on Bank (cross-validation ROC-AUC 0.864; test 0.866) are at the level Roy et al. (2026) report for their FT-Transformer + XGBoost stack (ROC-AUC 0.861). The splits differ, so this is not a head-to-head comparison. It does suggest the transformer component is not needed to reach that level on this dataset."),
    H2("5.2 Limitations"),
    bullet([{ text: "Placeholder costs. ", bold: true }, "c, L and s are illustrative. Real retention costs and customer lifetime values would change τ* and could widen the gaps between strategies."]),
    bullet([{ text: "Default hyper-parameters. ", bold: true }, "The models use sensible fixed settings and have not been tuned yet. Nested tuning could move individual rankings slightly, though the spread between the top six models is already within one standard deviation."]),
    bullet([{ text: "Static data. ", bold: true }, "Both datasets are single snapshots with no time dimension, so the results cannot speak to sequential models."]),
    bullet([{ text: "Public benchmark data. ", bold: true }, "Neither dataset comes from a live business, and the Bank data has no feature descriptions from its original source."]),
    H2("5.3 Questions for the guide"),
    num("Should a deep-learning baseline be added? Options: a multilayer perceptron, entity embeddings + MLP, TabNet, or the pre-trained TabPFN v2.", "q"),
    num("If an LSTM is wanted: report it as a deliberate negative result on these static datasets, or add a third, time-stamped dataset (KKBox, WSDM Cup 2018)?", "q"),
    num("Is the Streamlit application acceptable as the live-demo deliverable?", "q"),
    num("Is a specific report template required for later reviews?", "q"),
  );

  // ---------------------------------------------------------------- 6 plan
  children.push(
    H1("6. Work Plan"),
    P("With the core pipeline already done, the remaining time goes to validating it more thoroughly and finishing the deliverable. Review-1 and Review-2 dates are still to be announced. The guide review (15–25 March 2027) and the in-person Review-3 (5–9 April 2027) are fixed (Figure 6). The project diary continues throughout, with the guide's attestation at each meeting."),
    ...(await figure(IMG + "roadmap.png", "Work plan to Review-3 (phases not to scale; dates from the SCORE timeline of 1 December 2026).")),
  );

  // ---------------------------------------------------------------- references
  const refs = [
    "Adiputra, I. N. M., Wanchai, P., & Lin, P.-C. (2025). Optimized customer churn prediction using tabular generative adversarial network (GAN)-based hybrid sampling method and cost-sensitive learning. PeerJ Computer Science, 11, e2949. https://doi.org/10.7717/peerj-cs.2949",
    "Breiman, L. (2001). Random forests. Machine Learning, 45(1), 5–32. https://doi.org/10.1023/A:1010933404324",
    "Burez, J., & Van den Poel, D. (2009). Handling class imbalance in customer churn prediction. Expert Systems with Applications, 36(3), 4626–4636. https://doi.org/10.1016/j.eswa.2008.05.027",
    "Chang, V., Hall, K., Xu, Q. A., Amao, F. O., Ganatra, M. A., & Benson, V. (2024). Prediction of customer churn behavior in the telecommunication industry using machine learning models. Algorithms, 17(6), 231. https://doi.org/10.3390/a17060231",
    "Chawla, N. V., Bowyer, K. W., Hall, L. O., & Kegelmeyer, W. P. (2002). SMOTE: Synthetic minority over-sampling technique. Journal of Artificial Intelligence Research, 16, 321–357. https://doi.org/10.1613/jair.953",
    "Chen, T., & Guestrin, C. (2016). XGBoost: A scalable tree boosting system. In Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining (pp. 785–794). ACM. https://doi.org/10.1145/2939672.2939785",
    "El Attar, A., & El-Hajj, M. (2026). Explainable AI-driven customer churn prediction: A multi-model ensemble approach with SHAP-based feature analysis. Frontiers in Artificial Intelligence, 9, 1748799. https://doi.org/10.3389/frai.2026.1748799",
    "Grinsztajn, L., Oyallon, E., & Varoquaux, G. (2022). Why do tree-based models still outperform deep learning on typical tabular data? In Advances in Neural Information Processing Systems 35 (Datasets and Benchmarks Track). https://doi.org/10.48550/arXiv.2207.08815",
    "Imani, M., Joudaki, M., Beikmohammadi, A., & Arabnia, H. R. (2025). Customer churn prediction: A systematic review of recent advances, trends, and challenges in machine learning and deep learning. Machine Learning and Knowledge Extraction, 7(3), 105. https://doi.org/10.3390/make7030105",
    "Lundberg, S. M., & Lee, S.-I. (2017). A unified approach to interpreting model predictions. In Advances in Neural Information Processing Systems 30 (pp. 4765–4774). https://doi.org/10.48550/arXiv.1705.07874",
    "Manzoor, A., Qureshi, M. A., Kidney, E., & Longo, L. (2025). e-Profits: A business-aligned evaluation metric for profit-sensitive customer churn prediction (arXiv:2507.08860) [Preprint]. arXiv. https://doi.org/10.48550/arXiv.2507.08860",
    "Moradi, B., Khalaj, M., Taghizadeh Herat, A., Darigh, A., & Tamjid Yamcholo, A. (2024). A swarm intelligence-based ensemble learning model for optimizing customer churn prediction in the telecommunications sector. AIMS Mathematics, 9(2), 2781–2807. https://doi.org/10.3934/math.2024138",
    "Roy, J., Singh, S. K., & Shaw, L. (2026). Customer churn prediction on structured data using FT-Transformer and stacking ensembles (arXiv:2606.07582) [Preprint]. arXiv. https://doi.org/10.48550/arXiv.2606.07582",
    "Talaat, F. M., & Aljadani, A. (2025). AI-driven churn prediction in subscription services: Addressing economic metrics, data transparency, and customer interdependence. Neural Computing and Applications, 37, 8651–8676. https://doi.org/10.1007/s00521-025-11027-6",
    "Verbeke, W., Dejaeger, K., Martens, D., Hur, J., & Baesens, B. (2012). New insights into churn prediction in the telecommunication sector: A profit driven data mining approach. European Journal of Operational Research, 218(1), 211–229. https://doi.org/10.1016/j.ejor.2011.09.031",
    "Verbraken, T., Verbeke, W., & Baesens, B. (2013). A novel profit maximizing metric for measuring classification performance of customer churn prediction models. IEEE Transactions on Knowledge and Data Engineering, 25(5), 961–973. https://doi.org/10.1109/TKDE.2012.50",
  ];
  children.push(H1("References"), P("Datasets: IBM Telco Customer Churn (kaggle.com/datasets/blastchar/telco-customer-churn); Bank Customer Churn Modeling (kaggle.com/datasets/barelydedicated/bank-customer-churn-modeling).", { align: AlignmentType.LEFT }));
  refs.forEach(r => children.push(new Paragraph({ numbering: { reference: "refs", level: 0 }, spacing: { after: 100, line: 300 }, children: [new TextRun({ text: r, size: 22 })] })));

  // ---------------------------------------------------------------- document
  const numbered = ref => ({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: ref === "refs" ? "[%1]" : "%1.", alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: ref === "refs" ? { left: 720, hanging: 620 } : { left: 540, hanging: 400 } } } }] });
  const doc = new Document({
    creator: "Aditya Rai", title: "Customer Churn Prediction on Structured Data — Review-1 Report",
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: FONT, size: 24 } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: FONT, size: 32, bold: true, color: "0F3D3E" }, paragraph: { spacing: { before: 360, after: 180 }, keepNext: true, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { font: FONT, size: 26, bold: true, color: "0F3D3E" }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
      ],
    },
    numbering: { config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
      numbered("obj"), numbered("gap"), numbered("proto"), numbered("q"), numbered("refs"),
    ] },
    sections: [{
      properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
      headers: {
        first: new Header({ children: [new Paragraph({ children: [] })] }),
        default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Customer Churn Prediction on Structured Data — Review-1", size: 18, italics: true, color: "5B6770" })] })] }),
      },
      footers: {
        first: new Footer({ children: [new Paragraph({ children: [] })] }),
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })] }),
      },
      children,
    }],
  });
  fs.writeFileSync(OUT, await Packer.toBuffer(doc));
  console.log("wrote", OUT, "figures", figNo, "tables", tabNo);
})().catch(e => { console.error(e); process.exit(1); });
