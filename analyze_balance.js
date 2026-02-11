const fs = require("fs");
const path = require("path");

// ── helpers ──────────────────────────────────────────────────────────────────

function parseCSV(filePath) {
  const text = fs.readFileSync(filePath, "utf-8");
  const [headerLine, ...dataLines] = text.trim().split("\n");
  const headers = headerLine.split(",");

  return dataLines
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const values = line.split(",");
      const row = {};
      headers.forEach((h, i) => {
        row[h.trim()] = values[i].trim();
      });
      return row;
    });
}

function num(v) {
  return parseFloat(v) || 0;
}

function pad(str, len, alignRight = false) {
  const s = String(str);
  if (alignRight) return s.padStart(len);
  return s.padEnd(len);
}

function fmtNum(n, decimals = 6) {
  return n.toFixed(decimals);
}

// ── analysis ─────────────────────────────────────────────────────────────────

const TOLERANCE = 0.01; // kW

const files = [
  path.join(__dirname, "hem_statistics_2026-02-08.csv"),
  path.join(__dirname, "hem_statistics_2026-02-09.csv"),
];

const divider = "=".repeat(120);
const thinDiv = "-".repeat(120);
let globalMaxAbs = 0;
let globalSumAbs = 0;
let globalRows = 0;
let globalViolations = 0;

for (const filePath of files) {
  const rows = parseCSV(filePath);
  const basename = path.basename(filePath);

  console.log("");
  console.log(divider);
  console.log(`  FILE: ${basename}`);
  console.log(divider);

  let maxAbs = 0;
  let sumAbs = 0;
  const violations = [];

  for (const row of rows) {
    const generation = num(row.generation_kW);
    const consumption = num(row.consumption_kW);
    const imp = num(row.import_kW);
    const exp = num(row.export_kW);
    const charge = num(row.charge_kW);
    const discharge = num(row.discharge_kW);

    const supply = generation + imp + discharge;
    const demand = consumption + exp + charge;
    const imbalance = supply - demand;
    const absImb = Math.abs(imbalance);

    if (absImb > maxAbs) maxAbs = absImb;
    sumAbs += absImb;

    if (absImb > TOLERANCE) {
      violations.push({
        timestamp: row.timestamp,
        supply,
        demand,
        imbalance,
        generation,
        consumption,
        imp,
        exp,
        charge,
        discharge,
      });
    }
  }

  const meanAbs = rows.length > 0 ? sumAbs / rows.length : 0;

  // Per-file summary
  console.log("");
  console.log("  SUMMARY");
  console.log(thinDiv);
  console.log(`  Rows:                   ${rows.length}`);
  console.log(`  Max |imbalance|:        ${fmtNum(maxAbs, 10)} kW`);
  console.log(`  Mean |imbalance|:       ${fmtNum(meanAbs, 10)} kW`);
  console.log(`  Rows with |imb|>0.01:   ${violations.length}`);

  // Violations table
  if (violations.length > 0) {
    console.log("");
    console.log("  ROWS WHERE |imbalance| > 0.01 kW");
    console.log(thinDiv);

    const hdr = [
      pad("timestamp", 28),
      pad("supply", 12, true),
      pad("demand", 12, true),
      pad("imbalance", 12, true),
      pad("gen_kW", 10, true),
      pad("cons_kW", 10, true),
      pad("imp_kW", 10, true),
      pad("exp_kW", 10, true),
      pad("chg_kW", 10, true),
      pad("dis_kW", 10, true),
    ].join(" | ");

    console.log("  " + hdr);
    console.log("  " + "-".repeat(hdr.length));

    for (const v of violations) {
      const line = [
        pad(v.timestamp, 28),
        pad(fmtNum(v.supply), 12, true),
        pad(fmtNum(v.demand), 12, true),
        pad(fmtNum(v.imbalance), 12, true),
        pad(fmtNum(v.generation), 10, true),
        pad(fmtNum(v.consumption), 10, true),
        pad(fmtNum(v.imp), 10, true),
        pad(fmtNum(v.exp), 10, true),
        pad(fmtNum(v.charge), 10, true),
        pad(fmtNum(v.discharge), 10, true),
      ].join(" | ");
      console.log("  " + line);
    }
  } else {
    console.log("");
    console.log("  No rows exceed the 0.01 kW imbalance threshold.");
  }

  // Accumulate global stats
  globalMaxAbs = Math.max(globalMaxAbs, maxAbs);
  globalSumAbs += sumAbs;
  globalRows += rows.length;
  globalViolations += violations.length;
}

// ── overall verdict ──────────────────────────────────────────────────────────

const globalMean = globalRows > 0 ? globalSumAbs / globalRows : 0;
const balanced = globalMaxAbs <= TOLERANCE;

console.log("");
console.log(divider);
console.log("  OVERALL VERDICT");
console.log(divider);
console.log(`  Total rows analysed:    ${globalRows}`);
console.log(`  Global max |imbalance|: ${fmtNum(globalMaxAbs, 10)} kW`);
console.log(`  Global mean |imbalance|:${fmtNum(globalMean, 10)} kW`);
console.log(`  Rows violating threshold: ${globalViolations}`);
console.log("");

if (balanced) {
  console.log(
    "  PASS — supply == demand holds for every row (within 0.01 kW tolerance)."
  );
} else {
  console.log(
    "  FAIL — supply != demand for some rows (exceeds 0.01 kW tolerance)."
  );
}

console.log("");
