// Review-1 deck: Customer Churn Prediction on Structured Data
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(process.env.SKILL_DIR + "/scripts/apply_theme.js");

const REPO = "D:/capstone project/capstone project";
const FIG = REPO + "/results/figures/";
const OUT = REPO + "/report/Review1_Churn_Prediction.pptx";

const THEME = {
  name: "Churn Teal",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B1F23", lt1: "FFFFFF", dk2: "0F3D3E", lt2: "EAF2F1",
    accent1: "0F766E", accent2: "E4572E", accent3: "F2A541",
    accent4: "5B6770", accent5: "9CC5BF", accent6: "C9D3D1",
    hlink: "0F766E", folHlink: "5B6770",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Customer Churn Prediction on Structured Data — Review-1";
pres.author = "Aditya Rai";
const C = pres.SchemeColor;

// ------------------------------------------------------------ layouts
const FOOT = "Aditya Rai · 23BIT0019 · BITE498J Review-1";
pres.defineSlideMaster({
  title: "TITLE",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.0, w: 8.6, h: 1.9, fontSize: 44, bold: true, color: C.background1, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.05, w: 8.6, h: 0.7, fontSize: 22, color: C.accent5, valign: "top" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 34, bold: true, color: C.text2, valign: "middle", margin: 0, align: "left" }, text: "" } },
    { text: { text: FOOT, options: { x: 0.6, y: 7.02, w: 6, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: 12.2, y: 7.02, w: 0.5, h: 0.3, fontSize: 10, color: C.accent4, align: "right" },
});
pres.defineSlideMaster({
  title: "DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 34, bold: true, color: C.background1, valign: "middle", margin: 0, align: "left" }, text: "" } },
  ],
  slideNumber: { x: 12.2, y: 7.02, w: 0.5, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});

// ------------------------------------------------------------ helpers
async function icon(Comp, color = "#FFFFFF", size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}
function iconCircle(slide, data, x, y, d = 0.75, fill = C.accent1, name = "icon") {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: name + " circle" });
  const p = d * 0.25;
  slide.addImage({ data, x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, objectName: name });
}
function text(slide, t, o) { slide.addText(t, Object.assign({ isTextBox: true, margin: 0, valign: "top" }, o)); }
function card(slide, x, y, w, h, fill = C.background2, name = "card") {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, objectName: name });
}
function arrow(slide, x, y, w, h, color = C.accent4) {
  slide.addShape(pres.shapes.LINE, { x, y, w, h, line: { color, width: 1.5, endArrowType: "triangle" } });
}
const chartText = { catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt", titleFontFace: "+mn-lt",
  catAxisLabelColor: HEX.accent4, valAxisLabelColor: HEX.accent4, dataLabelColor: HEX.dk1, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontSize: 11, legendFontSize: 12, legendColor: HEX.dk1 };
function content(title, section) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
}

(async () => {
  const I = {
    leave: await icon(fa.FaUserMinus), why: await icon(fa.FaSearch), coins: await icon(fa.FaCoins),
    signal: await icon(fa.FaBroadcastTower), bank: await icon(fa.FaUniversity), chart: await icon(fa.FaChartBar),
    play: await icon(fa.FaPlay), user: await icon(fa.FaUserCheck), target: await icon(fa.FaBullseye),
    check: await icon(fa.FaCheck), ask: await icon(fa.FaQuestion), layers: await icon(fa.FaLayerGroup),
    lock: await icon(fa.FaLock), redo: await icon(fa.FaRedo), filter: await icon(fa.FaFilter), gauge: await icon(fa.FaTachometerAlt),
    book: await icon(fa.FaBook), tree: await icon(fa.FaTree), brain: await icon(fa.FaBrain),
  };

  // ===================================================== 1. Title
  pres.addSection({ title: "Introduction" });
  let s = pres.addSlide({ masterName: "TITLE", sectionTitle: "Introduction" });
  s.addText("Customer Churn Prediction on Structured Data", { placeholder: "title" });
  s.addText("Who will leave, why, and who is worth saving", { placeholder: "body" });
  text(s, [
    { text: "Review-1  ·  Aditya Rai (23BIT0019)  ·  B.Tech. Information Technology", options: { breakLine: true } },
    { text: "Guide: Dr. Senthilkumar T  ·  SCORE, VIT Vellore  ·  Winter Semester 2026–27" },
  ], { x: 0.8, y: 5.6, w: 9, h: 0.8, fontSize: 14, color: C.background1, paraSpaceAfter: 4 });
  iconCircle(s, I.leave, 10.3, 2.0, 1.1, C.accent2, "who icon");
  iconCircle(s, I.why, 10.3, 3.35, 1.1, C.accent1, "why icon");
  iconCircle(s, I.coins, 10.3, 4.7, 1.1, C.accent1, "budget icon");
  s.addNotes("Good morning. My project is customer churn prediction on structured data. In one line: other work asks whether a more complex model gets a higher score; I ask what a company should actually deploy, and whether it can explain itself.");

  // ===================================================== 2. Problem stats
  s = content("Churn is costly, and retention is reactive", "Introduction");
  const stats = [
    ["20–40%", "annual churn in telecom, banking and other subscription sectors", C.accent2],
    ["5–25×", "more expensive to acquire a customer than to keep one", C.accent1],
    ["0.5", "the decision threshold nearly every published model uses, whatever an error costs", C.text2],
  ];
  stats.forEach(([big, small, col], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.75, 3.8, 3.3, C.background2, `stat ${i + 1}`);
    text(s, big, { x: x + 0.35, y: 2.15, w: 3.1, h: 1.3, fontSize: 60, bold: true, color: col, fontFace: undefined });
    text(s, small, { x: x + 0.35, y: 3.5, w: 3.1, h: 1.4, fontSize: 19, color: C.text1 });
  });
  text(s, "Companies already hold the data — contracts, usage, tenure, billing — but act only after a customer has left.", { x: 0.6, y: 5.5, w: 12.1, h: 0.8, fontSize: 20, italic: true, color: C.text2 });
  s.addNotes("Churn runs at twenty to forty percent a year in subscription businesses, and keeping a customer is far cheaper than finding a new one. Yet most published churn models stop at a probability with a fixed 0.5 cut-off, which ignores that missing a churner costs much more than contacting a loyal customer.");

  // ===================================================== 3. Three questions
  s = content("Three questions the system answers", "Introduction");
  const qs = [
    [I.leave, C.accent2, "Who is about to leave?", "A churn-risk score for every customer, benchmarked across eight models and two datasets."],
    [I.why, C.accent1, "Why are they at risk?", "SHAP reasons for each individual customer, in plain feature terms: “Contract = Month-to-month”."],
    [I.coins, C.accent1, "Who is worth the budget?", "A threshold derived from retention cost, and a ranked, budget-limited targeting list."],
  ];
  qs.forEach(([ic, col, h, b], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.75, 3.8, 4.2, C.background2, `question ${i + 1}`);
    iconCircle(s, ic, x + 0.35, 2.1, 0.9, col, `question ${i + 1} icon`);
    text(s, h, { x: x + 0.35, y: 3.25, w: 3.1, h: 0.9, fontSize: 22, bold: true, color: C.text2 });
    text(s, b, { x: x + 0.35, y: 4.2, w: 3.1, h: 1.9, fontSize: 16, color: C.text1 });
  });
  s.addNotes("The system answers three questions. Who: a risk score. Why: the reasons behind that score for each customer. Whom: which customers are worth a retention offer, given what offers cost and what losing a customer costs. Everything is shown in a working web app.");

  // ===================================================== 4. Objectives
  s = content("Five objectives, unchanged since the Zeroth Review", "Introduction");
  const objs = [
    "Leakage-free, reproducible pipeline validated on two public datasets",
    "Benchmark ≥5 model families: stratified 5-fold CV + held-out test set, mean ± std",
    "Compare class weighting with SMOTE for imbalance",
    "SHAP explanations at global and per-customer level",
    "Cost-sensitive threshold vs the 0.5 default, deployed in a web application",
  ];
  objs.forEach((o, i) => {
    const y = 1.7 + i * 1.0;
    s.addShape(pres.shapes.OVAL, { x: 0.6, y, w: 0.65, h: 0.65, fill: { color: C.accent1 }, line: { type: "none" }, objectName: `objective ${i + 1} number` });
    text(s, String(i + 1), { x: 0.6, y, w: 0.65, h: 0.65, fontSize: 20, bold: true, color: C.background1, align: "center", valign: "middle" });
    text(s, o, { x: 1.55, y, w: 8.2, h: 0.65, fontSize: 18, color: C.text1, valign: "middle" });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 10.3, y: y + 0.1, w: 2.4, h: 0.45, rectRadius: 0.1, fill: { color: C.accent1 }, line: { type: "none" }, objectName: `objective ${i + 1} status` });
    text(s, i === 4 ? "Prototype done" : "Done", { x: 10.3, y: y + 0.1, w: 2.4, h: 0.45, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle" });
  });
  s.addNotes("These five objectives were committed in the Zeroth Review and have not changed. All five are now implemented; the web application is a working prototype that will be polished before Review-2.");

  // ===================================================== 5. Literature families
  pres.addSection({ title: "Literature" });
  s = content("Existing work falls into three families", "Literature");
  const fams = [
    [I.book, "Classical classifiers", "Logistic regression, decision trees, k-NN, naïve Bayes", "Chang et al. (2024): random forest best on Telco; accuracy-centred, 0.5 threshold"],
    [I.tree, "Tree ensembles and boosting", "Random forest, XGBoost, LightGBM, CatBoost, stacking", "Imani et al. (2025), 240 papers: boosting dominates, but protocols are incomparable"],
    [I.brain, "Deep tabular models", "FT-Transformer and attention-based hybrids", "Roy et al. (2026): FT-Transformer + XGBoost; one dataset, no held-out test set"],
  ];
  fams.forEach(([ic, h, m, lim], i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 1.75, 3.8, 4.7, C.background2, `family ${i + 1}`);
    iconCircle(s, ic, x + 0.35, 2.05, 0.8, C.accent1, `family ${i + 1} icon`);
    text(s, h, { x: x + 0.35, y: 3.05, w: 3.1, h: 0.85, fontSize: 20, bold: true, color: C.text2 });
    text(s, m, { x: x + 0.35, y: 3.95, w: 3.1, h: 0.9, fontSize: 15, color: C.text1 });
    text(s, lim, { x: x + 0.35, y: 4.95, w: 3.1, h: 1.4, fontSize: 14, italic: true, color: C.accent4 });
  });
  s.addNotes("Prior work falls into three families. Classical classifiers, tree ensembles and boosting, and recently deep tabular models. The 2025 systematic review of 240 papers by Imani and colleagues finds boosting dominates, but studies use incompatible datasets and protocols, so their claims cannot be compared.");

  // ===================================================== 6. Lit matrix
  s = content("Closest studies, and what each leaves open", "Literature");
  const hdr = (t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk2 }, fontSize: 14 } });
  const rows = [
    [hdr("Study"), hdr("Approach and result"), hdr("Left open")],
    ["Roy et al. (2026), arXiv", "FT-Transformer + XGBoost stack; F1 62.1%, ROC-AUC 0.861 on Bank", "One dataset, no test set; probabilities never used to decide"],
    ["El Attar & El-Hajj (2026)", "7 models + voting + SHAP on Telco; XGBoost ROC-AUC 0.932", "SMOTE only; threshold tuned on precision/recall, not cost"],
    ["Imani et al. (2025)", "Review of 240 churn papers, 2020–2024", "No common protocol, few profit metrics, little deployment"],
    ["Manzoor et al. (2025), arXiv", "e-Profits metric: profit reorders model rankings", "A metric, not a decision layer"],
    ["Chang et al. (2024)", "5 classical models + LIME/SHAP on Telco", "No boosting; accuracy at a 0.5 threshold"],
  ];
  s.addTable(rows, { x: 0.6, y: 1.65, w: 12.1, colW: [2.9, 5.0, 4.2], fontSize: 14, color: HEX.dk1, border: { type: "solid", color: HEX.accent6, pt: 0.75 }, rowH: 0.72, valign: "middle", fill: { color: HEX.lt1 }, margin: 0.08 });
  s.addNotes("These are the closest studies. Roy et al. share my topic but use one dataset without a held-out test set. El Attar and El-Hajj use the same Telco data with SHAP, but only SMOTE and a precision-recall threshold. Manzoor shows that ranking models by profit changes the winner, but stops at a metric.");

  // ===================================================== 7. Gaps
  s = content("Three gaps this project closes", "Literature");
  const gaps = [
    ["No common protocol", "Single models on single datasets, incompatible metrics", "8 models × 3 imbalance strategies × 2 datasets, one leak-free protocol"],
    ["Explanations stop at global importance", "Few systems explain an individual customer", "SHAP reasons for every prediction, live in the app"],
    ["Profit-aware decisions not implemented", "Cost metrics proposed, 0.5 still deployed", "Threshold chosen to minimise expected retention cost"],
  ];
  gaps.forEach(([g, why, fix], i) => {
    const y = 1.7 + i * 1.65;
    card(s, 0.6, y, 5.6, 1.4, C.background2, `gap ${i + 1}`);
    text(s, `Gap ${i + 1}: ${g}`, { x: 0.85, y: y + 0.2, w: 5.2, h: 0.5, fontSize: 18, bold: true, color: C.accent2 });
    text(s, why, { x: 0.85, y: y + 0.75, w: 5.2, h: 0.5, fontSize: 15, color: C.text1 });
    arrow(s, 6.35, y + 0.7, 0.75, 0, C.accent4);
    card(s, 7.25, y, 5.45, 1.4, C.accent1, `answer ${i + 1}`);
    text(s, fix, { x: 7.5, y: y + 0.2, w: 5.0, h: 1.0, fontSize: 17, bold: true, color: C.background1, valign: "middle" });
  });
  s.addNotes("Three gaps come straight from the review literature. This project does not propose a new classifier. It closes the three gaps together: a standardised benchmark, per-customer explanations, and a cost-driven threshold, in one reproducible system.");

  // ===================================================== 8. vs Roy
  s = content("Same subject as Roy et al. (2026), a different question", "Literature");
  const hdr2 = (t, f) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: f }, fontSize: 15 } });
  const cmp = [
    [hdr2("", HEX.dk2), hdr2("Roy et al. (2026)", HEX.accent4), hdr2("This project", HEX.accent1)],
    ["Question", "Does a complex hybrid score higher?", "What should a business deploy?"],
    ["Models", "One FT-Transformer + XGBoost stack", "Eight models, compared like for like"],
    ["Datasets", "Bank only (10,000)", "Telco (7,043) and Bank (10,000)"],
    ["Test set", "None (acknowledged in Sec. IX-C)", "Locked 20%, scored once"],
    ["Output", "Probability", "Probability + per-customer reasons"],
    ["Decision", "Fixed 0.5 threshold", "Threshold from retention cost"],
  ].map((r, i) => i === 0 ? r : [{ text: r[0], options: { bold: true, color: HEX.dk2 } }, r[1], { text: r[2], options: { bold: true, color: HEX.accent1 } }]);
  s.addTable(cmp, { x: 0.6, y: 1.65, w: 12.1, colW: [2.2, 4.95, 4.95], fontSize: 15, color: HEX.dk1, border: { type: "solid", color: HEX.accent6, pt: 0.75 }, rowH: 0.68, valign: "middle", fill: { color: HEX.lt1 }, margin: 0.1 });
  s.addNotes("If asked whether this is the same as Roy et al.: I cite them, with their limitations. They stop at the score; I go on to the decision. They use one dataset and say it may not generalise; I use two. They have no held-out test set; I lock one away before any model is trained.");

  // ===================================================== 9. Datasets
  pres.addSection({ title: "Methodology" });
  s = content("Two public datasets from two industries", "Methodology");
  const ds = [
    [I.signal, "IBM Telco Customer Churn", "7,043", "customers", "26.5%", "churn", "3 numeric + 16 categorical features: contract, services, billing", "Primary dataset"],
    [I.bank, "Bank Customer Churn", "10,000", "customers", "20.4%", "churn", "8 numeric + 2 categorical: age, products, balance, activity", "Cross-domain check · same data as Roy et al."],
  ];
  ds.forEach(([ic, name, n, nl, r, rl, feat, role], i) => {
    const x = 0.6 + i * 6.15;
    card(s, x, 1.7, 5.95, 4.9, C.background2, `dataset ${i + 1}`);
    iconCircle(s, ic, x + 0.4, 2.0, 0.85, C.accent1, `dataset ${i + 1} icon`);
    text(s, name, { x: x + 1.45, y: 2.05, w: 4.3, h: 0.75, fontSize: 22, bold: true, color: C.text2, valign: "middle" });
    text(s, n, { x: x + 0.4, y: 3.15, w: 2.6, h: 0.9, fontSize: 48, bold: true, color: C.accent1 });
    text(s, nl, { x: x + 0.4, y: 4.05, w: 2.6, h: 0.4, fontSize: 14, color: C.accent4 });
    text(s, r, { x: x + 3.0, y: 3.15, w: 2.6, h: 0.9, fontSize: 48, bold: true, color: C.accent2 });
    text(s, rl, { x: x + 3.0, y: 4.05, w: 2.6, h: 0.4, fontSize: 14, color: C.accent4 });
    text(s, feat, { x: x + 0.4, y: 4.7, w: 5.2, h: 0.8, fontSize: 15, color: C.text1 });
    text(s, role, { x: x + 0.4, y: 5.65, w: 5.2, h: 0.5, fontSize: 14, bold: true, color: C.text2 });
  });
  s.addNotes("Two public datasets. Telco is the primary dataset, rich in categorical features. Bank is a cross-domain check and the same data Roy et al. used. Telco has 11 blank TotalCharges values for brand-new customers; they are imputed inside each training fold, never before the split.");

  // ===================================================== 10. Architecture
  s = content("One leak-free pipeline for every model", "Methodology");
  const bx = (x, y, w, h, t1, t2, fill, name, light) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: light ? HEX.accent6 : HEX.accent1, width: 1 }, objectName: name });
    text(s, [{ text: t1, options: { bold: true, fontSize: 15, color: light ? HEX.dk2 : HEX.lt1, breakLine: true } }, { text: t2, options: { fontSize: 12, color: light ? HEX.accent4 : HEX.lt2 } }],
      { x: x + 0.1, y, w: w - 0.2, h, align: "center", valign: "middle" });
  };
  // row 1
  bx(0.6, 1.6, 3.6, 0.9, "Raw data", "Telco 7,043 · Bank 10,000", C.background1, "raw data", true);
  bx(4.85, 1.6, 3.6, 0.9, "Clean and split", "drop IDs · stratified 80/20", C.background1, "clean split", true);
  bx(9.1, 1.6, 3.6, 0.9, "Locked test set (20%)", "scored once, at the end", C.background1, "test set", true);
  arrow(s, 4.2, 2.05, 0.62, 0); arrow(s, 8.45, 2.05, 0.62, 0);
  arrow(s, 6.65, 2.5, 0, 0.42);
  // CV container
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 2.95, w: 11.5, h: 1.75, rectRadius: 0.12, fill: { color: C.background2 }, line: { color: HEX.accent1, width: 2 }, objectName: "cv container" });
  text(s, [{ text: "Training set (80%)  ", options: { bold: true, color: HEX.dk2 } }, { text: "stratified 5-fold CV × 5 seeds — everything here is refit on each fold", options: { color: HEX.accent4 } }], { x: 0.85, y: 3.05, w: 11, h: 0.4, fontSize: 14 });
  bx(0.85, 3.55, 3.4, 0.9, "Preprocess in fold", "impute · scale · one-hot", C.accent1, "preprocess");
  bx(4.85, 3.55, 3.4, 0.9, "Imbalance strategy", "none · weights · SMOTE", C.accent1, "imbalance");
  bx(8.5, 3.55, 3.4, 0.9, "Model ladder", "8 models, LR to stacking", C.accent1, "ladder");
  arrow(s, 4.25, 4.0, 0.58, 0, C.accent1); arrow(s, 8.25, 4.0, 0.23, 0, C.accent1);
  // row 3
  bx(0.6, 5.15, 3.6, 0.9, "Out-of-fold predictions", "CV metrics, mean ± std", C.background1, "oof", true);
  bx(4.85, 5.15, 3.6, 0.9, "Cost threshold τ*", "minimises expected cost", C.background1, "threshold", true);
  bx(9.1, 5.15, 3.6, 0.9, "Refit, score test set", "final hold-out estimate", C.background1, "refit", true);
  arrow(s, 2.4, 4.7, 0, 0.43); arrow(s, 4.2, 5.6, 0.62, 0); arrow(s, 8.45, 5.6, 0.62, 0);
  arrow(s, 12.45, 2.5, 0, 2.63);
  bx(0.6, 6.3, 12.1, 0.6, "Streamlit app: results explorer · run models · score a customer · retention planner", "", C.text2, "app");
  arrow(s, 6.65, 6.05, 0, 0.23);
  s.addNotes("Every model runs through the same pipeline. The test set is locked away first. Inside the training set, all preprocessing and resampling are refit on each fold, so nothing leaks from validation or test data. Out-of-fold predictions give the CV metrics and the cost threshold; the final model is refit and scored once on the test set.");

  // ===================================================== 11. Protocol
  s = content("Evaluation protocol: honest numbers first", "Methodology");
  const steps = [
    [I.lock, "Lock the test set", "Stratified 20%, seed 42, indices saved to disk; never used for any choice"],
    [I.redo, "Repeat the CV", "5 folds × 5 seeds = 25 fits per configuration, reported as mean ± std"],
    [I.filter, "Fit inside the fold", "Imputer, scaler, encoder, weights and SMOTE all see training data only"],
    [I.gauge, "Measure what matters", "PR-AUC headline; ROC-AUC, F1, recall; Brier and ECE for calibration"],
  ];
  steps.forEach(([ic, h, b], i) => {
    const x = 0.6 + i * 3.08;
    card(s, x, 1.75, 2.85, 3.6, C.background2, `step ${i + 1}`);
    iconCircle(s, ic, x + 0.3, 2.05, 0.75, C.accent1, `step ${i + 1} icon`);
    text(s, `${i + 1}. ${h}`, { x: x + 0.3, y: 3.0, w: 2.35, h: 0.8, fontSize: 18, bold: true, color: C.text2 });
    text(s, b, { x: x + 0.3, y: 3.85, w: 2.35, h: 1.4, fontSize: 14, color: C.text1 });
  });
  text(s, [{ text: "48 configurations · 1,200 cross-validation fits.  ", options: { bold: true, color: HEX.dk2 } }, { text: "Accuracy is not a headline: predicting “no churn” for everyone already scores 73.5–79.6%.", options: { color: HEX.dk1 } }], { x: 0.6, y: 5.8, w: 12.1, h: 0.8, fontSize: 17 });
  s.addNotes("Four rules. The test set is locked first. Cross-validation is repeated over five seeds so every number has a standard deviation. Everything that learns from data is fitted inside the fold. And the headline metric is PR-AUC, because accuracy rewards a model that never predicts churn.");

  // ===================================================== 12. Ladder
  s = content("Eight models, three ways to handle imbalance", "Methodology");
  const ladder = ["Logistic regression", "Decision tree", "Random forest", "XGBoost", "LightGBM", "CatBoost", "Soft voting", "Stacking"];
  ladder.forEach((m, i) => {
    const h = 0.6 + i * 0.5, x = 0.6 + i * 1.0, y = 6.4 - h;
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.85, h, fill: { color: i < 2 ? HEX.accent5 : i < 6 ? HEX.accent1 : HEX.dk2 }, line: { type: "none" }, objectName: `ladder step ${i + 1}` });
    text(s, m, { x: x - 0.05, y: y - 0.75, w: 0.95, h: 0.7, fontSize: 11, bold: true, color: C.text2, align: "center", valign: "bottom" });
  });
  text(s, "simple  →  complex", { x: 0.6, y: 6.5, w: 7.85, h: 0.35, fontSize: 13, italic: true, color: C.accent4, align: "center" });
  text(s, "Each model × each strategy", { x: 9.0, y: 1.7, w: 3.7, h: 0.5, fontSize: 18, bold: true, color: C.text2 });
  const strat = [["No correction", "plain fit"], ["Class weights", "balanced, from the training fold"], ["SMOTE", "synthetic churners, after preprocessing"]];
  strat.forEach(([h, b], i) => {
    const y = 2.35 + i * 1.35;
    card(s, 9.0, y, 3.7, 1.15, i === 0 ? C.accent1 : C.background2, `strategy ${i + 1}`);
    text(s, h, { x: 9.25, y: y + 0.15, w: 3.3, h: 0.45, fontSize: 17, bold: true, color: i === 0 ? C.background1 : C.text2 });
    text(s, b, { x: 9.25, y: y + 0.6, w: 3.3, h: 0.45, fontSize: 13, color: i === 0 ? C.background1 : C.text1 });
  });
  s.addNotes("The ladder goes from logistic regression to a stacking ensemble, so we can see what each step of complexity buys. Every model is trained three ways for imbalance: no correction, class weights and SMOTE. The comparison is explicit rather than assumed.");

  // ===================================================== 13. Cost threshold
  s = content("The threshold is set by cost, not fixed at 0.5", "Methodology");
  text(s, "Expected cost per customer at threshold τ", { x: 0.6, y: 1.65, w: 4.9, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
  card(s, 0.6, 2.1, 4.9, 1.0, C.background2, "formula");
  text(s, "C(τ) = [TP·(c + (1−s)·L) + FP·c + FN·L] / N", { x: 0.75, y: 2.1, w: 4.6, h: 1.0, fontSize: 16, color: C.text1, valign: "middle", fontFace: "Cambria" });
  text(s, [
    { text: "c = 100  ", options: { bold: true } }, { text: "cost of one retention offer", options: { breakLine: true } },
    { text: "L = 500  ", options: { bold: true } }, { text: "loss when a churner leaves", options: { breakLine: true } },
    { text: "s = 40%  ", options: { bold: true } }, { text: "chance an offer saves a churner", options: { breakLine: true } },
  ], { x: 0.6, y: 3.3, w: 4.9, h: 1.3, fontSize: 15, color: C.text1, paraSpaceAfter: 4 });
  text(s, "τ* is chosen on out-of-fold training predictions, then applied once to the test set. Costs are placeholders, adjustable in the app.", { x: 0.6, y: 4.75, w: 4.9, h: 1.3, fontSize: 15, color: C.accent4 });
  card(s, 5.8, 5.4, 6.9, 1.3, C.accent1, "break-even card");
  text(s, [{ text: "Break-even: c / (s·L) = 0.5  ", options: { bold: true, fontSize: 20 } }, { text: "A calibrated model should target exactly the customers above this probability.", options: { fontSize: 15 } }], { x: 6.05, y: 5.4, w: 6.4, h: 1.3, color: C.background1, valign: "middle" });
  s.addImage({ path: FIG + "report_cost_curves_xgb.png", x: 5.8, y: 1.75, w: 6.9, h: 2.9, objectName: "cost curves" });
  text(s, "Test-set cost curves for XGBoost. Dotted lines mark τ* for each imbalance strategy.", { x: 5.8, y: 4.75, w: 6.9, h: 0.6, fontSize: 12, color: C.accent4 });
  s.addNotes("Instead of a fixed 0.5 cut-off, the threshold minimises expected cost. Targeting costs an offer, missing a churner costs the lost customer, and an offer only sometimes works. The threshold is picked on out-of-fold training predictions so the test set stays untouched. The costs are placeholders that the app lets you change.");

  // ===================================================== 14. Model comparison
  pres.addSection({ title: "Results" });
  s = content("Logistic regression ties on Telco, trails by 0.24 on Bank", "Results");
  const labels = ["Logistic regression", "Decision tree", "Random forest", "XGBoost", "LightGBM", "CatBoost", "Voting", "Stacking"];
  s.addChart(pres.charts.BAR, [
    { name: "Telco", labels, values: [0.661, 0.614, 0.661, 0.662, 0.657, 0.651, 0.668, 0.664] },
    { name: "Bank", labels, values: [0.467, 0.642, 0.689, 0.703, 0.701, 0.702, 0.698, 0.705] },
  ], Object.assign({
    x: 0.6, y: 1.55, w: 8.3, h: 5.3, barDir: "bar", barGrouping: "clustered", catAxisOrientation: "maxMin",
    chartColors: [HEX.accent5, HEX.accent1], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.000",
    valAxisMinVal: 0, valAxisMaxVal: 0.8, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
    showLegend: true, legendPos: "t", barGapWidthPct: 60,
    showTitle: true, title: "Cross-validated PR-AUC, no imbalance correction (25 fits)", titleFontSize: 13, titleColor: HEX.accent4,
  }, chartText));
  card(s, 9.2, 1.75, 3.5, 2.3, C.background2, "telco callout");
  text(s, [{ text: "Telco", options: { bold: true, fontSize: 18, color: HEX.dk2, breakLine: true } }, { text: "7 of 8 models within one standard deviation (±0.025). Only the single tree is clearly worse.", options: { fontSize: 15, color: HEX.dk1 } }], { x: 9.45, y: 1.95, w: 3.0, h: 1.95 });
  card(s, 9.2, 4.3, 3.5, 2.3, C.background2, "bank callout");
  text(s, [{ text: "Bank", options: { bold: true, fontSize: 18, color: HEX.accent2, breakLine: true } }, { text: "Boosting and stacking lead at 0.70; logistic regression falls to 0.467.", options: { fontSize: 15, color: HEX.dk1 } }], { x: 9.45, y: 4.5, w: 3.0, h: 1.95 });
  s.addNotes("This is the main result. On Telco, a simple logistic regression is statistically tied with every ensemble. On Bank, it is far behind. So the answer to 'what should a company deploy' depends on the data. On the locked test set the leaders are the same: stacking at 0.657 on Telco, XGBoost at 0.718 on Bank.");

  // ===================================================== 15. LR gap
  s = content("The Bank gap is non-linearity, not model family", "Results");
  s.addChart(pres.charts.BAR, [{ name: "PR-AUC", labels: ["LR, raw features", "+ NumOfProducts as category", "+ Age²", "+ both", "XGBoost, raw"], values: [0.467, 0.617, 0.536, 0.653, 0.703] }],
    Object.assign({ x: 0.6, y: 1.55, w: 6.6, h: 5.0, barDir: "col", chartColors: [HEX.accent1, HEX.accent1, HEX.accent1, HEX.accent1, HEX.accent2],
      showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.000", valAxisMinVal: 0, valAxisMaxVal: 0.8, valAxisHidden: true,
      valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, barGapWidthPct: 50,
      showTitle: true, title: "Bank: logistic regression CV PR-AUC with two engineered inputs", titleFontSize: 13, titleColor: HEX.accent4 }, chartText));
  s.addImage({ path: FIG + "bank_xgb_none_shap_summary.png", x: 7.6, y: 1.55, w: 4.6, h: 3.83, objectName: "bank shap summary" });
  text(s, "SHAP for XGBoost on Bank: NumOfProducts pushes both ways. Two products → 8% churn; three or four → 80–100%.", { x: 7.6, y: 5.5, w: 5.1, h: 1.0, fontSize: 14, color: C.text1 });
  s.addNotes("Why does logistic regression fail on Bank? SHAP shows Number of Products is a top feature for XGBoost, but its effect is U-shaped, which a linear model cannot capture. Encoding it as a category and adding Age squared lifts logistic regression from 0.467 to 0.653, recovering about 70 percent of the gap. It is the data's shape, not the model family.");

  // ===================================================== 16. Imbalance
  s = content("Weighting and SMOTE raise recall but hurt calibration", "Results");
  const strats = ["No correction", "Class weights", "SMOTE"];
  s.addChart(pres.charts.BAR, [
    { name: "Telco", labels: strats, values: [0.035, 0.129, 0.080] },
    { name: "Bank", labels: strats, values: [0.024, 0.163, 0.096] },
  ], Object.assign({ x: 0.6, y: 1.55, w: 7.2, h: 5.1, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent5, HEX.accent1],
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.000", valAxisMinVal: 0, valAxisMaxVal: 0.2, valAxisHidden: true,
    valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: true, legendPos: "t", barGapWidthPct: 60,
    showTitle: true, title: "Expected calibration error, mean over 8 models (lower is better)", titleFontSize: 13, titleColor: HEX.accent4 }, chartText));
  const callouts = [["≤ 0.012", "change in PR-AUC: ranking quality is unchanged", C.text2], ["+0.14 to +0.29", "recall at a fixed 0.5 threshold", C.accent1], ["2–7×", "higher calibration error", C.accent2]];
  callouts.forEach(([big, small, col], i) => {
    const y = 1.75 + i * 1.65;
    card(s, 8.2, y, 4.5, 1.45, C.background2, `imbalance callout ${i + 1}`);
    text(s, big, { x: 8.45, y: y + 0.12, w: 4.0, h: 0.7, fontSize: 30, bold: true, color: col });
    text(s, small, { x: 8.45, y: y + 0.82, w: 4.0, h: 0.5, fontSize: 14, color: C.text1 });
  });
  s.addNotes("Class weights and SMOTE never improved how well models rank customers, on either dataset. They raise recall at 0.5 only by inflating every probability, which multiplies calibration error. The same recall is available from an uncorrected model just by lowering its threshold, and it keeps honest probabilities.");

  // ===================================================== 17. Calibration + cost
  s = content("Only miscalibrated models need the threshold fix", "Results");
  s.addImage({ path: FIG + "report_reliability_xgb.png", x: 0.6, y: 1.6, w: 7.4, h: 3.26, objectName: "reliability diagram" });
  text(s, "Reliability on the locked test set, XGBoost. Class weights (orange) sit far below the diagonal: predicted risk overstates real risk.", { x: 0.6, y: 5.0, w: 7.4, h: 0.8, fontSize: 13, color: C.accent4 });
  const hdr3 = (t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk2 }, fontSize: 13, align: "center" } });
  s.addTable([
    [hdr3("Bank, XGBoost"), hdr3("at 0.5"), hdr3("at τ*")],
    ["No correction", "94.1", "94.5"],
    ["Class weights", { text: "100.7", options: { color: HEX.accent2, bold: true } }, { text: "94.4", options: { color: HEX.accent1, bold: true } }],
    ["SMOTE", "95.9", "94.0"],
    [{ text: "No programme", options: { italic: true } }, { text: "101.8", options: { italic: true } }, ""],
  ], { x: 8.4, y: 1.75, w: 4.3, colW: [1.9, 1.2, 1.2], fontSize: 14, color: HEX.dk1, border: { type: "solid", color: HEX.accent6, pt: 0.75 }, rowH: 0.5, valign: "middle", align: "center", fill: { color: HEX.lt1 } });
  text(s, "Expected cost per customer on the test set. A targeted programme saves 5–8% versus doing nothing (Telco: 132.7 → 126).", { x: 8.4, y: 4.45, w: 4.3, h: 1.4, fontSize: 14, color: C.text1 });
  s.addNotes("For the well-calibrated uncorrected model, the cost-optimal threshold lands near 0.5, so it changes little. For the class-weighted model, the default 0.5 is expensive, and the cost threshold recovers almost all of the loss. So the cost threshold is what makes an imbalance-corrected model safe to deploy.");

  // ===================================================== 18. SHAP drivers
  s = content("What drives churn in each market", "Results");
  const drv = [
    ["Telco", ["Month-to-month contract", "Tenure", "Monthly charges", "No online security", "Total charges"], [0.638, 0.440, 0.277, 0.269, 0.228], HEX.accent1, 0.6],
    ["Bank", ["Age", "Number of products", "Active membership", "Located in Germany", "Balance"], [0.850, 0.819, 0.409, 0.239, 0.239], HEX.accent2, 6.75],
  ];
  drv.forEach(([name, labs, vals, col, x]) => {
    s.addChart(pres.charts.BAR, [{ name, labels: labs, values: vals }], Object.assign({
      x, y: 1.55, w: 5.95, h: 4.6, barDir: "bar", catAxisOrientation: "maxMin", chartColors: [col], showValue: true, dataLabelPosition: "outEnd",
      dataLabelFormatCode: "0.00", valAxisMinVal: 0, valAxisMaxVal: 1.0, valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
      showLegend: false, barGapWidthPct: 45, showTitle: true, title: `${name}: mean |SHAP|, XGBoost (top 5)`, titleFontSize: 13, titleColor: HEX.accent4,
    }, chartText));
  });
  text(s, "Telco drivers match El Attar & El-Hajj (2026). In the app, each customer gets their own reasons, e.g. “Contract = Month-to-month: +0.65”.", { x: 0.6, y: 6.3, w: 12.1, h: 0.6, fontSize: 15, color: C.text1 });
  s.addNotes("Global SHAP rankings. In telecom, contract type and tenure dominate. In banking, age and number of products dominate. The Telco drivers agree with El Attar and El-Hajj, which is a useful sanity check. More important for a retention team, every individual customer gets their own top reasons in the app.");

  // ===================================================== 19. App
  pres.addSection({ title: "Demo and next steps" });
  s = content("Live demo: the Churn Studio web app", "Demo and next steps");
  const pages = [
    [I.chart, "Results explorer", "Every past run as mean ± std tables and charts; compare two runs side by side"],
    [I.play, "Run models", "Pick models, strategies and seeds; train live with a progress bar; saved to history"],
    [I.user, "Score a customer", "Edit any field; live risk score, target/no-action decision and SHAP reasons"],
    [I.target, "Retention planner", "Set costs, see the cost curve and τ*, download a budget-limited target list"],
  ];
  pages.forEach(([ic, h, b], i) => {
    const x = 0.6 + (i % 2) * 6.15, y = 1.7 + Math.floor(i / 2) * 2.45;
    card(s, x, y, 5.95, 2.2, C.background2, `page ${i + 1}`);
    iconCircle(s, ic, x + 0.35, y + 0.35, 0.85, C.accent1, `page ${i + 1} icon`);
    text(s, h, { x: x + 1.45, y: y + 0.35, w: 4.2, h: 0.6, fontSize: 21, bold: true, color: C.text2, valign: "middle" });
    text(s, b, { x: x + 1.45, y: y + 1.0, w: 4.2, h: 1.0, fontSize: 15, color: C.text1 });
  });
  text(s, "streamlit run app/app.py", { x: 0.6, y: 6.6, w: 6, h: 0.35, fontSize: 13, color: C.accent4, fontFace: "Courier New" });
  s.addNotes("Now the live demo. [Switch to the app.] Results explorer: the full benchmark. Score a customer: pick a test customer, change the contract to two-year, and watch the risk and reasons change. Retention planner: raise the offer cost and watch the threshold and targeting list shrink.");

  // ===================================================== 20. Close
  s = pres.addSlide({ masterName: "DARK", sectionTitle: "Demo and next steps" });
  s.addText("Status, next steps and questions", { placeholder: "title" });
  text(s, "Done for Review-1", { x: 0.6, y: 1.6, w: 5.8, h: 0.5, fontSize: 20, bold: true, color: C.accent5 });
  const done = ["Leak-free pipeline, locked test set", "8 models × 3 strategies × 2 datasets", "Cost threshold, calibration, SHAP", "Four-page Streamlit prototype"];
  done.forEach((d, i) => {
    const y = 2.25 + i * 0.72;
    iconCircle(s, I.check, 0.6, y, 0.5, C.accent1, `done ${i + 1}`);
    text(s, d, { x: 1.3, y, w: 5.1, h: 0.5, fontSize: 17, color: C.background1, valign: "middle" });
  });
  text(s, "Next, before Review-2", { x: 0.6, y: 5.25, w: 5.8, h: 0.45, fontSize: 18, bold: true, color: C.accent5 });
  text(s, "Nested tuning · paired significance tests · calibrated variants · cost sensitivity", { x: 0.6, y: 5.75, w: 5.8, h: 0.8, fontSize: 15, color: C.background1 });
  card(s, 6.9, 1.6, 5.8, 4.3, C.background1, "questions card");
  iconCircle(s, I.ask, 7.2, 1.85, 0.7, C.accent2, "questions icon");
  text(s, "Questions for the guide", { x: 8.1, y: 1.85, w: 4.4, h: 0.7, fontSize: 20, bold: true, color: C.text2, valign: "middle" });
  text(s, [
    { text: "Add a deep-learning baseline? MLP, TabNet or TabPFN v2", options: { bullet: { type: "number" }, breakLine: true } },
    { text: "LSTM: a negative result on static data, or a third, time-stamped dataset (KKBox)?", options: { bullet: { type: "number" }, breakLine: true } },
    { text: "Is the Streamlit app acceptable as the live demo?", options: { bullet: { type: "number" }, breakLine: true } },
    { text: "Is a report template required?", options: { bullet: { type: "number" } } },
  ], { x: 7.2, y: 2.8, w: 5.2, h: 3.6, fontSize: 16, color: C.text1, paraSpaceAfter: 10 });
  s.addNotes("To summarise: the full pipeline, benchmark, cost threshold and app are working. Next I will tune the models, add significance tests and a calibrated variant, and test how sensitive the decision is to the cost assumptions. I have four questions where I need your decision, the first two about deep learning.");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
