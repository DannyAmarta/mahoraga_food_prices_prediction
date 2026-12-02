// Membuat Tabel 1–7 naskah dalam format template JISI (judul di atas, rata tengah,
// hanya garis horizontal di atas tabel, di bawah header, dan di akhir tabel).
//
// Input dibuat oleh sel "Data tabel" di 05_evaluation.ipynb.
// Jalankan dari folder proyek:
//   npm ci --prefix scripts/tables
//   npm run build --prefix scripts/tables
// Output: outputs/tables/manuscript_tables.docx

const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, AlignmentType,
  WidthType, BorderStyle, VerticalAlign, TableLayoutType,
} = require("docx");

const ROOT = path.resolve(__dirname, "..", "..");
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "outputs/tables/table_data.json"), "utf8"));

const FONT = "Baloo Tamma 2";
const TEXT_W = 8504; // lebar teks: A4 21 cm - margin 3 cm x 2 = 15 cm (DXA)
const LINE = { style: BorderStyle.SINGLE, size: 8, color: "000000" };
const THIN = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const NONE = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };

function run(text, o = {}) {
  return new TextRun({ text, font: FONT, size: o.size || 17, bold: o.bold, italics: o.italics,
    superScript: o.sup });
}

function cell(content, width, o = {}) {
  const runs = Array.isArray(content) ? content : [run(String(content), o)];
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 40, bottom: 40, left: 70, right: 70 },
    borders: { top: o.top || NONE, bottom: o.bottom || NONE, left: NONE, right: NONE },
    columnSpan: o.span,
    children: [new Paragraph({ alignment: o.align || AlignmentType.CENTER, spacing: { before: 0, after: 0 }, keepNext: !o.last,
      children: runs })],
  });
}

// header: array baris; tiap item {t, span} ; body: array baris berisi string atau array TextRun
function table(widths, header, body) {
  const rows = [];
  header.forEach((hr, i) => {
    rows.push(new TableRow({ tableHeader: true, children: hr.map((h) => {
      const w = widths.slice(h.col, h.col + (h.span || 1)).reduce((a, b) => a + b, 0);
      return cell(h.t, w, { bold: true, span: h.span, top: i === 0 ? LINE : NONE,
        bottom: i === header.length - 1 ? THIN : (h.rule ? THIN : NONE),
        align: h.col === 0 ? AlignmentType.LEFT : AlignmentType.CENTER });
    }) }));
  });
  body.forEach((br, i) => {
    rows.push(new TableRow({ children: br.map((v, j) => cell(v, widths[j], {
      bottom: i === body.length - 1 ? LINE : NONE, align: j === 0 ? AlignmentType.LEFT : AlignmentType.CENTER,
      last: i === body.length - 1,
    })) }));
  });
  return new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths, alignment: AlignmentType.CENTER, layout: TableLayoutType.FIXED,
    borders: { top: LINE, bottom: LINE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE },
    rows });
}

function caption(num, title) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 100 }, keepNext: true,
    children: [new TextRun({ text: `Table ${num}. `, font: FONT, size: 22, bold: true }),
      new TextRun({ text: title, font: FONT, size: 22, bold: true })] });
}

function note(text) {
  return new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { before: 60, after: 240 },
    children: [new TextRun({ text: "Note: ", font: FONT, size: 16, italics: true }),
      new TextRun({ text, font: FONT, size: 16 })] });
}

function hdr(labels, start = 0) { return labels.map((t, i) => ({ t, col: start + i })); }

const COMMOD = ["Medium rice", "Shallot", "Curly red chili", "Bird's eye chili", "Bulk cooking oil"];
const children = [];

// ---------------------------------------------------------------- Table 1
children.push(caption(1, "Descriptive statistics of the cleaned national daily price series (January 2018 – November 2026)"));
children.push(table([1700, 850, 850, 850, 800, 750, 950, 900, 854],
  [hdr(["Commodity", "Mean (IDR/kg)", "Min (IDR/kg)", "Max (IDR/kg)", "Max/Min", "CV (%)", "Daily volatility (%)",
    "Return kurtosis", "Missing (%)"])],
  data.t1));
children.push(note("Daily volatility is the standard deviation of daily log-returns; CV is the coefficient of variation of " +
  "price levels; missing days are mainly national holidays with fewer than 20 reporting provinces. n = 2,309 business days."));

// ---------------------------------------------------------------- Table 2
const t2 = [
  ["Gaussian", "Non-conformal", "Partly", "±z·σ̂ from the last 250 residuals", "Bentsen2024Relative; Soon2026Conformalized"],
  ["ARIMA native", "Non-conformal", "No", "Model-based Gaussian interval (ARIMA base model only)", "Trachsel2023Comparison; Kas2026Reproducible"],
  ["Split CP", "Static conformal", "No", "Fixed calibration on 2019 residuals; absolute-residual score", "Angelopoulos2023Gentle; Fontana2023Conformal"],
  ["Rolling CP", "Adaptive conformal", "Yes", "Sliding calibration window, W = 250", "Barber2023Conformal"],
  ["ACI", "Adaptive conformal", "Yes", "Online update of the miscoverage level, γ = 0.005, W = 250", "Zaffran2022Adaptive"],
  ["DtACI", "Adaptive conformal", "Yes", "Experts with γ ∈ {0.001, …, 0.128}, exponential weights, W = 250", "Gibbs2024Conformal"],
  ["EnbPI", "Ensemble conformal", "Yes", "B = 20 bootstrap LightGBM models; pool of 250 leave-one-out residuals", "Xu2023Conformal"],
  ["SPCI", "Quantile conformal", "Yes", "Quantile random forest on 20 lagged residuals, window 500, β optimised", "Xu2023Sequential"],
  ["EnbPI-Block†", "Ensemble conformal", "Yes", "Moving-block bootstrap (block max(20, 2h)); out-of-bag residuals exclude observations within h − 1 days of the bag", "This study"],
  ["ACI-VS†, DtACI-VS†", "Adaptive conformal", "Yes", "Scores divided by EWMA volatility (λ = 0.94); interval rescaled by the volatility", "This study"],
];
children.push(caption(2, "Prediction interval methods compared in this study"));
children.push(table([1100, 1400, 850, 3050, 2104],
  [hdr(["Method", "Family", "Adapts online", "Key setting", "Source"])],
  t2));
children.push(note("All methods target 90% coverage (α = 0.10). For horizons h > 1, online methods use only residuals " +
  "observed up to t − h. † Modified in this study. Replace the source keys with IEEE citation numbers in Mendeley/Zotero."));

// ---------------------------------------------------------------- Table 3
const best = data.t3_best;
const t3 = data.t3.map((row) => [row[0], ...row.slice(1).map((c, j) => {
  const b = best[String(j)];
  return [run(c.cov, { bold: b.gap === row[0] }), run(" ("), run(c.is, { bold: b.is === row[0] }), run(")")];
})]);
children.push(caption(3, "Overall empirical coverage and interval score in the test period (LightGBM-Bagging base model)"));
children.push(table([1404, 1420, 1420, 1420, 1420, 1420],
  [hdr(["Method", ...COMMOD])],
  t3));
children.push(note("Each cell reports coverage (mean interval score, % of price). Target coverage is 0.900. Bold: coverage " +
  "closest to the target and lowest interval score for each commodity. Test period January 2020 – November 2026; " +
  "1-day-ahead horizon. EnbPI-Block uses its own block-bootstrap LightGBM ensemble. † Modified in this study."));

// ---------------------------------------------------------------- Table 4
const EVN = ["COVID-19", "Cooking-oil crisis", "Fuel price hike", "El Niño", "Ramadan–Eid", "Calm periods"];
const t4 = data.t4.map((row, i) => [row[0], ...row.slice(1).map((c) =>
  [run(c.cov), ...(c.low > 0 ? [run(` (${c.low})`, { size: 15 })] : [])]),
  data.t4_oil[i][1] + " " + data.t4_oil[i][2]]);
children.push(caption(4, "Coverage within shift windows (LightGBM-Bagging base model)"));
children.push(table([1000, 900, 950, 900, 900, 950, 900, 2004],
  [[{ t: "Method", col: 0 }, { t: "Mean coverage across five commodities", col: 1, span: 6, rule: true },
    { t: "Bulk cooking oil, crisis window", col: 7 }],
   hdr([" ", ...EVN, "Coverage [95% CI]"])],
  t4));
children.push(note("Numbers in parentheses give how many of the five commodities have coverage significantly below 0.90 " +
  "(95% moving-block bootstrap confidence interval, block length 20 days, entirely below 0.90). Crisis window: November 2021 " +
  "– July 2022."));

// ---------------------------------------------------------------- Table 5
children.push(caption(5, "Coverage tests and forecast comparison tests"));
children.push(table([1300, 1350, 1450, 1450, 1250, 1704],
  [hdr(["Method", "Kupiec rejected", "Independence rejected", "Conditional coverage rejected", "P(miss | miss)",
    "DM vs DtACI (5 commodities)"])],
  data.t5));
children.push(note("Rejections at the 5% level are counted over commodity × base-model combinations (EnbPI is defined " +
  "for the bagging ensemble only). P(miss | miss) is the probability of a miss on the day after a miss for " +
  "LightGBM-Bagging (ideal 0.10). Diebold–Mariano tests on the interval score use HAC variance and Holm-adjusted " +
  "p-values; “worse” means a significantly higher interval score than DtACI."));

// ---------------------------------------------------------------- Table 6
children.push(caption(6, "Effect of the forecast horizon (LightGBM-Bagging base model, mean of five commodities)"));
children.push(table([1404, 1300, 1300, 1300, 1600, 1600],
  [[{ t: "Method", col: 0 }, { t: "Coverage", col: 1, span: 3, rule: true }, { t: "Horizon 20 days", col: 4, span: 2, rule: true }],
   hdr([" ", "h = 1", "h = 5", "h = 20", "Interval score (%)", "Days coverage < 0.80 (%)"])],
  data.t6));
children.push(note("Multi-step forecasts are direct forecasts of the cumulative log-return; conformal methods receive " +
  "feedback with an h-day delay. EnbPI-Block uses its own block-bootstrap LightGBM ensemble. \u2020 Modified in this study."));

// ---------------------------------------------------------------- Table 7
children.push(caption(7, "Robustness across provinces: DKI Jakarta, East Java and North Sumatra (LightGBM-Bagging, 1-day horizon)"));
children.push(table([1500, 1100, 1350, 1150, 1100, 1150, 1154],
  [hdr(["Method", "Mean coverage", "Coverage range", "Crisis coverage", "Days < 0.80 (%)", "Kupiec rejected",
    "Interval score (%)"])],
  data.t7));
children.push(note("Fifteen province\u2013commodity series (three provinces \u00d7 five commodities). Crisis coverage is the " +
  "mean coverage in November 2021 \u2013 July 2022 across the 15 series. \u2020 Modified in this study."));

const doc = new Document({
  styles: { default: { document: { run: { font: FONT, size: 22 } } } },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 },
      margin: { top: 1792, bottom: 1701, left: 1701, right: 1701 } } },
    children,
  }],
});

Packer.toBuffer(doc).then((buf) => {
  const out = path.join(ROOT, "outputs/tables/manuscript_tables.docx");
  fs.writeFileSync(out, buf);
  console.log("Tersimpan:", out);
});
